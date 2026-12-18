import { useEffect, useRef } from 'react';
import { audio } from '../audio/audio';
import { useGameStore } from '../store/gameStore';
import { BaraatRenderer } from './BaraatRenderer';

export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    const renderer = new BaraatRenderer(host);

    void renderer.init().then(() => {
      if (!cancelled) {
        renderer.resize();
      }
    });

    const onResize = () => {
      renderer.resize();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onResize);
      ro.observe(host);
    }
    window.addEventListener('resize', onResize);

    const onVisibilityChange = () => {
      const hidden = document.hidden;
      audio.setHidden(hidden);
      if (hidden) {
        const store = useGameStore.getState();
        if (store.screen === 'playing') {
          store.pauseRun();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      if (ro) {
        ro.disconnect();
      }
      renderer.destroy();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      aria-label="Baraat Run Game Canvas"
    />
  );
}
