import React from 'react';
import {
  Calendar,
  Coins,
  Eye,
  Flame,
  HelpCircle,
  MapPin,
  Play,
  ShoppingBag,
  Sparkles,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  ZapOff,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  activeMissions,
  CITIES,
  cityUnlocked,
  CONFIG,
} from '../engine';
import type { DifficultyName, FestivalSetting } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, playClick, ToggleChip } from './ui';

export interface HomeScreenProps {
  onOpenShop: () => void;
  onOpenDaily: () => void;
  onOpenTrophies: () => void;
  onOpenHowTo: () => void;
}

const DIFF_ORDER: readonly DifficultyName[] = ['chill', 'baraat', 'dhamaka'];

const FESTIVAL_OPTIONS: readonly { id: FestivalSetting; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'diwali', label: 'Diwali' },
  { id: 'holi', label: 'Holi' },
  { id: 'monsoon', label: 'Monsoon' },
  { id: 'off', label: 'Off' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenShop,
  onOpenDaily,
  onOpenTrophies,
  onOpenHowTo,
}) => {
  const save = useGameStore((s) => s.save);
  const daily = useGameStore((s) => s.daily);
  const festival = useGameStore((s) => s.festival);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const setCity = useGameStore((s) => s.setCity);
  const setFestival = useGameStore((s) => s.setFestival);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const toggleReducedMotion = useGameStore((s) => s.toggleReducedMotion);
  const toggleLargeHud = useGameStore((s) => s.toggleLargeHud);
  const startNewRun = useGameStore((s) => s.startNewRun);

  const totalBanked = Math.max(save.stats.totalBanked, save.best.banked);
  const activeCity = CITIES.find((c) => c.id === save.city) ?? CITIES[0];
  const nextLockedCity = CITIES.find((c) => !cityUnlocked(save, c.id)) ?? null;
  const nextCityPct = nextLockedCity
    ? Math.min(100, Math.round((totalBanked / nextLockedCity.unlockBanked) * 100))
    : 100;

  const missions = activeMissions(save);

  return (
    <div className="baraat-scroll relative z-10 h-full w-full overflow-y-auto px-3 py-3 sm:px-6 sm:py-5 flex flex-col items-center">
      <div className="w-full max-w-xl flex flex-col gap-3.5 pb-6 my-auto">
        {/* Top bar: Coins + Best */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              onOpenShop();
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#152845]/90 border-2 border-[#FFB627]/60 text-[#FFF3D6] shadow-lg hover:border-[#FFB627] transition-colors cursor-pointer"
          >
            <Coins className="w-4 h-4 text-[#FFB627]" />
            <span className="font-extrabold text-sm tabular-nums">
              {formatNum(save.coins)}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {save.best.banked > 0 && (
              <div className="px-3 py-1.5 rounded-2xl bg-[#152845]/85 border border-[#FFF3D6]/20 text-xs font-bold text-[#FFE9A8]">
                Best: <span className="text-[#FFB627]">{formatNum(save.best.banked)}</span> banked ·{' '}
                <span>{formatNum(save.best.distance)}m</span>
              </div>
            )}
          </div>
        </div>

        {/* Festive Title Banner */}
        <header className="arcade-card rounded-3xl overflow-hidden text-center relative">
          <div className="toran-border h-2.5 w-full" />
          <div className="px-4 py-4 sm:py-5">
            {festival && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-2 rounded-full bg-[#EF476F]/20 border border-[#EF476F]/60 text-[#FFE9A8] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB627]" />
                <span>{festival.name}</span>
              </div>
            )}
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FFF3D6] drop-shadow-[0_4px_0_#101d33]">
              BARAAT <span className="text-[#FFB627]">RUN</span>
            </h1>
            <p className="font-display text-sm sm:text-base font-bold tracking-widest uppercase text-[#FF9D80] mt-0.5">
              Dhol Dhamaka
            </p>
          </div>
        </header>

        {/* Active City Badge + Progress to Next City */}
        <section className="arcade-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FFB627]" />
              <span className="font-extrabold text-sm text-[#FFF3D6]">
                {activeCity.name}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#0E7C7B]/35 border border-[#5eead4]/35 text-[#FFF3D6] font-semibold">
                {activeCity.emphasis} street
              </span>
            </div>
            {nextLockedCity ? (
              <span className="text-xs font-bold text-[#FFE9A8]/85">
                Next: {nextLockedCity.name} ({formatNum(totalBanked)}/{formatNum(nextLockedCity.unlockBanked)})
              </span>
            ) : (
              <span className="text-xs font-bold text-[#5eead4]">All 5 Cities Unlocked!</span>
            )}
          </div>

          {nextLockedCity && (
            <div className="h-2 w-full rounded-full bg-[#0f1e33] overflow-hidden mb-2.5 border border-[#FFF3D6]/10">
              <div
                className="h-full bg-gradient-to-r from-[#FFB627] to-[#E4572E] transition-all duration-300"
                style={{ width: `${nextCityPct}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {CITIES.map((city) => {
              const unlocked = cityUnlocked(save, city.id);
              const active = save.city === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) {
                      playClick();
                      setCity(city.id);
                    }
                  }}
                  title={
                    unlocked
                      ? `Play in ${city.name}`
                      : `Bank ${city.unlockBanked} total dancers to unlock ${city.name}`
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#FFB627] text-[#1D3557] border-[#FFF3D6]'
                      : unlocked
                        ? 'bg-[#274775]/75 text-[#FFF3D6] border-[#FFF3D6]/20 hover:border-[#FFB627]/60 cursor-pointer'
                        : 'bg-[#0f1e33]/60 text-[#FFF3D6]/40 border-[#FFF3D6]/10 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && <Lock className="w-3 h-3" />}
                  <span>{city.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Street Quick Card */}
        <section className="parchment-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 font-display font-extrabold text-sm text-[#1D3557]">
                <Calendar className="w-4 h-4 text-[#E4572E]" />
                Daily Street
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#1D3557] text-[#FFB627]">
                {daily.dateKey}
              </span>
              {daily.streak > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E4572E]/15 text-[#E4572E]">
                  <Flame className="w-3 h-3" />
                  {daily.streak}d streak
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-[#272C47]/85 mt-1 truncate">
              {daily.missionDone ? (
                <span className="inline-flex items-center gap-1 text-[#0E7C7B] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Daily mission complete (+{daily.mission.bonus} coins)
                </span>
              ) : (
                <>
                  Mission: {daily.mission.text}{' '}
                  <span className="text-[#E4572E] font-bold">(+{daily.mission.bonus})</span>
                </>
              )}
            </p>
          </div>
          <ArcadeButton
            variant={daily.playedToday ? 'cream' : 'teal'}
            size="sm"
            onClick={onOpenDaily}
            className="shrink-0"
          >
            {daily.playedToday ? 'Details' : 'Daily'}
          </ArcadeButton>
        </section>

        {/* Difficulty Selector + Primary PLAY */}
        <section className="arcade-card rounded-2xl p-3.5 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Difficulty">
            {DIFF_ORDER.map((diffKey) => {
              const prof = CONFIG.DIFFICULTIES[diffKey];
              const selected = save.difficulty === diffKey;
              return (
                <button
                  key={diffKey}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    playClick();
                    setDifficulty(diffKey);
                  }}
                  className={`py-2 px-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition-all cursor-pointer ${
                    selected
                      ? diffKey === 'dhamaka'
                        ? 'bg-[#E4572E] border-[#FFB627] text-[#FFF3D6] shadow-md'
                        : 'bg-[#FFB627] border-[#FFF3D6] text-[#1D3557] shadow-md'
                      : 'bg-[#152845]/80 border-[#FFF3D6]/15 text-[#FFF3D6]/75 hover:text-[#FFF3D6]'
                  }`}
                >
                  {diffKey === 'dhamaka' ? 'DHAMAKA' : prof.label}
                </button>
              );
            })}
          </div>

          <ArcadeButton
            variant="gold"
            size="lg"
            className="w-full py-4 text-xl font-display tracking-wide"
            onClick={() => startNewRun({ tutorial: !save.tutorialDone })}
          >
            <Play className="w-6 h-6 fill-current" />
            <span>PLAY BARAAT</span>
          </ArcadeButton>
          {!save.tutorialDone && (
            <p className="text-center text-[11px] font-semibold text-[#FFE9A8]/80 -mt-1">
              First run includes a quick interactive street coach!
            </p>
          )}
        </section>

        {/* Navigation Buttons */}
        <nav className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Main navigation">
          <ArcadeButton variant="crimson" size="md" onClick={onOpenShop}>
            <ShoppingBag className="w-4 h-4" />
            <span>Bazaar</span>
          </ArcadeButton>
          <ArcadeButton variant="teal" size="md" onClick={onOpenDaily}>
            <Calendar className="w-4 h-4" />
            <span>Daily</span>
          </ArcadeButton>
          <ArcadeButton variant="indigo" size="md" onClick={onOpenTrophies}>
            <Trophy className="w-4 h-4 text-[#FFB627]" />
            <span>Trophies</span>
          </ArcadeButton>
          <ArcadeButton variant="indigo" size="md" onClick={onOpenHowTo}>
            <HelpCircle className="w-4 h-4 text-[#4CC9F0]" />
            <span>How to Play</span>
          </ArcadeButton>
        </nav>

        {/* Active 3 Missions Summary */}
        {missions.length > 0 && (
          <section className="arcade-card rounded-2xl p-3.5">
            <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] mb-2">
              Active Missions
            </h2>
            <div className="flex flex-col gap-2">
              {missions.map((m) => {
                const prog = Math.min(m.target, save.missions[m.id] || 0);
                const pct = Math.min(100, Math.round((prog / m.target) * 100));
                return (
                  <div key={m.id} className="bg-[#152845]/75 rounded-xl px-3 py-2 border border-[#FFF3D6]/10">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-[#FFF3D6]">{m.text}</span>
                      <span className="text-[#FFB627] tabular-nums shrink-0">
                        {formatNum(prog)}/{formatNum(m.target)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#0f1e33] overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-[#FFB627] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Festival Selector & Quick Toggles */}
        <section className="arcade-card rounded-2xl p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-extrabold text-[#FFE9A8] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FFB627]" />
              Festival Vibe
            </span>
            <div className="flex flex-wrap gap-1">
              {FESTIVAL_OPTIONS.map((opt) => {
                const active = save.festival === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playClick();
                      setFestival(opt.id);
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EF476F] border-[#FFF3D6] text-[#FFF3D6]'
                        : 'bg-[#152845]/80 border-[#FFF3D6]/15 text-[#FFF3D6]/70 hover:text-[#FFF3D6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <ToggleChip
              label={save.muted ? 'Muted' : 'Sound'}
              active={!save.muted}
              onToggle={toggleMuted}
              icon={save.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            />
            <ToggleChip
              label="Haptics"
              active={save.haptics}
              onToggle={toggleHaptics}
              icon={<Vibrate className="w-3.5 h-3.5" />}
            />
            <ToggleChip
              label="Less Motion"
              active={save.reducedMotion}
              onToggle={toggleReducedMotion}
              icon={<ZapOff className="w-3.5 h-3.5" />}
            />
            <ToggleChip
              label="Big Text"
              active={save.largeHud}
              onToggle={toggleLargeHud}
              icon={<Eye className="w-3.5 h-3.5" />}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
