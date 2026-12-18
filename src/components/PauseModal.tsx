import React from 'react';
import {
  Eye,
  HelpCircle,
  Home,
  Play,
  RotateCcw,
  Vibrate,
  Volume2,
  VolumeX,
  ZapOff,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, ModalShell, ToggleChip } from './ui';

export interface PauseModalProps {
  onOpenHowTo: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ onOpenHowTo }) => {
  const save = useGameStore((s) => s.save);
  const hud = useGameStore((s) => s.hud);
  const resumeRun = useGameStore((s) => s.resumeRun);
  const startNewRun = useGameStore((s) => s.startNewRun);
  const exitRunToHome = useGameStore((s) => s.exitRunToHome);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const toggleReducedMotion = useGameStore((s) => s.toggleReducedMotion);
  const toggleLargeHud = useGameStore((s) => s.toggleLargeHud);

  return (
    <ModalShell
      title="Baraat Paused"
      subtitle={`Street ${hud.street} · ${hud.banked} banked · ${hud.distance}m`}
      onClose={resumeRun}
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col gap-3">
        <ArcadeButton
          variant="gold"
          size="lg"
          className="w-full"
          onClick={resumeRun}
        >
          <Play className="w-5 h-5 fill-current" />
          <span>Resume</span>
        </ArcadeButton>

        <ArcadeButton
          variant="crimson"
          size="md"
          className="w-full"
          onClick={() => startNewRun({ daily: hud.daily })}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Run</span>
        </ArcadeButton>

        <ArcadeButton
          variant="teal"
          size="md"
          className="w-full"
          onClick={onOpenHowTo}
        >
          <HelpCircle className="w-4 h-4" />
          <span>How to Play</span>
        </ArcadeButton>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <ToggleChip
            label={save.muted ? 'Muted' : 'Sound'}
            active={!save.muted}
            onToggle={toggleMuted}
            icon={save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          />
          <ToggleChip
            label="Haptics"
            active={save.haptics}
            onToggle={toggleHaptics}
            icon={<Vibrate className="w-4 h-4" />}
          />
          <ToggleChip
            label="Less Motion"
            active={save.reducedMotion}
            onToggle={toggleReducedMotion}
            icon={<ZapOff className="w-4 h-4" />}
          />
          <ToggleChip
            label="Big Text"
            active={save.largeHud}
            onToggle={toggleLargeHud}
            icon={<Eye className="w-4 h-4" />}
          />
        </div>

        <ArcadeButton
          variant="indigo"
          size="md"
          className="w-full mt-1"
          onClick={() => exitRunToHome()}
        >
          <Home className="w-4 h-4" />
          <span>Exit to Menu</span>
        </ArcadeButton>
      </div>
    </ModalShell>
  );
};
