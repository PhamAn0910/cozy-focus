// Talks to the background service worker. Outside the extension (npm run dev) a small
// localStorage stand-in keeps the dashboard usable, without any blocking.

export interface Postcard {
  endedAt: number;
  minutes: number;
}

export interface StoredState {
  isLocked: boolean;
  blockedDomains: string[];
  enabledDomains: string[];
  totalFocusSeconds: number;
  sessionStartTime: number | null;
  sessionDurationMinutes: number;
  sessionEndTime: number | null;
  lastPostcard: Postcard | null;
  postcardSeen: boolean;
  replaceNewTab: boolean;
  audioVolume: number;
}

export const DEFAULT_STATE: StoredState = {
  isLocked: false,
  blockedDomains: ['facebook.com', 'reddit.com', 'youtube.com'],
  enabledDomains: ['facebook.com', 'reddit.com'],
  totalFocusSeconds: 0,
  sessionStartTime: null,
  sessionDurationMinutes: 30,
  sessionEndTime: null,
  lastPostcard: null,
  postcardSeen: true,
  replaceNewTab: false,
  audioVolume: 50,
};

type Message = { type: 'START_SESSION'; durationMinutes: number } | { type: 'STOP_SESSION' } | { type: 'SYNC' };
type Reply = { ok: boolean; error?: string };

const isExtension = typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
const DEV_KEY = 'windowSeatDev';

const readDev = (): Partial<StoredState> => JSON.parse(localStorage.getItem(DEV_KEY) ?? '{}');

export async function readState(): Promise<StoredState> {
  const saved = isExtension ? await chrome.storage.local.get(Object.keys(DEFAULT_STATE)) : readDev();
  return { ...DEFAULT_STATE, ...saved };
}

export async function writeState(changes: Partial<StoredState>): Promise<void> {
  if (isExtension) {
    await chrome.storage.local.set(changes);
  } else {
    localStorage.setItem(DEV_KEY, JSON.stringify({ ...readDev(), ...changes }));
    window.dispatchEvent(new Event(DEV_KEY));
  }
}

/** Calls back after any change, including changes made by other tabs. Returns an unsubscribe function. */
export function onStateChange(callback: () => void): () => void {
  if (isExtension) {
    const listener = (_changes: unknown, area: string) => {
      if (area === 'local') callback();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  window.addEventListener(DEV_KEY, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(DEV_KEY, callback);
    window.removeEventListener('storage', callback);
  };
}

export async function send(message: Message): Promise<Reply> {
  if (isExtension) return chrome.runtime.sendMessage(message);

  const state = await readState();
  const now = Date.now();
  if (message.type === 'START_SESSION') {
    await writeState({ isLocked: true, sessionStartTime: now, sessionEndTime: now + message.durationMinutes * 60000 });
  } else if (state.isLocked) {
    const end = state.sessionEndTime ?? now;
    if (message.type === 'SYNC' && now < end) return { ok: true };
    const seconds = Math.round((Math.min(now, end) - (state.sessionStartTime ?? now)) / 1000);
    await writeState({
      isLocked: false,
      sessionStartTime: null,
      sessionEndTime: null,
      totalFocusSeconds: state.totalFocusSeconds + seconds,
      ...(now >= end && { lastPostcard: { endedAt: end, minutes: Math.round(seconds / 60) }, postcardSeen: false }),
    });
  }
  return { ok: true };
}

/** Turns anything a person might paste into a plain hostname, or null if it is not a website. */
export function cleanDomain(input: string): string | null {
  const text = input.trim().toLowerCase().replace(/^[a-z]+:\/\//, '');
  if (!text || /\s/.test(text)) return null;
  try {
    const host = new URL(`https://${text}`).hostname.replace(/^www\./, '').replace(/\.$/, '');
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null;
  } catch {
    return null;
  }
}
