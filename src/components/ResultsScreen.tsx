import React from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Flame,
  Heart,
  Home,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { activeMissions, CITIES } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, triggerHaptic } from './ui';

export interface ResultsScreenProps {
  onOpenShop: () => void;
  onOpenShare: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  onOpenShop,
  onOpenShare,
}) => {
  const save = useGameStore((s) => s.save);
  const hud = useGameStore((s) => s.hud);
  const runResults = useGameStore((s) => s.runResults);
  const startNewRun = useGameStore((s) => s.startNewRun);
  const exitRunToHome = useGameStore((s) => s.exitRunToHome);

  const stats = runResults?.stats;
  if (!stats) return null;

  const cityName = CITIES.find((c) => c.id === stats.city)?.name ?? stats.city;
  const newBestBanked = stats.banked > 0 && stats.banked >= save.best.banked;
  const newBestDist = stats.distance > 0 && stats.distance >= save.best.distance;
  const newBestLine = stats.maxLine > 0 && stats.maxLine >= save.best.line;
  const missions = activeMissions(save);

  const totalEarnedCoins =
    stats.coins +
    (runResults?.missionCoinsEarned ?? 0) +
    (runResults?.dailyResult?.bonus ?? 0);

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
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#FFF3D6]">
              {stats.banked >= 50
                ? 'DHAMAKA DELIVERY!'
                : stats.banked >= 20
                  ? 'Wah! Great Baraat!'
                  : 'Every Beat Counts!'}
            </h1>
            <p className="text-xs font-semibold text-[#FFE9A8]/80 mt-1">
              {cityName} · Street {stats.street} · {stats.tier} Tier
            </p>
          </div>
        </div>

        {/* Core Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="parchment-card rounded-2xl p-3.5 relative">
            {newBestBanked && (
              <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#E4572E] text-[#FFF3D6] text-[10px] font-extrabold shadow">
                NEW BEST!
              </span>
            )}
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D3557]/70">
              Dancers Banked
            </div>
            <div className="font-display text-3xl font-extrabold text-[#E4572E] tabular-nums">
              {formatNum(stats.banked)}
            </div>
          </div>

          <div className="parchment-card rounded-2xl p-3.5 relative">
            {newBestDist && (
              <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#0E7C7B] text-[#FFF3D6] text-[10px] font-extrabold shadow">
                NEW BEST!
              </span>
            )}
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D3557]/70">
              Distance
            </div>
            <div className="font-display text-3xl font-extrabold text-[#1D3557] tabular-nums">
              {formatNum(stats.distance)}m
            </div>
          </div>

          <div className="arcade-card rounded-2xl p-3 relative">
            {newBestLine && (
              <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold shadow">
                BEST LINE!
              </span>
            )}
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFE9A8]/75">
              Best Line
            </div>
            <div className="font-display text-2xl font-extrabold text-[#FFF3D6] tabular-nums">
              {formatNum(stats.maxLine)}
            </div>
          </div>

          <div className="arcade-card rounded-2xl p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFE9A8]/75">
              Coins Earned
            </div>
            <div className="font-display text-2xl font-extrabold text-[#FFB627] tabular-nums flex items-center gap-1.5">
              <Coins className="w-5 h-5" />
              <span>+{formatNum(totalEarnedCoins)}</span>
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
          <div className="arcade-card rounded-2xl p-3.5 border-[#FFB627]">
            <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              Achievements Unlocked!
            </h2>
            <div className="flex flex-col gap-1.5">
              {runResults.unlockedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center justify-between gap-2 bg-[#152845] rounded-xl px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-[#FFF3D6]">{ach.name}</div>
                    <div className="text-[#FFE9A8]/75">{ach.desc}</div>
                  </div>
                  <span className="font-extrabold text-[#FFB627] shrink-0">
                    +{ach.reward}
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
                  <span className="text-[#FFB627] shrink-0">DONE!</span>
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
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#FFF3D6]">{m.text}</span>
                      <span className="text-[#FFB627] tabular-nums">
                        {formatNum(prog)}/{formatNum(m.target)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#0f1e33] overflow-hidden mt-1">
                      <div
                        className="h-full bg-[#FFB627]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Revive option if available */}
        {hud.revivesLeft > 0 && (
          <ArcadeButton
            variant="crimson"
            size="lg"
            className="w-full"
            onClick={() => {
              triggerHaptic(20);
              window.dispatchEvent(new CustomEvent('baraat:revive'));
            }}
          >
            <Heart className="w-5 h-5 fill-current" />
            <span>Revive Baraat ({hud.revivesLeft} left)</span>
          </ArcadeButton>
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
