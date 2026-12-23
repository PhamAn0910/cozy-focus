// Renders marketing pictures and video from site/studio.html.
//   node site/render.mjs pins            all daily views  -> site/public/pins/
//   node site/render.mjs pins <slug>...  only these
//   node site/render.mjs store           store pictures   -> marketing/store/, share image (needs ffmpeg)
//   node site/render.mjs video           both films       -> marketing/video/ (needs ffmpeg)
// `store` and `video` also need recordings of the real extension: CAPTURE=<folder>
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.dirname(here);
const [job, ...only] = process.argv.slice(2);
const capture = process.env.CAPTURE && path.resolve(process.env.CAPTURE);
if (!['pins', 'store', 'video'].includes(job)) throw new Error('Say what to render: pins, store or video');
if (job !== 'pins' && !capture) throw new Error('Set CAPTURE to the folder with recordings of the extension');

const server = await createServer({
  configFile: path.join(project, 'vite.site.config.ts'),
  server: { port: 0, watch: null, hmr: false },
  logLevel: 'error',
  plugins: [{
    name: 'capture',
    configureServer: ({ middlewares }) => {
      middlewares.use('/capture', (req, res) => {
        const file = path.join(capture ?? '', path.normalize(decodeURIComponent(req.url.split('?')[0])));
        try { res.end(readFileSync(file)); } catch { res.statusCode = 404; res.end(); }
      });
    },
  }],
});
await server.listen();
const url = `http://localhost:${server.httpServer.address().port}/studio.html`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function open(width, height, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  page.on('pageerror', (error) => { console.error(error); process.exit(1); });
  await page.goto(url);
  await page.waitForFunction(() => 'studio' in window);
  return page;
}
const inParallel = (count, work) => Promise.all(Array.from({ length: count }, (_, worker) => work(worker)));

if (job === 'pins') {
  const { posts } = JSON.parse(readFileSync(path.join(here, 'posts.json'), 'utf8'));
  const todo = posts.map((post, n) => [post.slug, n]).filter(([slug]) => only.length === 0 || only.includes(slug));
  const out = path.join(here, 'public/pins');
  mkdirSync(out, { recursive: true });
  await inParallel(Math.min(4, todo.length), async (worker) => {
    const page = await open(1000, 1500);
    for (const [slug, n] of todo.filter((_, i) => i % 4 === worker)) {
      await page.evaluate((n) => window.studio.picture('pin', n), n);
      await page.screenshot({ path: path.join(out, `${slug}.jpg`), type: 'jpeg', quality: 88 });
    }
  });
  console.log(`${todo.length} pins`);
}

if (job === 'store') {
  const out = path.join(project, 'marketing/store');
  mkdirSync(out, { recursive: true });
  const pictures = [
    ...[1, 2, 3, 4, 5].map((n) => ['store', n, 1280, 800, path.join(out, `screenshot-${n}.png`)]),
    ['tile', 0, 440, 280, path.join(out, 'promo-small-440x280.png')],
    ['marquee', 0, 1400, 560, path.join(out, 'promo-marquee-1400x560.png')],
    ['share', 0, 1200, 630, path.join(here, 'public/og.jpg')],
  ];
  await Promise.all(pictures.map(async ([kind, n, width, height, file]) => {
    // Drawn four times too large and scaled down: Chrome shrinks video roughly, which breaks up the cloud outlines.
    const page = await open(width, height, 4);
    await page.evaluate(([kind, n]) => window.studio.picture(kind, n), [kind, n]);
    const { status } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'png_pipe', '-i', '-', '-vf', `scale=${width}:${height}:flags=area`, '-q:v', '2', file],
      { input: await page.screenshot(), stdio: ['pipe', 'inherit', 'inherit'] });
    if (status !== 0) throw new Error(`ffmpeg failed for ${file}`);
  }));
  console.log(`${pictures.length} pictures`);
}

if (job === 'video') {
  const out = path.join(project, 'marketing/video');
  mkdirSync(out, { recursive: true });
  const FPS = 30;
  const total = 24 * FPS;
  const workers = 4;
  const films = [['window-seat-16x9', 1920, 1080], ['window-seat-9x16', 1080, 1920]].filter(([name]) => only.length === 0 || only.includes(name));
  for (const [name, width, height] of films) {
    const ffmpeg = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(out, `${name}.mp4`)],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const waiting = new Map();
    let next = 0;
    const flush = () => {
      for (; waiting.has(next); next++) {
        ffmpeg.stdin.write(waiting.get(next));
        waiting.delete(next);
      }
    };
    await inParallel(workers, async (worker) => {
      const page = await open(width, height);
      for (let n = worker; n < total; n += workers) {
        await page.evaluate(([t, w, h]) => window.studio.frame(t, w, h), [n / FPS, width, height]);
        waiting.set(n, await page.screenshot({ type: 'jpeg', quality: 95 }));
        flush();
      }
      await page.close();
    });
    ffmpeg.stdin.end();
    const [code] = await once(ffmpeg, 'close');
    if (code !== 0) throw new Error(`ffmpeg failed for ${name}`);
    console.log(name);
  }
}

await browser.close();
await server.close();
