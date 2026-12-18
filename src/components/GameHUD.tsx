import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Drum,
  Flame,
  Magnet,
  Music,
  Pause,
  Shield,
  Sparkles,
  Users,
  Heart,
} from 'lucide-react';
import { audio } from '../audio/index';
import { CONFIG } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, playClick, triggerHaptic } from './ui';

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

  const ringRadius = 36;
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
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-[78%]">
            <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1D3557]/88 border border-[#FFB627]/50 shadow-md">
              <Users className="w-3.5 h-3.5 text-[#FFB627]" />
              <span className="font-extrabold text-[#FFF3D6] tabular-nums">
                {formatNum(hud.banked)}
              </span>
              <span className="text-[10px] font-bold text-[#FFE9A8]/75 uppercase">
                Banked
              </span>
              {hud.lineCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-md bg-[#0E7C7B] text-[#FFF3D6] text-[10px] font-extrabold tabular-nums">
                  +{hud.lineCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1D3557]/88 border border-[#FFB627]/40 shadow-md">
              <Coins className="w-3.5 h-3.5 text-[#FFB627]" />
              <span className="font-extrabold text-[#FFF3D6] tabular-nums">
                {formatNum(hud.coins)}
              </span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1D3557]/88 border border-[#FFF3D6]/20 shadow-md">
              <span className="font-extrabold text-[#FFF3D6] tabular-nums">
                {formatNum(hud.distance)}m
              </span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1D3557]/88 border border-[#FFF3D6]/20 shadow-md">
              <span className="font-bold text-[#FFE9A8]">St. {hud.street}</span>
              {hud.daily && (
                <span className="ml-1 px-1.5 py-0.2 rounded bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold">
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
            className="pointer-events-auto w-10 h-10 rounded-xl bg-[#1D3557]/90 hover:bg-[#274775] border-2 border-[#FFB627]/60 text-[#FFF3D6] flex items-center justify-center shadow-lg cursor-pointer shrink-0"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>

        {/* Mood meter + Combo Tier pill */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#1D3557]/88 border ${
              moodLow
                ? 'border-[#E4572E] animate-mood-pulse'
                : 'border-[#FFF3D6]/20'
            } min-w-[160px] sm:min-w-[200px] shadow-md`}
          >
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#FFE9A8]">
              Mood
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-[#0f1e33] overflow-hidden border border-[#FFF3D6]/15">
              <div
                className={`h-full transition-all duration-150 ${
                  moodLow
                    ? 'bg-[#E4572E]'
                    : moodPct > 60
                      ? 'bg-gradient-to-r from-[#0E7C7B] to-[#5eead4]'
                      : 'bg-[#FFB627]'
                }`}
                style={{ width: `${moodPct}%` }}
              />
            </div>
            <span className="text-[11px] font-extrabold tabular-nums text-[#FFF3D6]">
              {moodPct}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {hud.tier.level > 0 || hud.combo > 0 ? (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#E4572E]/90 border border-[#FFB627] text-[#FFF3D6] shadow-md font-extrabold">
                <Flame className="w-3.5 h-3.5 text-[#FFB627]" />
                <span>{hud.tier.name}</span>
                <span className="text-[#FFB627]">{hud.tier.mult}x</span>
                {hud.combo > 1 && (
                  <span className="text-[11px] opacity-90">({hud.combo})</span>
                )}
              </div>
            ) : (
              <div className="px-2.5 py-1 rounded-xl bg-[#1D3557]/80 border border-[#FFF3D6]/15 text-[#FFE9A8]/80 font-bold">
                {hud.tier.name}
              </div>
            )}
          </div>
        </div>

        {/* Active Powerup Badges */}
        {(hud.shieldT > 0 || hud.magnetT > 0 || hud.djT > 0 || hud.bankCoinMult > 1) && (
          <div className="flex flex-wrap gap-1.5">
            {hud.shieldT > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#4361EE]/90 border border-[#4CC9F0] text-[#FFF3D6] text-[11px] font-extrabold shadow">
                <Shield className="w-3.5 h-3.5" />
                {hud.shieldT.toFixed(1)}s
              </span>
            )}
            {hud.magnetT > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EF476F]/90 border border-[#FFB627] text-[#FFF3D6] text-[11px] font-extrabold shadow">
                <Magnet className="w-3.5 h-3.5" />
                {hud.magnetT.toFixed(1)}s
              </span>
            )}
            {hud.djT > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#7B2CBF]/90 border border-[#4CC9F0] text-[#FFF3D6] text-[11px] font-extrabold shadow">
                <Music className="w-3.5 h-3.5" />
                DJ {hud.djT.toFixed(1)}s
              </span>
            )}
            {hud.bankCoinMult > 1 && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFB627]/95 border border-[#FFF3D6] text-[#1D3557] text-[11px] font-extrabold shadow">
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
          <div className="px-4 py-2 rounded-2xl bg-[#1D3557]/92 border-2 border-[#FFB627] text-[#FFF3D6] font-bold text-center shadow-xl max-w-sm">
            {hud.coach || 'Steer to gather dancers — avoid hazards!'}
          </div>
        )}
      </div>

      {/* Bottom-right tactile DHOL! blast button */}
      <div className="flex items-end justify-end">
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
                ? 'bg-gradient-to-b from-[#FFCA4B] to-[#E4572E] border-2 border-[#FFF3D6] text-[#1D3557]'
                : 'bg-gradient-to-b from-[#FFB627] to-[#E4572E] border-2 border-[#FFE9A8] text-[#1D3557]'
              : 'bg-[#1D3557]/90 border-2 border-[#FFF3D6]/20 text-[#FFF3D6]/60 cursor-not-allowed'
          }`}
        >
          {/* SVG Cooldown Ring */}
          <svg
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            viewBox="0 0 84 84"
          >
            <circle
              cx="42"
              cy="42"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,243,214,0.18)"
              strokeWidth="4"
            />
            <circle
              cx="42"
              cy="42"
              r={ringRadius}
              fill="none"
              stroke={cdReady && onBeatNow ? '#FFF3D6' : '#FFB627'}
              strokeWidth="4"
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
            <span className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-[#0E7C7B] border border-[#FFF3D6] text-[#FFF3D6] text-[9px] font-extrabold tracking-wide shadow">
              BEAT!
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
