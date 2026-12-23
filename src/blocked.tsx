import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { WindowView } from '@/components/WindowView';
import { Button } from '@/components/ui/button';
import { onStateChange, readState, send, type StoredState } from '@/lib/session';
import { skyFor } from '@/lib/sky';
import { formatClock } from '@/lib/time';
import './index.css';

const LINES = [
  'The clouds are taking their time. You can too.',
  'It will still be there when you land.',
  'You picked this seat for a reason.',
  'One more page, then look up.',
  'Nothing in that feed is moving faster than you are.',
];

// The background worker puts the original address in the fragment. Only ever link to a web page.
function originalUrl(): URL | null {
  try {
    const url = new URL(window.location.hash.slice(1));
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

const target = originalUrl();
const site = target?.hostname.replace(/^www\./, '');
const line = LINES[Math.floor(Math.random() * LINES.length)];

function BlockedPage() {
  const [state, setState] = useState<StoredState | null>(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const refresh = () => readState().then(setState);
    void refresh();
    return onStateChange(refresh);
  }, []);

  const endTime = state?.isLocked ? state.sessionEndTime : null;

  useEffect(() => {
    if (!endTime) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= endTime) void send({ type: 'SYNC' });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  if (!state) return null;
  const remaining = endTime ? Math.max(0, Math.ceil((endTime - now) / 1000)) : 0;

  return (
    <main className="flex min-h-screen flex-wrap items-center justify-center gap-x-20 gap-y-10 p-8" style={{ backgroundColor: '#fdfdf8' }}>
      <div className="h-[min(60vh,30rem)] w-[min(39vh,19.6rem)] shrink-0">
        <WindowView sky={skyFor(new Date(now))} />
      </div>

      <div className="max-w-lg space-y-6">
        {state.isLocked ? (
          <>
            <h1 className="text-5xl leading-tight text-foreground">Don't give up on your dreams for a quick dopamine hit.</h1>
            <p className="text-lg text-muted-foreground">
              {site ? <strong className="font-semibold text-foreground">{site}</strong> : 'This site'} is blocked for another{' '}
              <span className="font-semibold tabular-nums text-foreground">{formatClock(remaining)}</span>.
            </p>
            <Button asChild variant="outline" className="rounded-full border-primary px-8 py-6 text-base text-primary hover:bg-primary hover:text-primary-foreground">
              <a href="index.html"><ArrowLeft aria-hidden /> Return to Focus</a>
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-5xl leading-tight text-foreground">Your session is over.</h1>
            <p className="text-lg text-muted-foreground">
              {site ? <strong className="font-semibold text-foreground">{site}</strong> : 'This site'} is open again, if you still want it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-full px-8 py-6 text-base">
                <a href="index.html"><ArrowLeft aria-hidden /> Back to my seat</a>
              </Button>
              {target && (
                <Button asChild variant="ghost" className="rounded-full px-8 py-6 text-base">
                  <a href={target.href}>Continue to {site} <ArrowRight aria-hidden /></a>
                </Button>
              )}
            </div>
          </>
        )}
        <p className="border-t border-border pt-6 font-display text-lg italic text-muted-foreground">{line}</p>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BlockedPage />
  </StrictMode>
);
