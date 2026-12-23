import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { LockOpen, Coffee, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StopChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmStop: () => void;
  remainingMinutes: number;
}

const SHAME_PHRASE = 'I am choosing distraction over my goals';

const normalize = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

function Challenge({ onClose, onConfirmStop, remainingMinutes }: Omit<StopChallengeModalProps, 'isOpen'>) {
  const [inputValue, setInputValue] = useState('');
  const [pasted, setPasted] = useState(false);
  const isMatch = normalize(inputValue) === normalize(SHAME_PHRASE);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isMatch) onConfirmStop();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
        <LockOpen aria-hidden className="w-8 h-8 text-primary" />
      </div>

      <div className="text-center space-y-2">
        <Dialog.Title className="text-3xl font-display text-foreground">Are you sure?</Dialog.Title>
        <Dialog.Description className="text-muted-foreground">
          You are about to break your focus session. Getting back into it can take around{' '}
          <span className="text-primary font-semibold">23 minutes</span>.
        </Dialog.Description>
      </div>

      <div className="glass-panel bg-muted/20 p-5 space-y-4">
        <label htmlFor="shame-phrase" className="block text-xs uppercase tracking-widest text-center text-muted-foreground font-semibold">
          To stop, type this phrase:
        </label>
        <p className="text-center font-display text-lg italic text-foreground select-none">"{SHAME_PHRASE}"</p>
        <input
          id="shame-phrase"
          type="text"
          autoComplete="off"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onPaste={(e) => {
            e.preventDefault();
            setPasted(true);
          }}
          placeholder="Type the phrase here..."
          aria-describedby="shame-hint"
          className="w-full px-4 py-3 rounded-xl bg-card border border-border text-center text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <p id="shame-hint" role="status" className="text-center text-xs text-muted-foreground empty:hidden">
          {pasted ? 'No pasting. Every word counts.' : ''}
        </p>
      </div>

      <div className="space-y-3">
        <Button type="submit" disabled={!isMatch} variant="secondary" className="w-full py-6 text-base disabled:opacity-40">
          <AlertTriangle aria-hidden className="w-4 h-4 mr-2" />
          Confirm Stop
        </Button>
        <Button type="button" onClick={onClose} className="w-full py-6 text-base bg-primary hover:bg-primary/90 text-primary-foreground">
          <Coffee aria-hidden className="w-4 h-4 mr-2" />
          Stay Focused
        </Button>
      </div>

      {remainingMinutes > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          Session ends in {remainingMinutes} minute{remainingMinutes !== 1 ? 's' : ''}.
        </p>
      )}
    </form>
  );
}

export function StopChallengeModal({ isOpen, ...challenge }: StopChallengeModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && challenge.onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-backdrop" />
        <Dialog.Content className="dialog-panel max-w-md">
          <Challenge {...challenge} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
