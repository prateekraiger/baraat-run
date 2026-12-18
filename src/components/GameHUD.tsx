import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Drum,
  Flame,
  Heart,
  Magnet,
  Music,
  Pause,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { audio } from '../audio/index';
import { CONFIG } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, playClick, triggerHaptic } from './ui';

function comboTierClasses(level: number, active: boolean): string {
  if (!active) {
    return 'bg-[#1D3557]/82 border-[#FFF3D6]/18 text-[#FFE9A8]/75 shadow-md';
  }
  switch (level) {
    case 3: // DHAMAKA
      return 'bg-gradient-to-r from-[#E4572E] via-[#EF476F] to-[#FFB627] border-[#FFF3D6] text-[#FFF3D6] shadow-[0_0_22px_rgba(255,182,39,0.75)]';
    case 2: // Full Baraat
      return 'bg-gradient-to-r from-[#EF476F]/95 to-[#E4572E]/95 border-[#FFB627] text-[#FFF3D6] shadow-[0_0_18px_rgba(239,71,111,0.55)]';
    case 1: // Baraat
      return 'bg-[#1D3557]/92 border-[#FFB627] text-[#FFF3D6] shadow-[0_0_14px_rgba(255,182,39,0.45)]';
    default: // Warm-up with active combo
      return 'bg-[#1D3557]/90 border-[#FFB627]/55 text-[#FFE9A8] shadow-[0_0_10px_rgba(255,182,39,0.22)]';
  }
}

export const GameHUD: React.FC = () => {
  const hud = useGameStore((s) => s.hud);
  const screen = useGameStore((s) => s.screen);
  const largeHud = useGameStore((s) => s.save.largeHud);
  const reducedMotion = useGameStore((s) => s.save.reducedMotion);
  const pauseRun = useGameStore((s) => s.pauseRun);

  const blastBtnRef = useRef<HTMLButtonElement | null>(null);
  const [onBeatNow, setOnBeatNow] = useState(false);

  // Beat-sync pulse on the DHOL! button using audio.beatPhase() / audio.beatPulse()
  useEffect(() => {
    if (screen !== 'playing') return;
    let raf = 0;
    let lastOnBeat = false;

    const tick = () => {
      const phase = audio.beatPhase();
      const pulse = audio.beatPulse();
      const inWindow =
        phase <= CONFIG.ONBEAT_WINDOW || phase >= 1 - CONFIG.ONBEAT_WINDOW;

      if (inWindow !== lastOnBeat) {
        lastOnBeat = inWindow;
        setOnBeatNow(inWindow);
      }

      if (blastBtnRef.current) {
        if (reducedMotion || hud.blastCd > 0) {
          blastBtnRef.current.style.transform = '';
        } else {
          const scale = 1 + pulse * 0.08;
          blastBtnRef.current.style.transform = `scale(${scale.toFixed(3)})`;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [screen, reducedMotion, hud.blastCd]);

  const moodPct = Math.max(0, Math.min(100, Math.round(hud.mood)));
  const moodLow = moodPct <= 25;
  const cdMax = Math.max(0.1, hud.blastCdMax || CONFIG.BLAST_CD);
  const cdReady = hud.blastCd <= 0.02;
  const cdProgress = cdReady ? 1 : Math.max(0, Math.min(1, 1 - hud.blastCd / cdMax));

  const ringRadius = 37;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - cdProgress);

  const triggerBlast = () => {
    audio.ensure();
    triggerHaptic(18);
    window.dispatchEvent(new CustomEvent('baraat:blast'));
  };

  const triggerRevive = () => {
    playClick();
    triggerHaptic(22);
    window.dispatchEvent(new CustomEvent('baraat:revive'));
  };

  const comboActive = hud.tier.level > 0 || hud.combo > 0;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 ${
        largeHud ? 'text-base' : 'text-xs'
      }`}
    >
      {/* Top HUD */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          {/* Left stats cluster */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-[82%]">
            {/* Banked + Line +N badge */}
            <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#152845]/90 border border-[#FFB627]/55 shadow-lg backdrop-blur-[2px]">
              <Users className="w-3.5 h-3.5 text-[#FFB627] shrink-0" />
              <span className="font-extrabold text-[#FFF3D6] tabular-nums leading-none">
                {formatNum(hud.banked)}
              </span>
              <span className="text-[10px] font-bold text-[#FFE9A8]/75 uppercase tracking-wide leading-none">
                Banked
              </span>
              {hud.lineCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#0E7C7B] border border-[#5eead4]/40 text-[#FFF3D6] text-[10px] font-extrabold tabular-nums leading-none">
                  +{hud.lineCount}
                </span>
              )}
            </div>

            {/* Coins */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#152845]/90 border border-[#FFB627]/40 shadow-lg backdrop-blur-[2px]">
              <Coins className="w-3.5 h-3.5 text-[#FFB627] shrink-0" />
              <span className="font-extrabold text-[#FFF3D6] tabular-nums leading-none">
                {formatNum(hud.coins)}
              </span>
            </div>

            {/* Distance */}
            <div className="flex items-center px-2.5 py-1.5 rounded-2xl bg-[#152845]/90 border border-[#FFF3D6]/20 shadow-lg backdrop-blur-[2px]">
              <span className="font-extrabold text-[#FFF3D6] tabular-nums leading-none">
                {formatNum(hud.distance)}m
              </span>
            </div>

            {/* Street / Daily badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#152845]/90 border border-[#FFF3D6]/20 shadow-lg backdrop-blur-[2px]">
              <span className="font-bold text-[#FFE9A8] leading-none">
                St. {hud.street}
              </span>
              {hud.daily && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold leading-none">
                  DAILY
                </span>
              )}
            </div>
          </div>

          {/* Pause button */}
          <button
            type="button"
            onClick={() => {
              playClick();
              pauseRun();
            }}
            aria-label="Pause game"
            className="pointer-events-auto w-10 h-10 rounded-2xl bg-[#152845]/92 hover:bg-[#274775] border-2 border-[#FFB627]/60 text-[#FFF3D6] flex items-center justify-center shadow-lg cursor-pointer shrink-0 transition-colors"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>

        {/* Sleek Mood meter + Glowing Combo Tier pill */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#152845]/90 border backdrop-blur-[2px] min-w-[165px] sm:min-w-[210px] shadow-lg transition-colors ${
              moodLow
                ? 'border-[#E4572E] bg-[#3a161b]/90 animate-mood-pulse'
                : 'border-[#FFF3D6]/20'
            }`}
          >
            <span
              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                moodLow ? 'text-[#FF9D80]' : 'text-[#FFE9A8]'
              }`}
            >
              Mood
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-[#0f1e33] overflow-hidden border border-[#FFF3D6]/15">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  moodLow
                    ? 'bg-gradient-to-r from-[#E4572E] to-[#EF476F]'
                    : moodPct > 60
                      ? 'bg-gradient-to-r from-[#0E7C7B] to-[#5eead4]'
                      : 'bg-gradient-to-r from-[#E4572E] to-[#FFB627]'
                }`}
                style={{ width: `${moodPct}%` }}
              />
            </div>
            <span
              className={`text-[11px] font-extrabold tabular-nums leading-none ${
                moodLow ? 'text-[#FF9D80]' : 'text-[#FFF3D6]'
              }`}
            >
              {moodPct}%
            </span>
          </div>

          {/* Combo Tier Pill */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border font-extrabold transition-all duration-200 ${comboTierClasses(
              hud.tier.level,
              comboActive,
            )}`}
          >
            {comboActive && (
              <Flame
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.tier.level >= 3 ? 'text-[#FFF3D6]' : 'text-[#FFB627]'
                }`}
              />
            )}
            <span className="leading-none">{hud.tier.name}</span>
            {comboActive && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums leading-none ${
                  hud.tier.level >= 3
                    ? 'bg-[#1D3557]/85 text-[#FFB627]'
                    : 'bg-[#FFB627] text-[#1D3557]'
                }`}
              >
                {hud.tier.mult}x
              </span>
            )}
            {hud.combo > 1 && (
              <span className="text-[11px] tabular-nums opacity-95 leading-none">
                ×{hud.combo}
              </span>
            )}
          </div>
        </div>

        {/* Active Powerup Badges */}
        {(hud.shieldT > 0 || hud.magnetT > 0 || hud.djT > 0 || hud.bankCoinMult > 1) && (
          <div className="flex flex-wrap gap-1.5">
            {hud.shieldT > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#4361EE]/92 border border-[#4CC9F0] text-[#FFF3D6] text-[11px] font-extrabold shadow-md">
                <Shield className="w-3.5 h-3.5" />
                {hud.shieldT.toFixed(1)}s
              </span>
            )}
            {hud.magnetT > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#EF476F]/92 border border-[#FFB627] text-[#FFF3D6] text-[11px] font-extrabold shadow-md">
                <Magnet className="w-3.5 h-3.5" />
                {hud.magnetT.toFixed(1)}s
              </span>
            )}
            {hud.djT > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#7B2CBF]/92 border border-[#4CC9F0] text-[#FFF3D6] text-[11px] font-extrabold shadow-md">
                <Music className="w-3.5 h-3.5" />
                DJ {hud.djT.toFixed(1)}s
              </span>
            )}
            {hud.bankCoinMult > 1 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFB627]/95 border border-[#FFF3D6] text-[#1D3557] text-[11px] font-extrabold shadow-md">
                <Sparkles className="w-3.5 h-3.5" />
                {hud.bankCoinMult}x Shagun
              </span>
            )}
          </div>
        )}
      </div>

      {/* Center Coach / Revive Prompt */}
      <div className="flex flex-col items-center gap-3 my-auto">
        {hud.mode === 'revive' && hud.revivesLeft > 0 && (
          <div className="pointer-events-auto arcade-card rounded-3xl p-5 text-center max-w-xs w-full animate-modal-pop">
            <p className="font-display text-2xl font-extrabold text-[#FFB627]">
              Baraat Stalled!
            </p>
            <p className="text-xs text-[#FFE9A8] mt-1 mb-3">
              {hud.overReason || 'Keep the dhol rolling!'} ({Math.ceil(hud.reviveT)}s)
            </p>
            <ArcadeButton
              variant="gold"
              size="lg"
              className="w-full"
              onClick={triggerRevive}
            >
              <Heart className="w-5 h-5 fill-current text-[#E4572E]" />
              <span>REVIVE ({hud.revivesLeft} left)</span>
            </ArcadeButton>
            <button
              type="button"
              onClick={() => {
                playClick();
                window.dispatchEvent(new CustomEvent('baraat:decline-revive'));
              }}
              className="mt-2.5 text-xs font-bold text-[#FFE9A8]/75 hover:text-[#FFF3D6] underline cursor-pointer"
            >
              Skip &amp; See Results
            </button>
          </div>
        )}

        {(hud.coach || hud.isGrace) && hud.mode === 'playing' && (
          <div className="px-4 py-2 rounded-2xl bg-[#152845]/92 border-2 border-[#FFB627] text-[#FFF3D6] font-bold text-center shadow-xl max-w-sm">
            {hud.coach || 'Steer to gather dancers — avoid hazards!'}
          </div>
        )}
      </div>

      {/* Bottom-right tactile DHOL! blast button */}
      <div className="flex items-end justify-end">
        <div className="relative">
          {/* Outer "ON BEAT!" indicator ring */}
          {cdReady && onBeatNow && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#5eead4] shadow-[0_0_20px_rgba(94,234,212,0.85)]"
            />
          )}

          <button
            ref={blastBtnRef}
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerBlast();
            }}
            disabled={!cdReady}
            aria-label={cdReady ? 'Fire Dhol Blast' : 'Dhol Blast recharging'}
            className={`pointer-events-auto relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center shadow-2xl transition-colors cursor-pointer select-none ${
              cdReady
                ? onBeatNow
                  ? 'bg-gradient-to-b from-[#FFE07D] via-[#FFB627] to-[#E4572E] border-2 border-[#FFF3D6] text-[#1D3557] shadow-[0_0_22px_rgba(255,182,39,0.75)]'
                  : 'bg-gradient-to-b from-[#FFB627] to-[#E4572E] border-2 border-[#FFE9A8] text-[#1D3557]'
                : 'bg-[#152845]/92 border-2 border-[#FFF3D6]/20 text-[#FFF3D6]/60 cursor-not-allowed'
            }`}
          >
            {/* SVG Radial Cooldown Ring */}
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              viewBox="0 0 84 84"
            >
              <circle
                cx="42"
                cy="42"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,243,214,0.16)"
                strokeWidth="4.5"
              />
              <circle
                cx="42"
                cy="42"
                r={ringRadius}
                fill="none"
                stroke={cdReady && onBeatNow ? '#5eead4' : cdReady ? '#FFF3D6' : '#FFB627'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <Drum className="w-6 h-6 sm:w-7 sm:h-7 relative z-10" />
            <span className="font-display font-extrabold text-xs sm:text-sm leading-none mt-0.5 relative z-10">
              {cdReady ? 'DHOL!' : `${hud.blastCd.toFixed(1)}s`}
            </span>
            {cdReady && onBeatNow && (
              <span className="absolute -top-3 px-2 py-0.5 rounded-full bg-[#0E7C7B] border border-[#5eead4] text-[#FFF3D6] text-[9px] font-extrabold tracking-wider shadow-md whitespace-nowrap">
                ON BEAT!
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
