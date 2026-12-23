// Window Seat background service worker.
// This is the only place that starts or ends a session. Pages send messages and
// watch chrome.storage for the result, so several open dashboards never disagree.

const SESSION_ALARM = 'sessionEnd';
const BADGE_ALARM = 'badgeTick';
const RULE_ID = 1;
const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');
const DASHBOARD = chrome.runtime.getURL('index.html');

const DEFAULTS = {
  isLocked: false,
  blockedDomains: ['facebook.com', 'reddit.com', 'youtube.com'],
  enabledDomains: ['facebook.com', 'reddit.com'],
  sessionDurationMinutes: 30,
  totalFocusSeconds: 0,
  replaceNewTab: false,
};

const SESSION_KEYS = [
  'isLocked',
  'blockedDomains',
  'enabledDomains',
  'sessionDomains',
  'sessionStartTime',
  'sessionEndTime',
  'totalFocusSeconds',
];

// Run state changes one at a time: an alarm and a message can arrive together.
let queue = Promise.resolve();
function serialize(task) {
  const result = queue.then(task);
  queue = result.catch((error) => console.error('Window Seat:', error));
  return result;
}

function domainsOf(state) {
  if (state.sessionDomains) return state.sessionDomains;
  const enabled = state.enabledDomains ?? DEFAULTS.enabledDomains;
  return (state.blockedDomains ?? DEFAULTS.blockedDomains).filter((d) => enabled.includes(d));
}

// Keep only hostnames the blocking API accepts. One bad entry rejects the whole rule.
function toHostname(domain) {
  try {
    const { hostname } = new URL(`https://${domain}`);
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

function isBlockedUrl(url, domains) {
  if (!url || !/^https?:/.test(url)) return false;
  const { hostname } = new URL(url);
  return domains.some((d) => hostname === d || hostname.endsWith(`.${d}`));
}

// --- Blocking -------------------------------------------------------------

async function setRules(domains) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((rule) => rule.id),
    addRules: domains.length === 0 ? [] : [{
      id: RULE_ID,
      priority: 1,
      action: {
        type: 'redirect',
        // The original address travels in the fragment, so it stays in the browser.
        redirect: { regexSubstitution: `${BLOCKED_PAGE}#\\1` },
      },
      condition: {
        regexFilter: '^(https?://.*)$',
        requestDomains: domains, // also matches subdomains
        resourceTypes: ['main_frame'],
      },
    }],
  });
}

async function blockTab(tabId, url) {
  try {
    await chrome.tabs.update(tabId, { url: `${BLOCKED_PAGE}#${url}` });
  } catch {
    // The tab closed in the meantime.
  }
}

async function blockOpenTabs(domains) {
  const tabs = await chrome.tabs.query({});
  await Promise.all(
    tabs
      .filter((tab) => isBlockedUrl(tab.url, domains))
      .map((tab) => blockTab(tab.id, tab.url))
  );
}

// Network rules never see a page that a site's own service worker serves, or one
// restored from the back/forward cache. Many social sites do this, so also check tabs.
chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (!change.url || !/^https?:/.test(change.url)) return;
  const state = await chrome.storage.local.get(SESSION_KEYS);
  if (!state.isLocked || Date.now() >= (state.sessionEndTime ?? 0)) return;
  if (isBlockedUrl(change.url, domainsOf(state))) await blockTab(tabId, change.url);
});

// --- Toolbar badge --------------------------------------------------------

async function showRemaining(endTime) {
  const minutes = Math.max(1, Math.ceil((endTime - Date.now()) / 60000));
  await chrome.action.setBadgeBackgroundColor({ color: '#8D6E63' });
  await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
  await chrome.action.setBadgeText({ text: minutes >= 100 ? String(minutes) : `${minutes}m` });
  await chrome.action.setTitle({ title: `Window Seat: ${minutes} min left` });
}

async function showIdle(hasNewPostcard) {
  await chrome.action.setBadgeBackgroundColor({ color: '#3F7D5E' });
  await chrome.action.setBadgeText({ text: hasNewPostcard ? '✓' : '' });
  await chrome.action.setTitle({
    title: hasNewPostcard ? 'Session complete. Open Window Seat for your postcard' : 'Window Seat',
  });
}

// --- Sessions -------------------------------------------------------------

async function startSession(durationMinutes) {
  const state = await chrome.storage.local.get(SESSION_KEYS);
  if (state.isLocked) return { ok: true };

  const domains = [...new Set(domainsOf({ ...state, sessionDomains: null }).map(toHostname).filter(Boolean))];
  if (domains.length === 0) return { ok: false, error: 'Tick at least one website to block.' };

  const now = Date.now();
  const endTime = now + durationMinutes * 60 * 1000;
  await setRules(domains); // if this throws, the session never claims to be on
  await chrome.storage.local.set({
    isLocked: true,
    sessionDomains: domains,
    sessionStartTime: now,
    sessionEndTime: endTime,
    sessionDurationMinutes: durationMinutes,
  });
  await chrome.alarms.create(SESSION_ALARM, { when: endTime });
  await chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 1 });
  await showRemaining(endTime);
  await blockOpenTabs(domains);
  return { ok: true };
}

async function endSession() {
  const state = await chrome.storage.local.get(SESSION_KEYS);
  if (!state.isLocked) return { ok: true };

  const now = Date.now();
  const start = state.sessionStartTime ?? now;
  const end = state.sessionEndTime ?? now;
  // The computer may have been asleep or Chrome closed when the session ran out.
  const seconds = Math.max(0, Math.round((Math.min(now, end) - start) / 1000));
  const completed = Boolean(state.sessionEndTime) && now >= end;

  await setRules([]);
  await chrome.storage.local.set({
    isLocked: false,
    sessionDomains: null,
    sessionStartTime: null,
    sessionEndTime: null,
    totalFocusSeconds: (state.totalFocusSeconds ?? 0) + seconds,
    ...(completed && {
      lastPostcard: { endedAt: end, minutes: Math.round(seconds / 60) },
      postcardSeen: false,
    }),
  });
  await chrome.alarms.clear(SESSION_ALARM);
  await chrome.alarms.clear(BADGE_ALARM);
  await showIdle(completed);
  return { ok: true };
}

// Make rules, alarms and badge agree with storage. Alarms do not reliably survive
// a browser restart or an extension update, but rules and storage do.
async function reconcile() {
  const state = await chrome.storage.local.get([...SESSION_KEYS, 'lastPostcard', 'postcardSeen']);
  if (state.isLocked) {
    if (!state.sessionEndTime || Date.now() >= state.sessionEndTime) return endSession();
    await setRules(domainsOf(state).map(toHostname).filter(Boolean));
    if (!(await chrome.alarms.get(SESSION_ALARM))) {
      await chrome.alarms.create(SESSION_ALARM, { when: state.sessionEndTime });
    }
    if (!(await chrome.alarms.get(BADGE_ALARM))) {
      await chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 1 });
    }
    await showRemaining(state.sessionEndTime);
  } else {
    if ((await chrome.declarativeNetRequest.getDynamicRules()).length > 0) await setRules([]);
    await showIdle(Boolean(state.lastPostcard) && state.postcardSeen === false);
  }
  return { ok: true };
}

// --- Events ---------------------------------------------------------------

chrome.alarms.onAlarm.addListener(() => serialize(reconcile));
chrome.runtime.onStartup.addListener(() => serialize(reconcile));

chrome.runtime.onInstalled.addListener(({ reason }) => serialize(async () => {
  // Fill in what is missing, never overwrite: this also runs on every update.
  const saved = await chrome.storage.local.get(Object.keys(DEFAULTS));
  if (saved.replaceNewTab === undefined) {
    // Up to 1.0.1 this lived in synced storage. Keep the choice, move it to this device.
    const synced = await chrome.storage.sync.get('replaceNewTab');
    if (synced.replaceNewTab !== undefined) saved.replaceNewTab = synced.replaceNewTab;
    await chrome.storage.sync.remove('replaceNewTab');
  }
  await chrome.storage.local.set({ ...DEFAULTS, ...saved });
  await reconcile();
  if (reason === 'install') await chrome.tabs.create({ url: DASHBOARD });
}));

const HANDLERS = {
  START_SESSION: ({ durationMinutes }) => startSession(durationMinutes),
  STOP_SESSION: endSession,
  SYNC: reconcile,
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handler = HANDLERS[message?.type];
  if (!handler) return false;
  serialize(() => handler(message)).then(sendResponse, (error) => {
    sendResponse({ ok: false, error: `Could not update blocking: ${error.message}` });
  });
  return true; // the answer comes later
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: DASHBOARD });
});

// Optional new tab page, off unless the user turns it on.
chrome.tabs.onCreated.addListener(async (tab) => {
  if (tab.pendingUrl !== 'chrome://newtab/' && tab.url !== 'chrome://newtab/') return;
  const { replaceNewTab } = await chrome.storage.local.get('replaceNewTab');
  if (replaceNewTab) await chrome.tabs.update(tab.id, { url: DASHBOARD }).catch(() => {});
});
