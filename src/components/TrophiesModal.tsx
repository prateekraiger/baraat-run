import React from 'react';
import { Award, BarChart3, CheckCircle2, Coins, History, Trophy } from 'lucide-react';
import { achievementProgress, CITIES } from '../engine';
import { useGameStore } from '../store/gameStore';
import { formatDuration, formatNum, ModalShell } from './ui';

export interface TrophiesModalProps {
  onClose: () => void;
}

export const TrophiesModal: React.FC<TrophiesModalProps> = ({ onClose }) => {
  const save = useGameStore((s) => s.save);
  const achievements = achievementProgress(save);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalPct = Math.round((unlockedCount / Math.max(1, achievements.length)) * 100);

  return (
    <ModalShell
      title="Trophies & Stats"
      subtitle={`${unlockedCount}/${achievements.length} Achievements Unlocked`}
      icon={<Trophy className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      headerRight={
        <span className="px-2.5 py-1 rounded-full bg-[#FFB627]/20 border border-[#FFB627]/50 text-[#FFB627] text-xs font-extrabold tabular-nums">
          {totalPct}%
        </span>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Overall Trophy Progress */}
        <div className="rounded-2xl bg-[#0f1e33]/85 border border-[#FFB627]/25 p-3">
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-[#FFE9A8]">Baraat Trophy Collection</span>
            <span className="text-[#FFB627] tabular-nums">
              {unlockedCount} / {achievements.length}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#152845] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FFB627] to-[#5eead4] transition-all duration-500"
              style={{ width: `${totalPct}%` }}
            />
          </div>
        </div>

        {/* Achievements Grid */}
        <section>
          <h3 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2.5 flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            <span>Achievements ({achievements.length})</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {achievements.map((a) => {
              const pct = Math.min(100, Math.round((a.progress / a.target) * 100));
              return (
                <div
                  key={a.id}
                  className={`rounded-2xl p-3 border transition-colors ${
                    a.unlocked
                      ? 'bg-[#1D3557] border-[#FFB627] shadow-[0_0_16px_rgba(255,182,39,0.14)]'
                      : 'bg-[#152845]/75 border-[#FFF3D6]/15 opacity-90 hover:border-[#FFF3D6]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {a.unlocked && (
                          <CheckCircle2 className="w-4 h-4 text-[#5eead4] shrink-0" />
                        )}
                        <h4 className="font-extrabold text-xs sm:text-sm text-[#FFF3D6] truncate">
                          {a.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-[#FFE9A8]/75 mt-0.5">{a.desc}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                        a.unlocked
                          ? 'bg-[#FFB627]/20 text-[#FFB627]'
                          : 'bg-[#0f1e33] text-[#FFB627]'
                      }`}
                    >
                      <Coins className="w-3 h-3" />+{a.reward}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[#0f1e33] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          a.unlocked ? 'bg-[#5eead4]' : 'bg-[#FFB627]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[#FFE9A8]/80 tabular-nums">
                      {formatNum(a.progress)}/{formatNum(a.target)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Lifetime Stats */}
        <section>
          <h3 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2.5 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" />
            <span>Lifetime Baraat Stats</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              ['Total Runs', formatNum(save.runs)],
              ['Total Banked', formatNum(save.stats.totalBanked)],
              ['Best Line', formatNum(save.stats.bestLine)],
              ['Playtime', formatDuration(save.stats.playtimeSec)],
              ['Coins Earned', formatNum(save.stats.totalCoinsEarned)],
              ['On-Beat Blasts', formatNum(save.stats.onBeats)],
              ['Cow Near-Misses', formatNum(save.stats.cowNearMisses)],
              ['Best Venues', formatNum(save.stats.bestVenues)],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl bg-[#152845]/80 border border-[#FFF3D6]/15 p-2.5 hover:border-[#FFB627]/35 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-[#FFE9A8]/70">
                  {label}
                </div>
                <div className="font-display font-extrabold text-base text-[#FFF3D6] tabular-nums mt-0.5">
                  {val}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top-5 Runs History */}
        <section>
          <h3 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2.5 flex items-center gap-1.5">
            <History className="w-4 h-4" />
            <span>Top 5 Runs</span>
          </h3>
          {save.history.length === 0 ? (
            <p className="text-xs text-[#FFE9A8]/70 bg-[#152845]/70 rounded-xl p-3 border border-[#FFF3D6]/10">
              Complete a run to record your top baraat history!
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {save.history.map((run, idx) => {
                const cityName = CITIES.find((c) => c.id === run.city)?.name ?? run.city;
                const rankBadge =
                  idx === 0
                    ? 'bg-[#FFB627] text-[#1D3557]'
                    : idx === 1
                      ? 'bg-[#FFF3D6]/85 text-[#1D3557]'
                      : idx === 2
                        ? 'bg-[#E4572E]/85 text-[#FFF3D6]'
                        : 'bg-[#FFB627]/20 text-[#FFB627]';
                return (
                  <div
                    key={`${run.dateKey ?? 'run'}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#152845]/80 border border-[#FFF3D6]/12 px-3 py-2 text-xs hover:border-[#FFB627]/35 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md font-extrabold flex items-center justify-center shrink-0 ${rankBadge}`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 truncate">
                        <span className="font-extrabold text-[#FFF3D6]">
                          {formatNum(run.banked)} banked
                        </span>{' '}
                        <span className="text-[#FFE9A8]/75">
                          · {formatNum(run.distance)}m · {cityName}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {run.daily && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold">
                          DAILY
                        </span>
                      )}
                      <span className="text-[#5eead4] font-bold">{run.tier}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </ModalShell>
  );
};
