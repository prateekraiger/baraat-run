import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Coins,
  Eye,
  Flame,
  Lock,
  MapPin,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  ZapOff,
} from 'lucide-react';
import {
  activeMissions,
  CITIES,
  cityUnlocked,
  CONFIG,
} from '../engine';
import type { DifficultyName, FestivalSetting } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, playClick, ToggleChip, triggerHaptic } from './ui';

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

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);

  const settingsRef = useRef<HTMLDivElement | null>(null);
  const cityRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen && !cityPickerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
      }
      if (cityPickerOpen && cityRef.current && !cityRef.current.contains(target)) {
        setCityPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setCityPickerOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [settingsOpen, cityPickerOpen]);

  const totalBanked = Math.max(save.stats.totalBanked, save.best.banked);
  const activeCity = CITIES.find((c) => c.id === save.city) ?? CITIES[0];
  const nextLockedCity = CITIES.find((c) => !cityUnlocked(save, c.id)) ?? null;
  const nextCityPct = nextLockedCity
    ? Math.min(100, Math.round((totalBanked / nextLockedCity.unlockBanked) * 100))
    : 100;

  const missions = activeMissions(save);
  const completedMissionsCount = missions.filter(
    (m) => (save.missions[m.id] || 0) >= m.target,
  ).length;

  return (
    <div className="baraat-scroll pointer-events-none relative z-10 h-full w-full overflow-y-auto px-3 py-2.5 sm:px-6 sm:py-4 flex flex-col items-center">
      <div className="w-full max-w-md sm:max-w-lg min-h-full flex flex-col justify-between gap-2">
        {/* Top Zone: Status Bar + Festive Title */}
        <div className="flex flex-col gap-2 shrink-0">
          {/* Top Bar: Coins, Best Run, Sound + Settings */}
          <div className="pointer-events-auto flex items-center justify-between gap-2 relative">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  triggerHaptic(10);
                  onOpenShop();
                }}
                aria-label="Open Bazaar"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#152845]/92 border-2 border-[#FFB627]/70 text-[#FFF3D6] shadow-lg hover:border-[#FFB627] transition-colors cursor-pointer shrink-0"
              >
                <Coins className="w-4 h-4 text-[#FFB627]" />
                <span className="font-extrabold text-xs sm:text-sm tabular-nums">
                  {formatNum(save.coins)}
                </span>
              </button>

              {save.best.banked > 0 && (
                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#152845]/85 border border-[#FFF3D6]/20 text-[11px] sm:text-xs font-bold text-[#FFE9A8] shadow-md truncate">
                  <Trophy className="w-3.5 h-3.5 text-[#FFB627] shrink-0" />
                  <span className="text-[#FFB627] tabular-nums">{formatNum(save.best.banked)}</span>
                  <span className="text-[#FFF3D6]/60">·</span>
                  <span className="tabular-nums">{formatNum(save.best.distance)}m</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0" ref={settingsRef}>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  triggerHaptic(8);
                  toggleMuted();
                }}
                aria-label={save.muted ? 'Unmute sound' : 'Mute sound'}
                aria-pressed={!save.muted}
                className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-md transition-colors cursor-pointer ${
                  save.muted
                    ? 'bg-[#152845]/88 border-[#FFF3D6]/20 text-[#FFF3D6]/60 hover:text-[#FFF3D6]'
                    : 'bg-[#152845]/92 border-[#FFB627]/55 text-[#FFB627] hover:border-[#FFB627]'
                }`}
              >
                {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  playClick();
                  triggerHaptic(8);
                  setSettingsOpen((v) => !v);
                }}
                aria-label="Open settings"
                aria-expanded={settingsOpen}
                className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-md transition-colors cursor-pointer ${
                  settingsOpen
                    ? 'bg-[#FFB627] border-[#FFF3D6] text-[#1D3557]'
                    : 'bg-[#152845]/92 border-[#FFF3D6]/25 text-[#FFF3D6] hover:border-[#FFB627]/70'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>

              {/* Settings Popover */}
              {settingsOpen && (
                <div
                  role="dialog"
                  aria-label="Quick settings"
                  className="arcade-card animate-modal-pop absolute right-0 top-11 z-30 w-72 sm:w-80 rounded-2xl overflow-hidden shadow-2xl"
                >
                  <div className="toran-border h-1.5 w-full" />
                  <div className="p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-sm text-[#FFF3D6]">
                        Street Settings
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setSettingsOpen(false);
                        }}
                        aria-label="Close settings"
                        className="w-7 h-7 rounded-lg bg-[#274775]/80 hover:bg-[#E4572E] text-[#FFF3D6] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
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

                    <div className="pt-2 border-t border-[#FFF3D6]/10 flex flex-col gap-1.5">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFE9A8] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#FFB627]" />
                        Festival Season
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
                                triggerHaptic(8);
                                setFestival(opt.id);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#EF476F] border-[#FFF3D6] text-[#FFF3D6]'
                                  : 'bg-[#152845]/80 border-[#FFF3D6]/15 text-[#FFF3D6]/75 hover:text-[#FFF3D6]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Upper-Center Festive Title */}
          <header className="pointer-events-auto mx-auto w-full max-w-sm rounded-3xl bg-[#1D3557]/82 backdrop-blur-[2px] border-2 border-[#FFB627]/50 shadow-xl overflow-hidden text-center">
            <div className="toran-border h-2 w-full" />
            <div className="px-4 py-2.5 sm:py-3">
              {festival && (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 mb-1 rounded-full bg-[#EF476F]/25 border border-[#EF476F]/70 text-[#FFE9A8] text-[10px] sm:text-[11px] font-extrabold">
                  <Sparkles className="w-3 h-3 text-[#FFB627]" />
                  <span>{festival.name}</span>
                </div>
              )}
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FFF3D6] leading-none drop-shadow-[0_3px_0_#101d33]">
                BARAAT <span className="text-[#FFB627]">RUN</span>
              </h1>
              <p className="font-display text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-[#FF9D80] mt-0.5">
                Dhol Dhamaka
              </p>
            </div>
          </header>
        </div>

        {/* Open Stage Window: lets the live PixiJS hero & street shine through */}
        <div className="flex-1 min-h-[120px] flex flex-col justify-end items-center pb-1">
          <div className="pointer-events-auto relative" ref={cityRef}>
            {/* City Switcher Popover */}
            {cityPickerOpen && (
              <div
                role="dialog"
                aria-label="Select city"
                className="arcade-card animate-modal-pop absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-72 sm:w-80 rounded-2xl p-3 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627]">
                    Procession City
                  </span>
                  {nextLockedCity ? (
                    <span className="text-[11px] font-bold text-[#FFE9A8]/85 tabular-nums">
                      Next: {nextLockedCity.name} ({formatNum(totalBanked)}/{formatNum(nextLockedCity.unlockBanked)})
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-[#5eead4]">All 5 Unlocked</span>
                  )}
                </div>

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
                            triggerHaptic(10);
                            setCity(city.id);
                            setCityPickerOpen(false);
                          }
                        }}
                        title={
                          unlocked
                            ? `Play in ${city.name}`
                            : `Bank ${city.unlockBanked} total dancers to unlock ${city.name}`
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#FFB627] text-[#1D3557] border-[#FFF3D6]'
                            : unlocked
                              ? 'bg-[#274775]/80 text-[#FFF3D6] border-[#FFF3D6]/20 hover:border-[#FFB627]/60 cursor-pointer'
                              : 'bg-[#0f1e33]/65 text-[#FFF3D6]/40 border-[#FFF3D6]/10 cursor-not-allowed'
                        }`}
                      >
                        {!unlocked && <Lock className="w-3 h-3" />}
                        <span>{city.name}</span>
                        {!unlocked && (
                          <span className="text-[10px] opacity-75 tabular-nums">
                            ({formatNum(city.unlockBanked)})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Floating City Pill */}
            <button
              type="button"
              onClick={() => {
                playClick();
                triggerHaptic(8);
                setCityPickerOpen((v) => !v);
              }}
              aria-expanded={cityPickerOpen}
              aria-label={`Current city ${activeCity.name}. Switch city`}
              className="group flex flex-col gap-1 px-3.5 py-1.5 rounded-2xl bg-[#152845]/88 hover:bg-[#1D3557]/95 border border-[#FFB627]/50 text-[#FFF3D6] shadow-lg backdrop-blur-[2px] transition-colors cursor-pointer min-w-[200px]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FFB627]" />
                  <span className="font-extrabold text-xs sm:text-sm">{activeCity.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#0E7C7B]/45 border border-[#5eead4]/35 text-[#FFF3D6] font-semibold">
                    {activeCity.emphasis}
                  </span>
                </div>
                <ChevronUp
                  className={`w-3.5 h-3.5 text-[#FFE9A8]/80 transition-transform ${
                    cityPickerOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
              {nextLockedCity && (
                <div className="flex items-center gap-2 w-full">
                  <div className="flex-1 h-1.5 rounded-full bg-[#0f1e33] overflow-hidden border border-[#FFF3D6]/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#FFB627] to-[#E4572E] transition-all duration-300"
                      style={{ width: `${nextCityPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#FFE9A8]/80 tabular-nums shrink-0">
                    {nextCityPct}% → {nextLockedCity.name}
                  </span>
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Control Deck */}
        <div className="pointer-events-auto flex flex-col gap-2 shrink-0">
          {/* Expandable Active Missions Drawer */}
          {missionsOpen && missions.length > 0 && (
            <section
              aria-label="Active Missions"
              className="arcade-card animate-modal-pop rounded-2xl p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-extrabold text-xs uppercase tracking-wider text-[#FFB627] flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Active Missions
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setMissionsOpen(false);
                  }}
                  aria-label="Collapse missions"
                  className="text-[#FFE9A8]/75 hover:text-[#FFF3D6] cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {missions.map((m) => {
                  const prog = Math.min(m.target, save.missions[m.id] || 0);
                  const pct = Math.min(100, Math.round((prog / m.target) * 100));
                  return (
                    <div
                      key={m.id}
                      className="bg-[#152845]/80 rounded-xl px-2.5 py-1.5 border border-[#FFF3D6]/10"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-[#FFF3D6] truncate">{m.text}</span>
                        <span className="text-[#FFB627] tabular-nums shrink-0">
                          {formatNum(prog)}/{formatNum(m.target)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#0f1e33] overflow-hidden mt-1">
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

          {/* Difficulty Segmented Control + Missions Summary Pill */}
          <div className="arcade-card rounded-2xl p-2.5 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div
                className="flex-1 grid grid-cols-3 gap-1 bg-[#0f1e33]/80 p-1 rounded-xl border border-[#FFF3D6]/10"
                role="group"
                aria-label="Difficulty"
              >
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
                        triggerHaptic(8);
                        setDifficulty(diffKey);
                      }}
                      className={`py-1.5 px-1.5 rounded-lg font-extrabold text-[11px] sm:text-xs transition-all cursor-pointer ${
                        selected
                          ? diffKey === 'dhamaka'
                            ? 'bg-[#E4572E] text-[#FFF3D6] shadow-md'
                            : 'bg-[#FFB627] text-[#1D3557] shadow-md'
                          : 'text-[#FFF3D6]/70 hover:text-[#FFF3D6]'
                      }`}
                    >
                      {diffKey === 'dhamaka' ? 'DHAMAKA' : prof.label}
                    </button>
                  );
                })}
              </div>

              {missions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    triggerHaptic(8);
                    setMissionsOpen((v) => !v);
                  }}
                  aria-expanded={missionsOpen}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-extrabold transition-colors cursor-pointer ${
                    missionsOpen
                      ? 'bg-[#FFB627]/20 border-[#FFB627] text-[#FFB627]'
                      : 'bg-[#152845]/90 border-[#FFF3D6]/20 text-[#FFE9A8] hover:border-[#FFB627]/60'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-[#FFB627]" />
                  <span>
                    {completedMissionsCount}/{missions.length}
                  </span>
                  {missionsOpen ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronUp className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>

            {/* Big Juicy PLAY + Quick DAILY Streak */}
            <div className="flex items-stretch gap-2">
              <ArcadeButton
                variant="gold"
                size="lg"
                className="flex-1 py-3.5 text-lg sm:text-xl font-display tracking-wide"
                onClick={() => startNewRun({ tutorial: !save.tutorialDone })}
              >
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                <span>PLAY</span>
              </ArcadeButton>

              <ArcadeButton
                variant={daily.playedToday ? 'cream' : 'teal'}
                size="lg"
                onClick={onOpenDaily}
                aria-label="Open Daily Street"
                className="px-3.5 sm:px-4 py-3.5 flex flex-col items-center justify-center leading-none gap-0.5 shrink-0"
              >
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span className="font-display font-extrabold text-xs sm:text-sm">DAILY</span>
                </div>
                {daily.streak > 0 ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold opacity-90">
                    <Flame className="w-3 h-3 text-[#E4572E]" />
                    {daily.streak}d
                  </span>
                ) : (
                  <span className="text-[10px] font-bold opacity-85">
                    {daily.playedToday ? 'Played' : 'Fresh'}
                  </span>
                )}
              </ArcadeButton>
            </div>

            {!save.tutorialDone && (
              <p className="text-center text-[10px] font-semibold text-[#FFE9A8]/85">
                First run includes a quick interactive street coach!
              </p>
            )}
          </div>

          {/* Clean 4-item Bottom Dock */}
          <nav
            className="grid grid-cols-4 gap-1.5 pb-0.5"
            aria-label="Main navigation"
          >
            <ArcadeButton
              variant="crimson"
              size="sm"
              className="py-2.5 flex-col gap-1 rounded-2xl"
              onClick={onOpenShop}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="text-[11px] leading-none">Bazaar</span>
            </ArcadeButton>
            <ArcadeButton
              variant="teal"
              size="sm"
              className="py-2.5 flex-col gap-1 rounded-2xl"
              onClick={onOpenDaily}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-[11px] leading-none">Daily</span>
            </ArcadeButton>
            <ArcadeButton
              variant="indigo"
              size="sm"
              className="py-2.5 flex-col gap-1 rounded-2xl"
              onClick={onOpenTrophies}
            >
              <Trophy className="w-4 h-4 text-[#FFB627]" />
              <span className="text-[11px] leading-none">Trophies</span>
            </ArcadeButton>
            <ArcadeButton
              variant="indigo"
              size="sm"
              className="py-2.5 flex-col gap-1 rounded-2xl"
              onClick={onOpenHowTo}
            >
              <BookOpen className="w-4 h-4 text-[#4CC9F0]" />
              <span className="text-[11px] leading-none">Guide</span>
            </ArcadeButton>
          </nav>
        </div>
      </div>
    </div>
  );
};
