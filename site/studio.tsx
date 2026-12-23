// Draws every marketing picture and video frame from the app's own artwork.
// Never published: render.mjs opens it in Chrome and takes the screenshots.
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import windowVideo from '@/assets/window-sky.mp4';
import girl from '@/assets/little-studying-girl.webp';
import writingHand from '@/assets/writing-hand.webp';
import logo from '@/assets/logo-window-seat.webp';
import { HAND_BOX } from '@/lib/hand';
import { drawPostcard } from '@/lib/postcard';
import { layerGradient, SKY_LAYERS, type Sky } from '@/lib/sky';
import { posts } from './posts.json';
import './style.css';

const PAPER = '#fdfdf8';
const INK = '#3b322c';
const serif = "'Playfair Display', serif";
type Mix = Partial<Record<Sky, number>>;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before `from`, 1 after `to`, eased in between. */
const ease = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
const HOURS: Record<Sky, number> = { dawn: 6, day: 11, dusk: 18, night: 22 };

/** The app's window, but with the sky and the cloud position under our control. */
function Pane({ mix, style, fill }: { mix: Mix; style?: CSSProperties; fill?: boolean }) {
  return (
    <div style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', borderRadius: fill ? 0 : 9999, ...style }}>
      <video src={windowVideo} muted preload="auto" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      {(Object.keys(mix) as Sky[]).flatMap((sky) =>
        SKY_LAYERS[sky].map((layer) => (
          <div key={sky + layer.blend} style={{ position: 'absolute', inset: 0, background: layerGradient(layer), mixBlendMode: layer.blend, opacity: mix[sky] }} />
        ))
      )}
    </div>
  );
}

/** Girl, desk and window, `w` wide and 1.0 w tall (no logo above). In a film she also writes. */
function Desk({ w, mix, writing, style }: { w: number; mix: Mix; writing?: boolean; style?: CSSProperties }) {
  const lamp = Math.max(mix.dusk ?? 0, mix.night ?? 0);
  return (
    <div style={{ position: 'relative', width: w, height: w * 1.2, ...style }}>
      <Pane mix={mix} style={{ position: 'absolute', left: '57%', top: 0, width: '39%', height: '51%' }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: '90%' }}>
        <img src={girl} style={{ width: '100%', display: 'block' }} />
        {writing && <canvas data-hand width={240} height={140} style={{ position: 'absolute', ...HAND_BOX }} />}
        <span className="lamp-glow" style={{ opacity: lamp, transition: 'none' }} />
      </div>
    </div>
  );
}

function Card({ sky, minutes, style }: { sky: Sky; minutes: number; style?: CSSProperties }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const video = document.createElement('video');
    video.dataset.free = '';
    video.muted = true;
    video.preload = 'auto';
    video.src = `${windowVideo}#t=2.4`;
    const job = drawPostcard(canvas.current!, { endedAt: new Date(2027, 0, 4, HOURS[sky], 24).getTime(), minutes }, video);
    pending.push(job);
  }, [sky, minutes]);
  return <canvas ref={canvas} style={{ display: 'block', borderRadius: 14, boxShadow: '0 2px 4px rgba(59,50,44,.12), 0 30px 70px rgba(59,50,44,.28)', ...style }} />;
}

const Logo = ({ w, style }: { w: number; style?: CSSProperties }) => <img src={logo} style={{ width: w, display: 'block', ...style }} />;
const Line = ({ size, children, style }: { size: number; children: ReactNode; style?: CSSProperties }) => (
  <p style={{ margin: 0, fontFamily: serif, fontSize: size, lineHeight: 1.16, color: INK, textWrap: 'balance', ...style } as CSSProperties}>{children}</p>
);
const Stage = ({ w, h, bg = PAPER, children }: { w: number; h: number; bg?: string; children: ReactNode }) => (
  <div id="stage" style={{ position: 'relative', overflow: 'hidden', width: w, height: h, background: bg }}>{children}</div>
);
const at = (left: number, top: number, more: CSSProperties = {}): CSSProperties => ({ position: 'absolute', left, top, ...more });

// --- Daily views, 1000 x 1500 ---------------------------------------------

function Pin({ index }: { index: number }) {
  const post = posts[index];
  const sky = post.sky as Sky;
  const mix = { [sky]: 1 };
  const color = sky === 'night' ? PAPER : INK;
  const center: CSSProperties = { width: 820, textAlign: 'center' };
  if (post.layout === 'sky') {
    return (
      <Stage w={1000} h={1500}>
        <Pane fill mix={mix} style={at(0, 0, { width: 1000, height: 1500 })} />
        <div style={at(90, 240, { width: 820 })}>
          <Line size={88} style={{ color }}>{post.line}</Line>
          <p style={{ margin: '34px 0 0', color, fontWeight: 700, fontSize: 34 }}>Window Seat</p>
        </div>
      </Stage>
    );
  }
  if (post.layout === 'window') {
    return (
      <Stage w={1000} h={1500}>
        <Pane mix={mix} style={at(220, 100, { width: 560, height: 860 })} />
        <Line size={70} style={at(90, 1015, center)}>{post.line}</Line>
        <Logo w={190} style={at(405, 1345)} />
      </Stage>
    );
  }
  if (post.layout === 'note') {
    return (
      <Stage w={1000} h={1500}>
        <Pane fill mix={mix} style={at(0, 0, { width: 1000, height: 1500 })} />
        <Card sky={sky} minutes={post.minutes ?? 45} style={at(55, 350, { width: 890, transform: 'rotate(-3deg)' })} />
        <Line size={62} style={at(110, 1000, { width: 780, textAlign: 'center', color })}>{post.line}</Line>
      </Stage>
    );
  }
  return (
    <Stage w={1000} h={1500}>
      <Line size={70} style={at(90, 105, center)}>{post.line}</Line>
      <Desk w={800} mix={mix} style={at(120, 385)} />
      <Logo w={170} style={at(745, 1335)} />
    </Stage>
  );
}

// --- Chrome Web Store pictures --------------------------------------------

const shot = (name: string) => `/capture/${name}`;
const SKY_TIMES: [Sky, string][] = [['dawn', '6 am'], ['day', '11 am'], ['dusk', '6 pm'], ['night', '10 pm']];

function Store({ index }: { index: number }) {
  if (index === 1)
    return (
      <Stage w={1280} h={800}>
        <Logo w={230} style={at(80, 76)} />
        <Line size={76} style={at(80, 262, { width: 530 })}>There is a better view than your feed.</Line>
        <p style={at(80, 560, { margin: 0, width: 440, fontSize: 25, lineHeight: 1.5 })}>Blocks distracting websites while you work beside the window.</p>
        <Desk w={600} mix={{ dusk: 1 }} style={at(630, 46)} />
      </Stage>
    );
  if (index === 2 || index === 3)
    return (
      <Stage w={1280} h={800}>
        <img src={shot(index === 2 ? 'dash-on.png' : 'blocked.png')} style={{ width: 1280, height: 800, display: 'block' }} />
      </Stage>
    );
  if (index === 4)
    return (
      <Stage w={1280} h={800}>
        <Line size={60} style={at(80, 74, { width: 1120, textAlign: 'center' })}>The sky follows your clock.</Line>
        {SKY_TIMES.map(([sky, time], i) => (
          <div key={sky} style={at(97 + i * 278, 206, { width: 252, textAlign: 'center' })}>
            <Pane mix={{ [sky]: 1 }} style={{ width: 252, height: 387 }} />
            <p style={{ margin: '26px 0 0', fontSize: 28, fontWeight: 700 }}>{time}</p>
          </div>
        ))}
      </Stage>
    );
  return (
    <Stage w={1280} h={800}>
      <Line size={60} style={at(80, 60, { width: 1120, textAlign: 'center' })}>Finish, and a postcard arrives.</Line>
      <Card sky="dusk" minutes={45} style={at(205, 176, { width: 850, transform: 'rotate(-1.5deg)' })} />
    </Stage>
  );
}

const Tile = () => (
  <Stage w={440} h={280}>
    <Logo w={150} style={at(28, 72)} />
    <Desk w={222} mix={{ dusk: 1 }} style={at(200, 8)} />
  </Stage>
);
const Marquee = () => (
  <Stage w={1400} h={560}>
    <Logo w={210} style={at(90, 70)} />
    <Line size={72} style={at(90, 230, { width: 620 })}>There is a better view than your feed.</Line>
    <Desk w={440} mix={{ dusk: 1 }} style={at(840, 18)} />
  </Stage>
);
const Share = () => (
  <Stage w={1200} h={630}>
    <Pane fill mix={{ dusk: 1 }} style={at(0, -585, { width: 1200, height: 1800 })} />
    <Card sky="dusk" minutes={45} style={at(207, 52, { width: 786, transform: 'rotate(-2deg)' })} />
  </Stage>
);

// --- Video ----------------------------------------------------------------

const pad = (n: number) => String(n).padStart(3, '0');

function Cursor({ x, y, down, show }: { x: number; y: number; down: number; show: number }) {
  return (
    <svg viewBox="0 0 24 24" style={at(x, y, { width: '4%', opacity: show, transform: `scale(${1 - 0.18 * down})`, transformOrigin: '20% 10%' })}>
      <path d="M5 2.5v17l4.4-4 2.9 6.3 2.9-1.3-2.9-6.2h6z" fill="#fff" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/** One moment of the film. Scenes overlap by their fades only. */
function Film({ t, w, h }: { t: number; w: number; h: number }) {
  const tall = h > w;
  const u = Math.min(w, h) / 1080;
  const scene = (from: number, to: number) => ease(t, from, from + 0.45) * (1 - ease(t, to - 0.45, to));
  const caption = (text: string, from: number, to: number, size = 84) => (
    <Line
      size={size * u}
      style={{ position: 'absolute', left: '6%', right: '6%', textAlign: 'center', top: tall ? '14%' : '6.5%', opacity: scene(from, to) }}
    >
      {text}
    </Line>
  );

  // The real extension, recorded at this film's own shape
  const reel = tall ? 'tall' : 'wide';
  const px = w / (tall ? 540 : 1280);
  const [buttonX, buttonY] = tall ? [330, 474] : [250, 506];
  const click = 5.7;
  const offFrame = Math.min(44, Math.max(0, Math.floor((t - 4.2) * 30)));
  const onFrame = Math.min(74, Math.max(0, Math.floor((t - click) * 30)));
  const move = ease(t, 4.5, 5.45);
  const typed = 'facebook.com'.slice(0, Math.floor(clamp((t - 8.7) / 1) * 12));
  const blockedFrame = Math.min(104, Math.max(0, Math.floor((t - 10.1) * 30)));
  const full: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' };

  // A day passing: dawn, day, dusk, night
  const mix: Mix = t < 12.5
    ? { dusk: 1 }
    : { dawn: 1 - ease(t, 13.3, 14.1), dusk: ease(t, 14.5, 15.2) * (1 - ease(t, 15.7, 16.4)), night: ease(t, 15.7, 16.4) };

  const paneH = tall ? h * 0.52 : h * 0.84;
  const drop = ease(t, 17, 17.9);
  const cardW = tall ? w * 0.92 : w * 0.56;
  const deskW = tall ? w * 0.84 : h * 0.68;

  return (
    <Stage w={w} h={h}>
      {t < 4.15 && (
        <div style={{ opacity: 1 - ease(t, 3.7, 4.1) }}>
          <Pane mix={{ dusk: 1 }} style={at(tall ? (w - paneH * 0.651) / 2 : w * 0.1, tall ? h * 0.36 : h * 0.08, { width: paneH * 0.651, height: paneH, transform: `scale(${1 + t * 0.012})` })} />
          <Line
            size={(tall ? 104 : 112) * u}
            style={{ position: 'absolute', opacity: ease(t, 0.15, 0.7), ...(tall ? { left: '7%', right: '7%', top: '12%', textAlign: 'center' } : { left: '49%', width: '44%', top: '31%' }) }}
          >
            There is a better view than your feed.
          </Line>
        </div>
      )}

      {t >= 4.1 && t < 8.6 && (
        <div style={{ ...full, opacity: scene(4.1, 8.5) }}>
          <img src={shot(`${reel}/${t < click ? `off/${pad(offFrame)}` : `on/${pad(onFrame)}`}.jpg`)} style={full} />
          <Cursor x={(buttonX + 190 * (1 - move)) * px} y={(buttonY + 170 * (1 - move)) * px} down={ease(t, 5.5, 5.65) * (1 - ease(t, 5.75, 5.95))} show={1 - ease(t, 6.3, 6.7)} />
        </div>
      )}

      {t >= 8.4 && t < 10.1 && (
        <div style={{ ...full, display: 'grid', placeContent: 'center', opacity: ease(t, 8.45, 8.75) }}>
          <div style={{ width: 860 * u, height: 128 * u, borderRadius: 99, border: `${2 * u}px solid #cbbd9f`, background: '#fff', display: 'flex', alignItems: 'center', padding: `0 ${52 * u}px`, fontSize: 58 * u }}>
            {typed}
            <span style={{ width: 4 * u, height: 66 * u, marginLeft: 4 * u, background: INK, opacity: Math.floor(t * 2.5) % 2 === 0 ? 1 : 0 }} />
          </div>
        </div>
      )}

      {t >= 10.1 && t < 12.6 && (
        <img src={shot(`${reel}/blocked/${pad(blockedFrame)}.jpg`)} style={{ ...full, opacity: 1 - ease(t, 12.2, 12.55) }} />
      )}

      {t >= 12.6 && t < 17.3 && (
        <>
          {caption('Let the day go by out there.', 12.7, 17.05)}
          <Desk writing w={deskW} mix={mix} style={at((w - deskW) / 2 + deskW * 0.03, tall ? h * 0.29 : h * 0.185, { opacity: scene(12.6, 17.05) })} />
        </>
      )}

      {t >= 16.8 && t < 21.6 && (
        <div style={{ opacity: 1 - ease(t, 21.1, 21.55) }}>
          {caption('Finish, and a postcard arrives.', 16.95, 21.9)}
          <Card
            sky="night"
            minutes={45}
            style={at((w - cardW) / 2, tall ? h * 0.36 : h * 0.24, { width: cardW, opacity: clamp(drop * 2), transform: `translateY(${(1 - drop) * h * 0.4}px) rotate(${7 - 9 * drop}deg)` })}
          />
        </div>
      )}

      {t >= 21.3 && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 60 * u, opacity: ease(t, 21.5, 22) }}>
          <Logo w={620 * u} />
          <p style={{ margin: 0, fontSize: 42 * u, fontWeight: 600 }}>Free on the Chrome Web Store</p>
        </div>
      )}
    </Stage>
  );
}

// --- Rendering ------------------------------------------------------------

const pending: Promise<unknown>[] = [];
const root = createRoot(document.getElementById('root')!);

// The hand plays in real time, so a film draws the frame that belongs to its own time.
let handFrames: Promise<{ end: number; bitmap: ImageBitmap }[]> | undefined;

async function loadHand() {
  const decoder = new ImageDecoder({ type: 'image/webp', data: await (await fetch(writingHand)).arrayBuffer() });
  await Promise.all([decoder.tracks.ready, decoder.completed]);
  const frames = [];
  for (let frameIndex = 0; frameIndex < decoder.tracks.selectedTrack!.frameCount; frameIndex++) {
    const { image } = await decoder.decode({ frameIndex });
    frames.push({ end: (image.timestamp + image.duration!) / 1e6, bitmap: await createImageBitmap(image) });
    image.close();
  }
  return frames;
}

async function drawHand(canvas: HTMLCanvasElement, time: number) {
  const frames = await (handFrames ??= loadHand());
  const moment = time % frames[frames.length - 1].end;
  const context = canvas.getContext('2d')!;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(frames.find(({ end }) => moment < end)!.bitmap, 0, 0);
}

async function settle(time: number) {
  await Promise.all(pending);
  await document.fonts.ready;
  await Promise.all([...document.querySelectorAll('img')].map((image) => image.decode()));
  await Promise.all([...document.querySelectorAll<HTMLCanvasElement>('canvas[data-hand]')].map((canvas) => drawHand(canvas, time)));
  await Promise.all(
    [...document.querySelectorAll('video')].map(async (video) => {
      if (video.readyState < 2) await new Promise((done) => video.addEventListener('loadeddata', done, { once: true }));
      if (Math.abs(video.currentTime - time) < 0.001) return;
      const seeked = new Promise((done) => video.addEventListener('seeked', done, { once: true }));
      video.currentTime = time;
      await seeked;
    })
  );
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}

const PICTURES: Record<string, (n: number) => JSX.Element> = {
  pin: (n) => <Pin index={n} />,
  store: (n) => <Store index={n} />,
  tile: () => <Tile />,
  marquee: () => <Marquee />,
  share: () => <Share />,
};

Object.assign(window, {
  studio: {
    picture: async (kind: string, n = 0) => {
      flushSync(() => root.render(<div key={kind + n}>{PICTURES[kind](n)}</div>));
      await settle(kind === 'pin' ? posts[n].t : 2.4);
    },
    frame: async (t: number, w: number, h: number) => {
      flushSync(() => root.render(<Film t={t} w={w} h={h} />));
      await settle(1 + t);
    },
  },
});
