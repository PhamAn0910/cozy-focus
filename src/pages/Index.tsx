import { useEffect, useState } from 'react';
import { useFocusState } from '@/hooks/useFocusState';
import { FocusControls } from '@/components/FocusControls';
import { AudioPlayer } from '@/components/AudioPlayer';
import { StopChallengeModal } from '@/components/StopChallengeModal';
import { NewTabSetting } from '@/components/NewTabSetting';
import { PostcardModal } from '@/components/PostcardModal';
import { Scene } from '@/components/Scene';
import { formatClock } from '@/lib/time';

const TITLE = document.title;

const Index = () => {
  const focus = useFocusState();
  const { isLocked, remainingSeconds } = focus;
  const [showStopModal, setShowStopModal] = useState(false);

  useEffect(() => {
    document.title = isLocked ? `${formatClock(remainingSeconds)} · Window Seat` : TITLE;
  }, [isLocked, remainingSeconds]);

  // The session can run out while the quit dialog is open.
  useEffect(() => {
    if (!isLocked) setShowStopModal(false);
  }, [isLocked]);

  return (
    <main className="dashboard">
      <h1 className="sr-only">Window Seat</h1>

      <div className="dashboard-panel">
        {focus.isReady && (
          <FocusControls
            isLocked={isLocked}
            currentSessionSeconds={focus.currentSessionSeconds}
            remainingSeconds={remainingSeconds}
            blockedDomains={focus.blockedDomains}
            enabledDomains={focus.enabledDomains}
            sessionDurationMinutes={focus.sessionDurationMinutes}
            totalFocusSeconds={focus.totalFocusSeconds}
            error={focus.error}
            onAddDomain={focus.addDomain}
            onRemoveDomain={focus.removeDomain}
            onToggleDomain={focus.toggleDomain}
            onLockIn={focus.lockIn}
            onStopSession={() => setShowStopModal(true)}
            onSetDuration={focus.setSessionDuration}
            onOpenPostcard={focus.lastPostcard ? focus.openPostcard : undefined}
          />
        )}
      </div>

      <div className="dashboard-scene">
        <Scene />
      </div>

      <div className="dashboard-newtab">
        <NewTabSetting />
      </div>

      <div className="dashboard-audio">
        <span className="text-sm italic text-muted-foreground font-medium">Listen before you lock in.</span>
        <AudioPlayer />
      </div>

      <StopChallengeModal
        isOpen={showStopModal}
        onClose={() => setShowStopModal(false)}
        onConfirmStop={focus.unlock}
        remainingMinutes={Math.ceil(remainingSeconds / 60)}
      />

      {focus.lastPostcard && (
        <PostcardModal
          isOpen={focus.isReady && !isLocked && !focus.postcardSeen}
          postcard={focus.lastPostcard}
          onClose={focus.closePostcard}
        />
      )}
    </main>
  );
};

export default Index;
