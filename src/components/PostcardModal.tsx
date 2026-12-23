import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Copy, Download } from 'lucide-react';
import windowVideo from '@/assets/window-sky.mp4';
import { Button } from '@/components/ui/button';
import { drawPostcard, POSTCARD_SIZE } from '@/lib/postcard';
import type { Postcard } from '@/lib/session';
import { quietTime } from '@/lib/time';

interface PostcardModalProps {
  isOpen: boolean;
  postcard: Postcard;
  onClose: () => void;
}

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty canvas'))), 'image/png')
  );

function PostcardImage({ postcard }: { postcard: Postcard }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');
  const { endedAt, minutes } = postcard;

  useEffect(() => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    // A different patch of cloud for each session
    video.src = `${windowVideo}#t=${(endedAt / 1000) % 29}`;
    drawPostcard(canvasRef.current!, { endedAt, minutes }, video).catch(() =>
      setStatus('The postcard could not be drawn. Close it and open it again.')
    );
  }, [endedAt, minutes]);

  const save = async () => {
    const url = URL.createObjectURL(await toBlob(canvasRef.current!));
    const link = document.createElement('a');
    link.href = url;
    link.download = `window-seat-${new Date(endedAt).toLocaleDateString('sv')}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Saved to your downloads.');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(canvasRef.current!) })]);
      setStatus('Copied. Paste it anywhere.');
    } catch {
      setStatus('Copying was not possible. Try saving it instead.');
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        {...POSTCARD_SIZE}
        role="img"
        aria-label={`Postcard: Wish you were here. ${quietTime(minutes)}`}
        className="postcard h-auto w-full"
      />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={save} className="px-6 py-5">
          <Download aria-hidden /> Save postcard
        </Button>
        <Button onClick={copy} variant="secondary" className="px-6 py-5">
          <Copy aria-hidden /> Copy image
        </Button>
        <Dialog.Close asChild>
          <Button variant="ghost" className="px-6 py-5">Close</Button>
        </Dialog.Close>
      </div>
      <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">{status}</p>
    </>
  );
}

export function PostcardModal({ isOpen, postcard, onClose }: PostcardModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-backdrop" />
        <Dialog.Content className="dialog-panel max-w-2xl space-y-5">
          <div className="space-y-1 text-center">
            <Dialog.Title className="font-display text-3xl text-foreground">You stayed for the whole view.</Dialog.Title>
            <Dialog.Description className="text-muted-foreground">
              Your websites are open again. Here is a postcard from your seat.
            </Dialog.Description>
          </div>
          <PostcardImage postcard={postcard} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
