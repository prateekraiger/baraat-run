import React, { useEffect, useState } from 'react';
import { Award, Sparkles, Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export interface ToastItem {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'achievement' | 'mission' | 'info';
}

export const ToastOverlay: React.FC = () => {
  const runResults = useGameStore((s) => s.runResults);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  useEffect(() => {
    if (!runResults) return;
    runResults.unlockedAchievements.forEach((a) => {
      pushToast({
        title: `Trophy: ${a.name}`,
        subtitle: `+${a.reward} coins · ${a.desc}`,
        kind: 'achievement',
      });
    });
    runResults.completedMissions.forEach((m) => {
      pushToast({
        title: 'Mission Complete!',
        subtitle: m.text,
        kind: 'mission',
      });
    });
  }, [runResults]);

  useEffect(() => {
    const onCustomToast = (e: Event) => {
      const detail = (e as CustomEvent<Partial<ToastItem>>).detail;
      if (!detail?.title) return;
      pushToast({
        title: detail.title,
        subtitle: detail.subtitle,
        kind: detail.kind || 'info',
      });
    };
    window.addEventListener('baraat:toast', onCustomToast);
    return () => window.removeEventListener('baraat:toast', onCustomToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[92%] max-w-sm"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="arcade-card animate-modal-pop rounded-2xl px-3.5 py-2.5 border-[#FFB627] flex items-center gap-2.5 shadow-2xl"
        >
          <div className="w-8 h-8 rounded-xl bg-[#FFB627]/20 border border-[#FFB627]/50 flex items-center justify-center text-[#FFB627] shrink-0">
            {t.kind === 'achievement' ? (
              <Trophy className="w-4 h-4" />
            ) : t.kind === 'mission' ? (
              <Award className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-xs text-[#FFF3D6] truncate">
              {t.title}
            </div>
            {t.subtitle && (
              <div className="text-[11px] text-[#FFE9A8]/85 truncate">
                {t.subtitle}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
