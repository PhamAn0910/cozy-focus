import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import studyingGirl from '@/assets/little-studying-girl.webp';
import writingHand from '@/assets/writing-hand.webp';
import logoWindowSeat from '@/assets/logo-window-seat.webp';
import { HAND_BOX } from '@/lib/hand';
import { SKIES, skyFor, type Sky } from '@/lib/sky';
import { WindowView } from './WindowView';

/** Girl, desk, window and logo as one picture that scales as a whole. */
export function Scene() {
  const [clockSky, setClockSky] = useState<Sky>(() => skyFor(new Date()));
  const [chosenSky, setChosenSky] = useState<Sky | null>(null);
  const sky = chosenSky ?? clockSky;

  useEffect(() => {
    const timer = setInterval(() => setClockSky(skyFor(new Date())), 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="scene">
      <motion.button
        type="button"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
        onClick={() => setChosenSky(SKIES[(SKIES.indexOf(sky) + 1) % SKIES.length])}
        aria-label={`Window showing the sky at ${sky}. Change the view`}
        title="Change the view"
        className="absolute left-[57%] top-0 h-[51%] w-[39%] rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
      >
        <WindowView sky={sky} />
      </motion.button>

      {/* pointer-events-none: the picture overlaps the window, which is clickable */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="pointer-events-none absolute bottom-0 left-0 w-[90%]"
      >
        <img src={studyingGirl} alt="A girl studying at a desk by an airplane window" className="w-full" />
        {/* Placed over the still hand */}
        <img
          src={writingHand}
          alt=""
          className="absolute motion-reduce:hidden"
          style={HAND_BOX}
        />
        <span aria-hidden className={`lamp-glow ${sky === 'night' || sky === 'dusk' ? 'opacity-100' : 'opacity-0'}`} />
      </motion.div>

      <motion.img
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        src={logoWindowSeat}
        alt="Window Seat"
        className="pointer-events-none absolute left-[3%] top-0 w-[45%]"
      />
    </div>
  );
}
