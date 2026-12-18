import React from 'react';
import {
  Eye,
  HelpCircle,
  Home,
  Pause,
  Play,
  RotateCcw,
  Vibrate,
  Volume2,
  VolumeX,
  ZapOff,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, ModalShell, ToggleChip } from './ui';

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
      subtitle={`Street ${hud.street}${hud.daily ? ' · Daily Run' : ''}`}
      icon={<Pause className="w-5 h-5" />}
      onClose={resumeRun}
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col gap-3.5">
        {/* Live Run Snapshot */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#0f1e33]/85 border border-[#FFB627]/25 p-2.5 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFE9A8]/65">
              Banked
            </div>
            <div className="font-display text-lg font-extrabold text-[#FFB627] tabular-nums">
              {formatNum(hud.banked)}
            </div>
          </div>
          <div className="border-x border-[#FFF3D6]/10">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFE9A8]/65">
              Line
            </div>
            <div className="font-display text-lg font-extrabold text-[#5eead4] tabular-nums">
              {formatNum(hud.lineCount)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFE9A8]/65">
              Distance
            </div>
            <div className="font-display text-lg font-extrabold text-[#FFF3D6] tabular-nums">
              {formatNum(hud.distance)}m
            </div>
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2.5">
          <ArcadeButton
            variant="gold"
            size="lg"
            className="w-full"
            onClick={resumeRun}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Resume</span>
          </ArcadeButton>

          <div className="grid grid-cols-2 gap-2">
            <ArcadeButton
              variant="crimson"
              size="md"
              className="w-full"
              onClick={() => startNewRun({ daily: hud.daily })}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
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
          </div>
        </div>

        {/* Quick Settings */}
        <div className="rounded-2xl bg-[#152845]/75 border border-[#FFF3D6]/12 p-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFE9A8]/70 mb-2">
            Quick Settings
          </div>
          <div className="grid grid-cols-2 gap-2">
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
        </div>

        <ArcadeButton
          variant="indigo"
          size="md"
          className="w-full"
          onClick={() => exitRunToHome()}
        >
          <Home className="w-4 h-4" />
          <span>Exit to Menu</span>
        </ArcadeButton>
      </div>
    </ModalShell>
  );
};
