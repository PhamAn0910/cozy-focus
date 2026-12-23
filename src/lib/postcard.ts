// Draws the end-of-session postcard. Everything happens on a local canvas.
import studyingGirl from '@/assets/little-studying-girl.webp';
import logoWindowSeat from '@/assets/logo-window-seat.webp';
import windowIcon from '@/assets/favicon-window-seat.png';
import type { Postcard } from './session';
import { SKY_LAYERS, skyFor } from './sky';
import { quietTime } from './time';

export const POSTCARD_SIZE = { width: 1500, height: 1000 };

const INK = '#3b322c';
const COFFEE = '#8D6E63';
const PAPER = '#fdfdf8';

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

function drawWindow(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, endedAt: Date, box: DOMRect) {
  // Blend on a separate canvas, so the sky tint cannot reach the paper around it.
  const layer = document.createElement('canvas');
  layer.width = box.width;
  layer.height = box.height;
  const sky = layer.getContext('2d')!;
  sky.beginPath();
  sky.roundRect(0, 0, box.width, box.height, box.width / 2);
  sky.clip();
  // Fill the window without stretching the clouds, like object-fit: cover
  const scale = Math.max(box.width / video.videoWidth, box.height / video.videoHeight);
  const [w, h] = [video.videoWidth * scale, video.videoHeight * scale];
  sky.drawImage(video, (box.width - w) / 2, (box.height - h) / 2, w, h);
  for (const { blend, colors } of SKY_LAYERS[skyFor(endedAt)]) {
    const gradient = sky.createLinearGradient(0, 0, 0, box.height);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    sky.globalCompositeOperation = blend;
    sky.fillStyle = gradient;
    sky.fillRect(0, 0, box.width, box.height);
  }
  ctx.drawImage(layer, box.x, box.y);
}

function drawStamp(ctx: CanvasRenderingContext2D, icon: HTMLImageElement, minutes: number) {
  const [x, y, w, h] = [1225, 95, 180, 220];
  ctx.fillStyle = '#E3CFA3';
  ctx.fillRect(x, y, w, h);
  // Perforated edge
  ctx.fillStyle = PAPER;
  const hole = (cx: number, cy: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = 0; i <= 9; i++) [y, y + h].forEach((cy) => hole(x + (w * i) / 9, cy));
  for (let i = 0; i <= 11; i++) [x, x + w].forEach((cx) => hole(cx, y + (h * i) / 11));

  ctx.fillRect(x + 18, y + 18, w - 36, h - 36);
  ctx.drawImage(icon, x + 45, y + 34, 90, 90);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = "800 34px 'Nunito'";
  ctx.fillText(`${minutes} min`, x + w / 2, y + 176);
}

function drawPostmark(ctx: CanvasRenderingContext2D, endedAt: Date) {
  ctx.save();
  ctx.translate(1165, 250);
  ctx.rotate(-0.14);
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = ctx.fillStyle = COFFEE;
  ctx.lineWidth = 4;
  for (const radius of [84, 70]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let line = 0; line < 4; line++) {
    ctx.beginPath();
    for (let step = 0; step <= 150; step += 5) {
      ctx.lineTo(-92 - step, -42 + line * 28 + Math.sin(step / 14) * 7);
    }
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = "800 24px 'Nunito'";
  ctx.fillText(endedAt.toLocaleDateString('en', { day: 'numeric', month: 'short' }).toUpperCase(), 0, -16);
  ctx.font = "700 30px 'Nunito'";
  ctx.fillText(endedAt.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false }), 0, 18);
  ctx.font = "800 22px 'Nunito'";
  ctx.fillText(String(endedAt.getFullYear()), 0, 46);
  ctx.restore();
}

export async function drawPostcard(
  canvas: HTMLCanvasElement,
  postcard: Postcard,
  video: HTMLVideoElement,
  note = quietTime(postcard.minutes)
) {
  const { width, height } = POSTCARD_SIZE;
  const [girl, logo, icon] = await Promise.all([
    loadImage(studyingGirl),
    loadImage(logoWindowSeat),
    loadImage(windowIcon),
    document.fonts.load("800 34px 'Nunito'"),
    document.fonts.load("italic 400 76px 'Playfair Display'"),
  ]);
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await new Promise((resolve) => video.addEventListener('loadeddata', resolve, { once: true }));
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const endedAt = new Date(postcard.endedAt);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E3CFA3';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  drawWindow(ctx, video, endedAt, new DOMRect(478, 95, 290, 443));
  ctx.drawImage(girl, 90, 262, 650, (650 * girl.height) / girl.width);

  drawStamp(ctx, icon, postcard.minutes);
  drawPostmark(ctx, endedAt);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = "italic 400 78px 'Playfair Display'";
  ctx.fillText('Wish you', 850, 505);
  ctx.fillText('were here.', 850, 595);
  ctx.fillStyle = COFFEE;
  ctx.font = "700 34px 'Nunito'";
  ctx.fillText(note, 852, 672);

  ctx.strokeStyle = '#d9cdb4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(852, 730);
  ctx.lineTo(1405, 730);
  ctx.stroke();
  ctx.drawImage(logo, 852, 770, 290, (290 * logo.height) / logo.width);
}
