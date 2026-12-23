import { forwardRef, useEffect, useRef, useImperativeHandle } from 'react';
import windowVideo from '@/assets/window-sky.mp4';
import { layerGradient, SKY_LAYERS, type Sky } from '@/lib/sky';

/** The airplane window: looping clouds, tinted to match the time of day. */
export const WindowView = forwardRef<HTMLVideoElement, { sky: Sky }>(({ sky }, ref) => {
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => video.current!);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) video.current?.pause();
  }, []);

  return (
    <div className="relative isolate h-full w-full overflow-hidden rounded-full" data-sky={sky}>
      <video
        ref={video}
        src={windowVideo}
        autoPlay
        loop
        muted
        playsInline
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      {(Object.keys(SKY_LAYERS) as Sky[]).flatMap((name) =>
        SKY_LAYERS[name].map((layer) => (
          <div
            key={name + layer.blend}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{
              background: layerGradient(layer),
              mixBlendMode: layer.blend,
              opacity: name === sky ? 1 : 0,
            }}
          />
        ))
      )}
    </div>
  );
});
WindowView.displayName = 'WindowView';
