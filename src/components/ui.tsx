import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { audio } from '../audio/index';
import { useGameStore } from '../store/gameStore';

export function playClick(): void {
  audio.ensure();
  audio.play('click');
}

export function triggerHaptic(ms = 12): void {
  const haptics = useGameStore.getState().save.haptics;
  if (!haptics) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore in unsupported browsers
  }
}

export function formatNum(n: number): string {
  return Math.floor(Math.max(0, n || 0)).toLocaleString('en-IN');
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

export type ArcadeVariant = 'gold' | 'crimson' | 'teal' | 'indigo' | 'cream';

interface ArcadeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ArcadeVariant;
  size?: 'sm' | 'md' | 'lg';
  silent?: boolean;
}

const VARIANT_CLASS: Record<ArcadeVariant, string> = {
  gold: 'btn-gold',
  crimson: 'btn-crimson',
  teal: 'btn-teal',
  indigo: 'btn-indigo',
  cream: 'btn-cream',
};

const SIZE_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

export const ArcadeButton: React.FC<ArcadeButtonProps> = ({
  variant = 'indigo',
  size = 'md',
  silent = false,
  className = '',
  onClick,
  children,
  ...rest
}) => {
  const largeHud = useGameStore((s) => s.save.largeHud);
  return (
    <button
      type="button"
      className={`btn-arcade ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${
        largeHud ? 'text-[1.06em]' : ''
      } ${className}`}
      onClick={(e) => {
        if (!silent) {
          playClick();
          triggerHaptic(10);
        }
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
};

interface ModalShellProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClose: () => void;
  maxWidthClass?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  icon,
  onClose,
  maxWidthClass = 'max-w-lg',
  headerRight,
  children,
}) => {
  const largeHud = useGameStore((s) => s.save.largeHud);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#0a1426]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playClick();
          onClose();
        }
      }}
    >
      <div
        className={`arcade-card animate-modal-pop relative w-full ${maxWidthClass} max-h-[90vh] flex flex-col rounded-3xl overflow-hidden ${
          largeHud ? 'text-base' : 'text-sm'
        }`}
      >
        <div className="toran-border h-2 w-full shrink-0" />
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 border-b border-[#FFB627]/20 bg-[#152845]/90">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="shrink-0 w-9 h-9 rounded-xl bg-[#FFB627]/15 border border-[#FFB627]/40 flex items-center justify-center text-[#FFB627]">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#FFF3D6] leading-tight truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#FFE9A8]/80 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            <button
              type="button"
              onClick={() => {
                playClick();
                onClose();
              }}
              aria-label="Close modal"
              className="w-9 h-9 rounded-xl bg-[#274775]/80 hover:bg-[#E4572E] text-[#FFF3D6] border border-[#FFF3D6]/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="baraat-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {children}
        </div>
      </div>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  active: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
}

export const ToggleChip: React.FC<ToggleRowProps> = ({
  label,
  active,
  onToggle,
  icon,
}) => (
  <button
    type="button"
    onClick={() => {
      playClick();
      triggerHaptic(8);
      onToggle();
    }}
    aria-pressed={active}
    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
      active
        ? 'bg-[#FFB627]/20 border-[#FFB627] text-[#FFF3D6]'
        : 'bg-[#152845]/75 border-[#FFF3D6]/15 text-[#FFF3D6]/65 hover:text-[#FFF3D6]'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);
