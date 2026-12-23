import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import windowVideo from '@/assets/window-sky.mp4';
import { drawPostcard, POSTCARD_SIZE } from '@/lib/postcard';
import type { Note } from './links';

export const invitation = ({ to, minutes }: Note) => `${to ? `${to}, ` : ''}${minutes} quiet minutes?`;

let clouds: HTMLVideoElement | null = null;
function cloudVideo() {
  if (!clouds) {
    clouds = document.createElement('video');
    clouds.muted = true;
    clouds.preload = 'auto';
    clouds.src = `${windowVideo}#t=2.4`;
  }
  return clouds;
}

async function drawNote(canvas: HTMLCanvasElement, note: Note) {
  await Promise.all([
    document.fonts.load("700 34px 'Nunito'", invitation(note)),
    document.fonts.load("700 30px 'Nunito'", note.from),
  ]);
  // Draw off screen first, so typing a name never shows a half-finished card.
  const draft = document.createElement('canvas');
  await drawPostcard(draft, { endedAt: note.at, minutes: note.minutes }, cloudVideo(), invitation(note));
  if (note.from) {
    const ctx = draft.getContext('2d')!;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#3b322c';
    ctx.font = "700 30px 'Nunito'";
    ctx.fillText(`from ${note.from}`, 1405, 878);
  }
  return () => {
    canvas.width = draft.width;
    canvas.height = draft.height;
    canvas.getContext('2d')!.drawImage(draft, 0, 0);
  };
}

export function NoteCard({ note, canvasRef }: { note: Note; canvasRef?: MutableRefObject<HTMLCanvasElement | null> }) {
  const own = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const { to, from, minutes, at } = note;

  useEffect(() => {
    let current = true;
    drawNote(own.current!, { to, from, minutes, at }).then(
      (show) => current && show(),
      () => current && setFailed(true)
    );
    return () => {
      current = false;
    };
  }, [to, from, minutes, at]);

  if (failed) return <p>The postcard could not be drawn in this browser.</p>;
  return (
    <canvas
      ref={(element) => {
        own.current = element;
        if (canvasRef) canvasRef.current = element;
      }}
      {...POSTCARD_SIZE}
      className="card"
      role="img"
      aria-label={`Postcard: Wish you were here. ${invitation(note)}${from ? ` From ${from}.` : ''}`}
    />
  );
}
