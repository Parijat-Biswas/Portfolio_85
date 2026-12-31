import { useEffect, useRef } from 'react';
import { still } from '../motion/mode';

/** The one canvas behind the page. Three.js is fetched only after the text has rendered. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stage: { dispose(): void } | undefined;
    let cancelled = false;
    const root = document.documentElement;
    Promise.all([import('../three/ParticleStage'), document.fonts.load('500 40px "JetBrains Mono"')])
      .then(([{ ParticleStage }]) => {
        if (cancelled || !canvas.current) return;
        stage = new ParticleStage({ canvas: canvas.current, still });
        if (import.meta.env.DEV) (window as unknown as { __stage: unknown }).__stage = stage;
        root.dataset.stage = 'ready';
      })
      .catch(() => {
        // No WebGL, or the file failed to load: the page works without the scene.
        root.dataset.stage = 'none';
      });
    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, []);
  return <canvas ref={canvas} className="stage" aria-hidden="true" />;
}
