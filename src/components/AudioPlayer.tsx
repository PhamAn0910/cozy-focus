import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Volume2 } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { startGamma, type GammaSound } from '@/lib/gammaAudio';
import { DEFAULT_STATE, readState, writeState } from '@/lib/session';

export function AudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_STATE.audioVolume);
  const sound = useRef<GammaSound | null>(null);

  useEffect(() => {
    void readState().then((state) => setVolume(state.audioVolume));
    return () => sound.current?.stop();
  }, []);

  const changeVolume = (next: number) => {
    setVolume(next);
    sound.current?.setVolume(next);
  };

  const togglePlay = () => {
    if (sound.current) {
      sound.current.stop();
      sound.current = null;
    } else {
      sound.current = startGamma(volume);
    }
    setIsPlaying(sound.current !== null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.6 }}
      className="glass-panel px-5 py-3 flex items-center gap-4"
    >
      <div className="flex flex-col">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Focus Primer</span>
        <span className="text-sm font-medium text-foreground">40Hz Gamma</span>
      </div>

      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause 40Hz focus sound' : 'Play 40Hz focus sound'}
        title="Plays while this tab stays open"
        className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shadow-sm hover:shadow transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {isPlaying ? (
          <Pause aria-hidden className="w-4 h-4 text-foreground" />
        ) : (
          <Play aria-hidden className="w-4 h-4 text-foreground ml-0.5" />
        )}
      </motion.button>

      <div className="flex items-center gap-2">
        <Volume2 aria-hidden className="w-4 h-4 text-muted-foreground" />
        <Slider
          aria-label="Volume"
          value={[volume]}
          onValueChange={([next]) => changeVolume(next)}
          onValueCommit={([next]) => void writeState({ audioVolume: next })}
          max={100}
          step={1}
          className="w-20"
        />
      </div>
    </motion.div>
  );
}
