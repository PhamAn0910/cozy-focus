import { useState, useEffect, useCallback } from 'react';
import { cleanDomain, DEFAULT_STATE, onStateChange, readState, send, writeState, type StoredState } from '@/lib/session';

/** Mirrors the stored session. All session changes go through the background worker. */
export function useFocusState() {
  const [state, setState] = useState<StoredState>(DEFAULT_STATE);
  const [isReady, setIsReady] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () =>
      readState().then((next) => {
        if (!active) return;
        setState(next);
        setNow(Date.now());
        setIsReady(true);
      });
    const unsubscribe = onStateChange(refresh);
    void send({ type: 'SYNC' }).then(refresh, refresh);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const { isLocked, sessionStartTime, sessionEndTime } = state;

  useEffect(() => {
    if (!isLocked || !sessionEndTime) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= sessionEndTime) void send({ type: 'SYNC' });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isLocked, sessionEndTime]);

  const sessionLength = isLocked && sessionStartTime && sessionEndTime ? (sessionEndTime - sessionStartTime) / 1000 : 0;
  const currentSessionSeconds = sessionLength
    ? Math.min(sessionLength, Math.max(0, Math.floor((now - sessionStartTime!) / 1000)))
    : 0;

  /** Returns an error message, or null when the website was added. */
  const addDomain = useCallback(async (input: string) => {
    const domain = cleanDomain(input);
    if (!domain) return 'Enter a website address, like example.com.';
    const { blockedDomains, enabledDomains } = await readState();
    await writeState({
      blockedDomains: [...new Set([...blockedDomains, domain])],
      enabledDomains: [...new Set([...enabledDomains, domain])],
    });
    return null;
  }, []);

  const removeDomain = useCallback(async (domain: string) => {
    const { blockedDomains, enabledDomains } = await readState();
    await writeState({
      blockedDomains: blockedDomains.filter((d) => d !== domain),
      enabledDomains: enabledDomains.filter((d) => d !== domain),
    });
  }, []);

  const toggleDomain = useCallback(async (domain: string) => {
    const { enabledDomains } = await readState();
    await writeState({
      enabledDomains: enabledDomains.includes(domain)
        ? enabledDomains.filter((d) => d !== domain)
        : [...enabledDomains, domain],
    });
  }, []);

  const setSessionDuration = useCallback((minutes: number) => {
    setState((current) => ({ ...current, sessionDurationMinutes: minutes })); // keep the slider smooth
    void writeState({ sessionDurationMinutes: minutes });
  }, []);

  const run = useCallback(async (message: Parameters<typeof send>[0]) => {
    const reply = await send(message).catch(() => null);
    setError(reply?.ok ? null : (reply?.error ?? 'Something went wrong. Reload this page and try again.'));
  }, []);

  return {
    ...state,
    isReady,
    error,
    currentSessionSeconds,
    remainingSeconds: sessionLength - currentSessionSeconds,
    addDomain,
    removeDomain,
    toggleDomain,
    setSessionDuration,
    lockIn: () => run({ type: 'START_SESSION', durationMinutes: state.sessionDurationMinutes }),
    unlock: () => run({ type: 'STOP_SESSION' }),
    closePostcard: () => writeState({ postcardSeen: true }).then(() => run({ type: 'SYNC' })),
    openPostcard: () => writeState({ postcardSeen: false }),
  };
}
