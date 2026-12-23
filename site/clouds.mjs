// Draws the view outside the window and saves it as src/assets/window-sky.mp4.
//   node site/clouds.mjs               the full loop (needs ffmpeg)
//   node site/clouds.mjs <file> <sec>  one still, to check a change
// Original artwork: every cloud is the list of circles below, nothing is traced or imported.
// Text sits on this sky in the daily pictures, so no cloud enters 15%-44% of the height.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const FPS = 24;
const SECONDS = 30;
const project = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [still, second] = process.argv.slice(2);

function setUp(seconds) {
  const [W, H] = [960, 1440];
  const INK = '#2f2823';
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');

  /** A circle's radius at one angle. No circle is quite round, as if drawn by hand. */
  const reach = ([, , r], angle) => r + Math.min(0.016 * r, 2.4) * (Math.sin(3 * angle + r) + 0.6 * Math.sin(7 * angle + 2 * r));
  const trace = (c, puff, from, to, { grow = 0, dy = 0 } = {}) => {
    const steps = Math.ceil((puff[2] * Math.abs(to - from)) / 5);
    for (let step = 0; step <= steps; step++) {
      const angle = from + ((to - from) * step) / steps;
      const r = reach(puff, angle) + grow;
      const point = [puff[0] + r * Math.cos(angle), puff[1] + dy + r * Math.sin(angle)];
      if (step) c.lineTo(...point);
      else c.moveTo(...point);
    }
  };

  /**
   * Puffs are [x, y, radius]. A curl [n, m, length] carries the outline of puff n on
   * into its neighbour m, from the notch where the two meet.
   */
  function sprite(width, height, puffs, { base, curls = [], line = 6, light = '#fbf6e6', shade = '#e2dcc6' }) {
    const layer = Object.assign(document.createElement('canvas'), { width, height });
    const c = layer.getContext('2d');
    const shape = (context, grow = 0, dy = 0) => {
      context.beginPath();
      for (const puff of puffs) trace(context, puff, 0, Math.PI * 2, { grow, dy });
      if (base) {
        const [left, top, w, h] = base;
        for (let x = left + h / 2; x <= left + w - h / 2; x += 5) {
          const y = top + h / 2 + dy + 2.5 * Math.sin(x / 47) + 1.5 * Math.sin(x / 19);
          context.moveTo(x + h / 2 + grow, y);
          context.arc(x, y, h / 2 + grow, 0, Math.PI * 2);
        }
      }
      context.fill();
    };
    // The ink is the same shape, a little larger and lower, so the line swells like a pen's.
    c.fillStyle = INK;
    shape(c, line, line * 0.35);
    c.fillStyle = shade;
    shape(c);

    const inner = Object.assign(document.createElement('canvas'), { width, height });
    const i = inner.getContext('2d');
    i.fillStyle = light;
    for (const [x, y, r] of puffs) {
      i.beginPath();
      i.arc(x - r * 0.05, y - r * 0.16, r * 0.98, 0, Math.PI * 2);
      i.fill();
    }
    // Keep the light side off the ink line
    i.globalCompositeOperation = 'destination-in';
    shape(i);
    c.drawImage(inner, 0, 0);

    c.strokeStyle = INK;
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = line * 0.85;
    for (const [n, m, length] of curls) {
      const [[x, y, r], [x2, y2, r2]] = [puffs[n], puffs[m]];
      const distance = Math.hypot(x2 - x, y2 - y);
      const half = Math.acos((r * r + distance * distance - r2 * r2) / (2 * r * distance));
      const toward = Math.atan2(y2 - y, x2 - x);
      const notch = x2 > x ? toward - half : toward + half;
      c.beginPath();
      trace(c, puffs[n], notch, notch + (x2 > x ? length : -length));
      c.stroke();
    }
    return layer;
  }

  const wisp = sprite(400, 170, [[95, 102, 34], [160, 78, 52], [235, 90, 42], [295, 108, 26]], {
    base: [36, 98, 322, 40], curls: [[1, 2, 0.6]], line: 6,
  });
  const small = sprite(300, 130, [[95, 76, 30], [150, 60, 40], [200, 80, 24]], { base: [40, 72, 214, 34], line: 5.5 });
  const big = sprite(640, 300, [[130, 196, 56], [220, 142, 84], [338, 120, 98], [446, 168, 66], [520, 208, 38]], {
    base: [48, 186, 536, 70], curls: [[2, 1, 0.62], [2, 3, 0.45]], line: 7,
  });
  const loaf = sprite(420, 210, [[110, 132, 44], [190, 96, 66], [280, 122, 50]], {
    base: [40, 122, 340, 52], curls: [[1, 0, 0.5]], line: 6.5,
  });
  // Cloud banks repeat, so each puff is drawn again one period to either side.
  const bank = (period, puffs, options) =>
    sprite(period, H, [-period, 0, period].flatMap((shift) => puffs.map(([x, y, r]) => [x + shift, y, r])), options);
  const farBank = bank(1500, [[60, 1370, 150], [250, 1330, 190], [450, 1390, 170], [660, 1400, 160], [860, 1340, 215], [1080, 1380, 180], [1290, 1410, 170], [1430, 1420, 130]], {
    line: 5, light: '#d6e8d3', shade: '#cfe3d2',
  });
  const nearBank = bank(2100, [[90, 1450, 190], [320, 1400, 240], [560, 1460, 200], [770, 1490, 190], [1010, 1410, 260], [1270, 1470, 210], [1480, 1500, 180], [1700, 1440, 235], [1930, 1490, 190]], {
    line: 7.5, light: '#f6efdb', curls: [[10, 9, 0.45], [10, 11, 0.3], [13, 12, 0.35], [13, 14, 0.5], [16, 17, 0.4]],
  });

  // One loop moves every row by exactly one period; nearer rows have longer ones.
  const rows = [
    [1300, [[wisp, 60, 18], [small, 760, 70]]],
    [1500, [[farBank, 0, 0]]],
    [1700, [[big, 120, 640], [loaf, 1080, 740]]],
    [2100, [[nearBank, 0, 0]]],
  ];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  [['#86c8b0', 0], ['#a4d8c0', 0.6], ['#cbe9d4', 1]].forEach(([color, stop]) => sky.addColorStop(stop, color));
  const sill = ctx.createLinearGradient(0, H * 0.84, 0, H);
  sill.addColorStop(0, 'rgba(104, 158, 142, 0)');
  sill.addColorStop(1, 'rgba(104, 158, 142, 0.5)');

  window.draw = (t) => {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    for (const [period, clouds] of rows)
      for (const [image, x, y] of clouds)
        for (const shift of [0, period, 2 * period]) ctx.drawImage(image, x + shift - (period * t) / seconds, y);
    // The clouds deepen towards the sill, so the window keeps its edge on pale paper.
    ctx.fillStyle = sill;
    ctx.fillRect(0, 0, W, H);
    return canvas.toDataURL('image/png').split(',')[1];
  };
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const open = async () => {
  const page = await browser.newPage();
  await page.evaluate(setUp, SECONDS);
  return page;
};
const draw = async (page, t) => Buffer.from(await page.evaluate((t) => window.draw(t), t), 'base64');

if (still) {
  writeFileSync(still, await draw(await open(), Number(second ?? 0)));
} else {
  const ffmpeg = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-r', String(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '24', '-preset', 'veryslow', '-g', String(FPS * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(project, 'src/assets/window-sky.mp4')],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const pages = await Promise.all(Array.from({ length: 6 }, open));
  for (let n = 0; n < FPS * SECONDS; n += pages.length) {
    const frames = await Promise.all(pages.map((page, i) => (n + i < FPS * SECONDS ? draw(page, (n + i) / FPS) : null)));
    for (const frame of frames) if (frame && !ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, 'drain');
  }
  ffmpeg.stdin.end();
  const [code] = await once(ffmpeg, 'close');
  if (code !== 0) throw new Error('ffmpeg failed');
}
await browser.close();
