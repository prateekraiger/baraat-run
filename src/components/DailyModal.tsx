import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, ModalShell } from './ui';

export interface DailyModalProps {
  onClose: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => (n < 10 ? '0' : '') + n;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export const DailyModal: React.FC<DailyModalProps> = ({ onClose }) => {
  const daily = useGameStore((s) => s.daily);
  const startNewRun = useGameStore((s) => s.startNewRun);
  const [remainingMs, setRemainingMs] = useState(daily.nextInMs);

  useEffect(() => {
    const startAt = Date.now();
    const baseMs = daily.nextInMs;
    setRemainingMs(baseMs);
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      setRemainingMs(Math.max(0, baseMs - elapsed));
    }, 1000);
    return () => window.clearInterval(id);
  }, [daily.nextInMs, daily.dateKey]);

  return (
    <ModalShell
      title="Daily Baraat Street"
      subtitle={`IST Date: ${daily.dateKey} · Seeded for everyone`}
      icon={<Calendar className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-md"
      headerRight={
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
            daily.playedToday
              ? 'bg-[#0E7C7B]/30 border-[#5eead4]/50 text-[#5eead4]'
              : 'bg-[#FFB627]/20 border-[#FFB627]/60 text-[#FFB627]'
          }`}
        >
          {daily.playedToday ? 'Played Today' : 'Fresh Street'}
        </span>
      }
    >
      <div className="flex flex-col gap-3.5">
        {/* Streak + Freeze */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="parchment-card rounded-2xl p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D3557]/70 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#E4572E]" />
              Current Streak
            </div>
            <div className="font-display text-3xl font-extrabold text-[#E4572E] mt-0.5 tabular-nums">
              {daily.streak} {daily.streak === 1 ? 'day' : 'days'}
            </div>
          </div>

          <div className="rounded-2xl bg-[#152845]/90 border border-[#FFF3D6]/15 p-3.5 flex flex-col justify-between">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFE9A8]/75 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5eead4]" />
              Weekly Freeze
            </div>
            <div
              className={`text-xs font-extrabold mt-1 ${
                daily.freezeAvailable ? 'text-[#5eead4]' : 'text-[#FFE9A8]/60'
              }`}
            >
              {daily.freezeAvailable
                ? 'Ready (protects 1 missed day)'
                : 'Used this week'}
            </div>
          </div>
        </div>

        {/* Daily Mission */}
        <div
          className={`rounded-2xl p-3.5 border-2 transition-colors ${
            daily.missionDone
              ? 'bg-[#0E7C7B]/20 border-[#5eead4]/50'
              : 'bg-[#152845]/90 border-[#FFB627]/55'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFB627] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Today&apos;s Bonus Mission
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[11px] font-extrabold">
              +{daily.mission.bonus} coins
            </span>
          </div>
          <p className="font-bold text-sm text-[#FFF3D6] mt-1.5">
            {daily.mission.text}
          </p>
          {daily.missionDone && (
            <p className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5eead4] mt-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Completed today!
            </p>
          )}
        </div>

        {/* Daily Best */}
        <div className="rounded-2xl bg-[#152845]/80 border border-[#FFF3D6]/15 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFE9A8] mb-2">
            <Trophy className="w-4 h-4 text-[#FFB627]" />
            <span>Personal Daily Best</span>
          </div>
          {daily.best ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#0f1e33]/85 rounded-xl p-2 border border-[#FFF3D6]/10">
                <div className="text-[10px] text-[#FFE9A8]/70 font-bold uppercase">Banked</div>
                <div className="font-display font-extrabold text-base text-[#FFB627] tabular-nums">
                  {formatNum(daily.best.banked)}
                </div>
              </div>
              <div className="bg-[#0f1e33]/85 rounded-xl p-2 border border-[#FFF3D6]/10">
                <div className="text-[10px] text-[#FFE9A8]/70 font-bold uppercase">Distance</div>
                <div className="font-display font-extrabold text-base text-[#FFF3D6] tabular-nums">
                  {formatNum(daily.best.distance)}m
                </div>
              </div>
              <div className="bg-[#0f1e33]/85 rounded-xl p-2 border border-[#FFF3D6]/10">
                <div className="text-[10px] text-[#FFE9A8]/70 font-bold uppercase">Coins</div>
                <div className="font-display font-extrabold text-base text-[#5eead4] tabular-nums">
                  {formatNum(daily.best.coins)}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#FFE9A8]/70">
              No daily run recorded yet. Set today&apos;s mark!
            </p>
          )}
        </div>

        {/* Countdown */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0f1e33]/85 border border-[#FFF3D6]/12 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#FFE9A8]/85 font-semibold">
            <Clock className="w-4 h-4 text-[#4CC9F0]" />
            Next Daily Street (IST)
          </span>
          <span className="font-extrabold text-[#4CC9F0] tabular-nums tracking-wider">
            {formatCountdown(remainingMs)}
          </span>
        </div>

        <ArcadeButton
          variant="gold"
          size="lg"
          className="w-full"
          onClick={() => {
            onClose();
            startNewRun({ daily: true });
          }}
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{daily.playedToday ? 'Replay Daily Street' : 'Play Daily Street'}</span>
        </ArcadeButton>
      </div>
    </ModalShell>
  );
};
