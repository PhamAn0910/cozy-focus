import { posts, start } from './posts.json';

const STORE = 'https://chromewebstore.google.com/detail/window-seat-website-block/ndgeknnbakcdnilomnnljdomdmpeomoe';

/** Passes the visitor's campaign on to the store, whose own statistics are the only ones used. */
export function storeUrl(medium: string): string {
  const here = new URLSearchParams(window.location.search);
  const query = new URLSearchParams({
    utm_source: here.get('utm_source') ?? 'site',
    utm_medium: medium,
    utm_campaign: here.get('utm_campaign') ?? 'none',
  });
  return `${STORE}?${query}`;
}

/** Today's post, or the newest one once the list runs out. */
export function todaysPost(now = new Date()) {
  const [y, m, d] = start.split('-').map(Number);
  const day = Math.floor((now.getTime() - new Date(y, m - 1, d).getTime()) / 86_400_000);
  return posts[Math.min(Math.max(day, 0), posts.length - 1)];
}

export interface Note {
  to: string;
  from: string;
  minutes: number;
  /** When it was written; sets the sky and the postmark. */
  at: number;
}

const LENGTHS = [25, 45, 60];
export const MAX_NAME = 18;

// Names travel after the #, which browsers never send to a server.
export function noteUrl({ to, from, minutes, at }: Note): string {
  const url = new URL(window.location.pathname, window.location.origin);
  url.search = 'utm_source=postcard&utm_campaign=friend';
  url.hash = new URLSearchParams({ to, from, min: String(minutes), at: String(at) }).toString();
  return url.href;
}

export function readNote(): Note | null {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const minutes = Number(hash.get('min'));
  const at = Number(hash.get('at'));
  if (!LENGTHS.includes(minutes) || !Number.isFinite(at) || at <= 0) return null;
  return {
    to: (hash.get('to') ?? '').trim().slice(0, MAX_NAME),
    from: (hash.get('from') ?? '').trim().slice(0, MAX_NAME),
    minutes,
    at,
  };
}
