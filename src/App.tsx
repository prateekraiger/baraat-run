import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { audio } from './audio/index';
import { DailyModal } from './components/DailyModal';
import { GameHUD } from './components/GameHUD';
import { HomeScreen } from './components/HomeScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { ResultsScreen } from './components/ResultsScreen';
import { ShareCardModal } from './components/ShareCardModal';
import { ShopModal } from './components/ShopModal';
import { ToastOverlay } from './components/ToastOverlay';
import { GameCanvas } from './game';
import { useGameStore } from './store/gameStore';

type ActiveModal = 'none' | 'shop' | 'daily' | 'trophies' | 'howto' | 'share';

import { TrophiesModal } from './components/TrophiesModal';

export const App: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const save = useGameStore((s) => s.save);
  const pauseRun = useGameStore((s) => s.pauseRun);
  const resumeRun = useGameStore((s) => s.resumeRun);
  const toggleMuted = useGameStore((s) => s.toggleMuted);

  const [modal, setModal] = useState<ActiveModal>('none');

  // Keep audio mute state synced with persisted save
  useEffect(() => {
    audio.setMuted(save.muted);
  }, [save.muted]);

  // Global keyboard shortcuts: Esc / P (pause/resume), M (mute), H (help)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();

      if (key === 'm') {
        toggleMuted();
        return;
      }

      if (key === 'h') {
        setModal((prev) => (prev === 'howto' ? 'none' : 'howto'));
        return;
      }

      if (e.key === 'Escape' || key === 'p') {
        if (modal !== 'none') {
          if (e.key === 'Escape') setModal('none');
          return;
        }
        if (screen === 'playing') {
          pauseRun();
        } else if (screen === 'paused') {
          resumeRun();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modal, pauseRun, resumeRun, toggleMuted]);

  const screenTransition = save.reducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.85 };

  return (
    <MotionConfig reducedMotion={save.reducedMotion ? 'always' : 'user'}>
      <div
        className="safe-area-shell relative w-full h-full overflow-hidden bg-[#1D3557] text-[#FFF3D6]"
        data-reduced-motion={save.reducedMotion ? 'true' : 'false'}
        data-large-hud={save.largeHud ? 'true' : 'false'}
      >
        {/* Full-screen PixiJS background/game layer */}
        <div className="fixed inset-0 z-0">
          <GameCanvas />
        </div>

        {/* Screen Routing Layer */}
        <AnimatePresence mode="wait">
          {screen === 'home' && (
            <motion.div
              key="home"
              className="relative z-10 w-full h-full"
              initial={save.reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={save.reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={screenTransition}
            >
              <HomeScreen
                onOpenShop={() => setModal('shop')}
                onOpenDaily={() => setModal('daily')}
                onOpenTrophies={() => setModal('trophies')}
                onOpenHowTo={() => setModal('howto')}
              />
            </motion.div>
          )}

          {(screen === 'playing' || screen === 'paused') && (
            <motion.div
              key="hud"
              className="pointer-events-none fixed inset-0 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: save.reducedMotion ? 0.01 : 0.18 }}
            >
              <GameHUD />
            </motion.div>
          )}

          {screen === 'results' && (
            <motion.div
              key="results"
              className="relative z-20 w-full h-full"
              initial={save.reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={save.reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={screenTransition}
            >
              <ResultsScreen
                onOpenShop={() => setModal('shop')}
                onOpenShare={() => setModal('share')}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause Overlay */}
        <AnimatePresence>
          {screen === 'paused' && modal === 'none' && (
            <PauseModal key="pause" onOpenHowTo={() => setModal('howto')} />
          )}
        </AnimatePresence>

        {/* Modals */}
        <AnimatePresence mode="wait">
          {modal === 'shop' && <ShopModal key="shop" onClose={() => setModal('none')} />}
          {modal === 'daily' && <DailyModal key="daily" onClose={() => setModal('none')} />}
          {modal === 'trophies' && <TrophiesModal key="trophies" onClose={() => setModal('none')} />}
          {modal === 'howto' && <HowToPlayModal key="howto" onClose={() => setModal('none')} />}
          {modal === 'share' && <ShareCardModal key="share" onClose={() => setModal('none')} />}
        </AnimatePresence>

        <ToastOverlay />
      </div>
    </MotionConfig>
  );
};

export default App;
