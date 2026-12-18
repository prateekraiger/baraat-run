import React, { useEffect, useState } from 'react';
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

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#1D3557] text-[#FFF3D6]"
      data-reduced-motion={save.reducedMotion ? 'true' : 'false'}
      data-large-hud={save.largeHud ? 'true' : 'false'}
    >
      {/* Full-screen PixiJS background/game layer */}
      <div className="fixed inset-0 z-0">
        <GameCanvas />
      </div>

      {/* Screen Routing Layer */}
      {screen === 'home' && (
        <HomeScreen
          onOpenShop={() => setModal('shop')}
          onOpenDaily={() => setModal('daily')}
          onOpenTrophies={() => setModal('trophies')}
          onOpenHowTo={() => setModal('howto')}
        />
      )}

      {(screen === 'playing' || screen === 'paused') && <GameHUD />}

      {screen === 'paused' && modal === 'none' && (
        <PauseModal onOpenHowTo={() => setModal('howto')} />
      )}

      {screen === 'results' && (
        <ResultsScreen
          onOpenShop={() => setModal('shop')}
          onOpenShare={() => setModal('share')}
        />
      )}

      {/* Modals */}
      {modal === 'shop' && <ShopModal onClose={() => setModal('none')} />}
      {modal === 'daily' && <DailyModal onClose={() => setModal('none')} />}
      {modal === 'trophies' && <TrophiesModal onClose={() => setModal('none')} />}
      {modal === 'howto' && <HowToPlayModal onClose={() => setModal('none')} />}
      {modal === 'share' && <ShareCardModal onClose={() => setModal('none')} />}

      <ToastOverlay />
    </div>
  );
};

export default App;
