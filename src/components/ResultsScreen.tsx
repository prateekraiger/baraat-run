import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Flame,
  Home,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { activeMissions, CITIES, CONFIG } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum } from './ui';

export interface ResultsScreenProps {
  onOpenShop: () => void;
  onOpenShare: () => void;
}

function useCountUp(target: number, reducedMotion: boolean, durationMs = 650): number {
  const [val, setVal] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion || target <= 0) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * eased));
      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, reducedMotion, durationMs]);

  return val;
}

const TIER_STYLES: Record<string, string> = {
  DHAMAKA:
    'bg-gradient-to-r from-[#FFB627] via-[#FF8FA3] to-[#EF476F] text-[#1D3557] border-[#FFF3D6] shadow-[0_0_20px_rgba(255,182,39,0.5)]',
  'Full Baraat':
    'bg-[#EF476F]/25 text-[#FF8FA3] border-[#EF476F]/70 shadow-[0_0_14px_rgba(239,71,111,0.3)]',
  Baraat: 'bg-[#0E7C7B]/35 text-[#5eead4] border-[#5eead4]/60',
  'Warm-up': 'bg-[#274775]/80 text-[#FFE9A8] border-[#FFF3D6]/25',
};

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  onOpenShop,
  onOpenShare,
}) => {
  const save = useGameStore((s) => s.save);
  const runResults = useGameStore((s) => s.runResults);
  const startNewRun = useGameStore((s) => s.startNewRun);
  const exitRunToHome = useGameStore((s) => s.exitRunToHome);

  const stats = runResults?.stats;
  const totalEarnedCoins =
    (stats?.coins ?? 0) +
    (runResults?.missionCoinsEarned ?? 0) +
    (runResults?.dailyResult?.bonus ?? 0);

  const animBanked = useCountUp(stats?.banked ?? 0, save.reducedMotion, 700);
  const animDist = useCountUp(stats?.distance ?? 0, save.reducedMotion, 650);
  const animLine = useCountUp(stats?.maxLine ?? 0, save.reducedMotion, 550);
  const animCoins = useCountUp(totalEarnedCoins, save.reducedMotion, 700);

  if (!stats) return null;

  const cityName = CITIES.find((c) => c.id === stats.city)?.name ?? stats.city;
  const newBestBanked = stats.banked > 0 && stats.banked >= save.best.banked;
  const newBestDist = stats.distance > 0 && stats.distance >= save.best.distance;
  const newBestLine = stats.maxLine > 0 && stats.maxLine >= save.best.line;
  const missions = activeMissions(save);

  const tierDef = CONFIG.TIERS.find((t) => t.name === stats.tier);
  const tierClass = TIER_STYLES[stats.tier] ?? TIER_STYLES['Warm-up'];

  return (
    <div className="baraat-scroll relative z-20 h-full w-full overflow-y-auto px-3 py-4 sm:px-6 flex flex-col items-center">
      <div className="w-full max-w-lg flex flex-col gap-3.5 pb-6 my-auto">
        {/* Header Celebration */}
        <div className="arcade-card rounded-3xl overflow-hidden text-center">
          <div className="toran-border h-2.5 w-full" />
          <div className="px-4 py-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFB627]/20 border border-[#FFB627]/50 text-[#FFB627] text-xs font-extrabold uppercase tracking-wider mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{stats.daily ? 'Daily Baraat Complete' : 'Baraat Complete'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#FFF3D6] tracking-tight">
              {stats.banked >= 50
                ? 'DHAMAKA DELIVERY!'
                : stats.banked >= 20
                  ? 'Wah! Great Baraat!'
                  : 'Every Beat Counts!'}
            </h1>
            <div className="mt-2 flex items-center justify-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[#FFE9A8]/85">
                {cityName} · Street {stats.street}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-extrabold ${tierClass}`}
              >
                <Zap className="w-3 h-3" />
                <span>{stats.tier} Tier</span>
                {tierDef && tierDef.mult > 1 && (
                  <span className="opacity-85">({tierDef.mult}x)</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Core Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="parchment-card rounded-2xl p-3.5 relative">
            {newBestBanked && (
              <span className="absolute -top-2 right-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#E4572E] via-[#FFB627] to-[#E4572E] text-[#FFF3D6] text-[10px] font-extrabold shadow-md animate-pulse">
                NEW BEST!
              </span>
            )}
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D3557]/70">
              Dancers Banked
            </div>
            <div className="font-display text-3xl font-extrabold text-[#E4572E] tabular-nums">
              {formatNum(animBanked)}
            </div>
          </div>

          <div className="parchment-card rounded-2xl p-3.5 relative">
            {newBestDist && (
              <span className="absolute -top-2 right-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#0E7C7B] via-[#4CC9F0] to-[#0E7C7B] text-[#FFF3D6] text-[10px] font-extrabold shadow-md animate-pulse">
                NEW BEST!
              </span>
            )}
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D3557]/70">
              Distance
            </div>
            <div className="font-display text-3xl font-extrabold text-[#1D3557] tabular-nums">
              {formatNum(animDist)}m
            </div>
          </div>

          <div className="arcade-card rounded-2xl p-3 relative">
            {newBestLine && (
              <span className="absolute -top-2 right-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFB627] via-[#FFF3D6] to-[#FFB627] text-[#1D3557] text-[10px] font-extrabold shadow-md animate-pulse">
                BEST LINE!
              </span>
            )}
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFE9A8]/75">
              Best Line
            </div>
            <div className="font-display text-2xl font-extrabold text-[#FFF3D6] tabular-nums">
              {formatNum(animLine)}
            </div>
          </div>

          <div className="arcade-card rounded-2xl p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFE9A8]/75">
              Coins Earned
            </div>
            <div className="font-display text-2xl font-extrabold text-[#FFB627] tabular-nums flex items-center gap-1.5">
              <Coins className="w-5 h-5" />
              <span>+{formatNum(animCoins)}</span>
            </div>
          </div>
        </div>

        {/* Daily Result Banner */}
        {runResults?.dailyResult && (
          <div className="arcade-card rounded-2xl p-3.5 border-[#5eead4]/50">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-sm text-[#5eead4]">
                <Flame className="w-4 h-4 text-[#FFB627]" />
                Daily Streak: {runResults.dailyResult.streak} days
              </span>
              {runResults.dailyResult.isBest && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold">
                  NEW DAILY BEST
                </span>
              )}
            </div>
            {runResults.dailyResult.bonus > 0 && (
              <p className="text-xs font-bold text-[#FFB627] mt-1">
                Daily Mission Complete! +{runResults.dailyResult.bonus} bonus coins
              </p>
            )}
          </div>
        )}

        {/* Unlocked Achievements */}
        {runResults && runResults.unlockedAchievements.length > 0 && (
          <div className="arcade-card rounded-2xl p-3.5 border-[#FFB627] shadow-[0_0_24px_rgba(255,182,39,0.2)]">
            <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              Achievements Unlocked!
            </h2>
            <div className="flex flex-col gap-1.5">
              {runResults.unlockedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center justify-between gap-2 bg-[#152845] border border-[#FFB627]/30 rounded-xl px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-[#FFF3D6]">{ach.name}</div>
                    <div className="text-[#FFE9A8]/75">{ach.desc}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFB627]/15 font-extrabold text-[#FFB627] shrink-0">
                    <Coins className="w-3 h-3" />+{ach.reward}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Completed & Active Missions */}
        {(runResults?.completedMissions.length || missions.length > 0) && (
          <div className="arcade-card rounded-2xl p-3.5">
            <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFE9A8] mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#FFB627]" />
              Missions
            </h2>
            <div className="flex flex-col gap-2">
              {runResults?.completedMissions.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 bg-[#0E7C7B]/25 border border-[#5eead4]/40 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <span className="inline-flex items-center gap-1.5 text-[#5eead4]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {m.text}
                  </span>
                  <span className="text-[#FFB627] shrink-0 font-extrabold">DONE!</span>
                </div>
              ))}
              {missions.map((m) => {
                const prog = Math.min(m.target, save.missions[m.id] || 0);
                const pct = Math.min(100, Math.round((prog / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className="bg-[#152845]/75 rounded-xl px-3 py-2 border border-[#FFF3D6]/10"
                  >
                    <div className="flex items-center justify-between text-xs font-bold gap-2">
                      <span className="text-[#FFF3D6] truncate">{m.text}</span>
                      <span className="text-[#FFB627] tabular-nums shrink-0">
                        {formatNum(prog)}/{formatNum(m.target)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0f1e33] overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-gradient-to-r from-[#FFB627] to-[#E4572E] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <ArcadeButton
            variant="gold"
            size="lg"
            className="col-span-2"
            onClick={() => startNewRun({ daily: stats.daily })}
          >
            <RotateCcw className="w-5 h-5" />
            <span>Play Again</span>
          </ArcadeButton>

          <ArcadeButton variant="teal" size="md" onClick={onOpenShare}>
            <Share2 className="w-4 h-4" />
            <span>Share Card</span>
          </ArcadeButton>

          <ArcadeButton variant="crimson" size="md" onClick={onOpenShop}>
            <ShoppingBag className="w-4 h-4" />
            <span>Bazaar ({formatNum(save.coins)})</span>
          </ArcadeButton>

          <ArcadeButton
            variant="indigo"
            size="md"
            className="col-span-2"
            onClick={() => exitRunToHome(stats)}
          >
            <Home className="w-4 h-4" />
            <span>Back to Menu</span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
};
