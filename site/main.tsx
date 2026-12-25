import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Scene } from '@/components/Scene';
import { MAX_NAME, noteUrl, readNote, storeUrl, todaysPost, type Note } from './links';
import { NoteCard } from './NoteCard';
import './style.css';

const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

// Phones cannot install Chrome extensions, so there the button passes the page on to a computer.
const onPhone = window.matchMedia('(hover: none) and (pointer: coarse) and (max-width: 60rem)').matches;

function Install({ medium, label = 'Add to Chrome for free' }: { medium: string; label?: string }) {
  const [status, setStatus] = useState('');
  if (!onPhone) return <a className="button main" href={storeUrl(medium)}>{label}</a>;

  const pass = async () => {
    const url = storeUrl(`${medium}-phone`);
    try {
      if (navigator.share) await navigator.share({ title: 'Window Seat for Chrome', url });
      else {
        await navigator.clipboard.writeText(url);
        setStatus('Link copied. Open it in Chrome on your computer.');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setStatus(`Open this on your computer: ${url}`);
    }
  };
  return (
    <>
      <button type="button" className="button main" onClick={pass}>Send it to my computer</button>
      <p role="status" className="small order-last w-full break-words empty:hidden">{status}</p>
    </>
  );
}

function Hero() {
  const [time, setTime] = useState(clock);
  useEffect(() => {
    const timer = setInterval(() => setTime(clock()), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="wrap hero">
      <div>
        <h1>There is a better view than your feed.</h1>
        <p className="lede mt-6">
          Window Seat is a free Chrome extension. It blocks the sites that pull you away, for as long as you choose, and
          gives you a quiet window to work beside.
        </p>
        <div className="actions mt-8">
          <Install medium="hero" />
          <a className="button quiet" href="#write">Send a postcard</a>
        </div>
        <p className="sky-note">It is {time} where you are, so that is the sky you get. {onPhone ? 'Tap' : 'Click'} the window to change it.</p>
      </div>
      <Scene />
    </section>
  );
}

function Arrival({ note }: { note: Note }) {
  return (
    <section className="wrap arrival">
      <h1>{note.to ? `${note.to}, there is a seat for you.` : 'There is a seat for you.'}</h1>
      <NoteCard note={note} />
      <p className="lede">
        {note.from || 'Someone'} is asking for {note.minutes} minutes without your usual websites. Window Seat blocks
        them for both of you, each on your own computer.
      </p>
      <div className="actions justify-center">
        <Install medium="postcard" label="Take the seat" />
        <a className="button quiet" href="#write">Write one back</a>
      </div>
    </section>
  );
}

function Write({ replyTo }: { replyTo: Note | null }) {
  const [note, setNote] = useState<Note>(() => ({
    to: replyTo?.from ?? '',
    from: replyTo?.to ?? '',
    minutes: 45,
    at: Date.now(),
  }));
  const [status, setStatus] = useState('');
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const change = (part: Partial<Note>) => {
    setNote({ ...note, ...part });
    setStatus('');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(noteUrl(note));
      setStatus('Link copied. Paste it to them.');
    } catch {
      setStatus(`Copy this link: ${noteUrl(note)}`);
    }
  };
  const save = () =>
    canvas.current?.toBlob((blob) => {
      if (!blob) return setStatus('The image could not be saved.');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'wish-you-were-here.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setStatus('Saved to your downloads.');
    }, 'image/png');

  return (
    <section id="write" className="wrap write">
      <div>
        <h2>Someone you know should be working right now.</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void copy();
          }}
        >
          <label>
            <span>To</span>
            <input type="text" value={note.to} maxLength={MAX_NAME} autoComplete="off" onChange={(e) => change({ to: e.target.value })} />
          </label>
          <label>
            <span>From</span>
            <input type="text" value={note.from} maxLength={MAX_NAME} autoComplete="off" onChange={(e) => change({ from: e.target.value })} />
          </label>
          <fieldset>
            <legend>Quiet minutes</legend>
            <div className="lengths">
              {[25, 45, 60].map((minutes) => (
                <label key={minutes}>
                  <input type="radio" name="minutes" checked={note.minutes === minutes} onChange={() => change({ minutes })} />
                  <span>{minutes}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="actions">
            <button type="submit" className="button main">Copy the link</button>
            <button type="button" className="button quiet" onClick={save}>Save the image</button>
          </div>
          <p role="status" className="small break-words empty:hidden">{status}</p>
          <p className="small">The names stay inside the link. They are never sent to a server.</p>
        </form>
      </div>
      <NoteCard note={note} canvasRef={canvas} />
    </section>
  );
}

const STEPS = [
  ['dash-on', 'Lock in', 'Choose 5 minutes to 3 hours, tick the sites that tempt you, and start. The minutes left show on the toolbar icon.'],
  ['blocked', 'Drift off, land here', 'Open a blocked site and you get the window instead, with the time left until it opens again.'],
  ['shame', 'Leave early, but say so', 'You can always stop. You just have to type out what you are choosing. Pasting does not work.'],
];

function App() {
  const [note, setNote] = useState(readNote);
  useEffect(() => {
    const update = () => {
      const next = readNote();
      if (next) setNote(next);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const today = todaysPost();

  return (
    <>
      <main>
        {note ? <Arrival note={note} /> : <Hero />}
        <Write key={note?.at ?? 'new'} replyTo={note} />

        <section className="wrap steps">
          <h2>What happens when you sit down</h2>
          {STEPS.map(([file, title, text]) => (
            <div className="step" key={file}>
              <img src={`./shots/${file}.webp`} alt={`${title}: the Window Seat extension`} width={1920} height={1200} loading="lazy" />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="wrap today">
          <img src={`./pins/${today.slug}.jpg`} alt={`Today's view: ${today.line}`} width={1000} height={1500} loading="lazy" />
          <div>
            <h2>Stay for the whole session and a postcard arrives.</h2>
            <p className="lede mt-5">
              It carries the sky you worked under, the time you finished and how long you stayed. It is drawn on your
              computer, and nothing about your browsing leaves it.
            </p>
            <div className="actions mt-8">
              <Install medium="footer" />
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <span>Window Seat is free and open source.</span>
          <a href="https://github.com/PhamAn0910/window-seat">Source code</a>
          <a href="https://github.com/PhamAn0910/window-seat/blob/main/privacy-policy.md">Privacy policy</a>
          <a href="./feed.xml">Daily view (RSS)</a>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
