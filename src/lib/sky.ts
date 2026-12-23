// The view outside the window follows the local clock. Each sky is a set of colour
// layers blended over the same cloud film, so CSS and the postcard canvas match.

export type Sky = 'dawn' | 'day' | 'dusk' | 'night';

interface Layer {
  blend: 'color' | 'multiply' | 'soft-light';
  /** Top to bottom. */
  colors: string[];
}

export const SKIES: Sky[] = ['dawn', 'day', 'dusk', 'night'];

export const SKY_LAYERS: Record<Sky, Layer[]> = {
  day: [],
  dawn: [
    { blend: 'color', colors: ['#9fc3e6', '#f3c6c0', '#f6d3a0'] },
    { blend: 'soft-light', colors: ['#ffffff', '#ffe9d6'] },
  ],
  dusk: [
    { blend: 'color', colors: ['#7a6bb0', '#e58a86', '#f2a65a'] },
    { blend: 'multiply', colors: ['#c9bfe6', '#ffe6d8', '#ffeccb'] },
  ],
  night: [
    { blend: 'color', colors: ['#2f4a86', '#3f5f9c'] },
    { blend: 'multiply', colors: ['#34426f', '#5f76ab', '#8ea2cc'] },
  ],
};

export function skyFor(date: Date): Sky {
  const hour = date.getHours();
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export const layerGradient = (layer: Layer) => `linear-gradient(to bottom, ${layer.colors.join(', ')})`;
