import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Drum,
  Flame,
  Headphones,
  Palette,
  Shirt,
  ShoppingBag,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import { CONFIG, SHOP_ITEMS, upgradePrice } from '../engine';
import type { ShopCategory } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, formatNum, ModalShell, playClick } from './ui';

export interface ShopModalProps {
  onClose: () => void;
}

type ShopTab = ShopCategory | 'upgrade';

const TABS: readonly { id: ShopTab; label: string; icon: React.ReactNode }[] = [
  { id: 'character', label: 'Characters', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'dhol', label: 'Dhol Skins', icon: <Drum className="w-3.5 h-3.5" /> },
  { id: 'outfit', label: 'Outfits', icon: <Shirt className="w-3.5 h-3.5" /> },
  { id: 'theme', label: 'Streets', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'upgrade', label: 'Upgrades', icon: <Zap className="w-3.5 h-3.5" /> },
];

const C = CONFIG.COLORS;

const CHARACTER_BADGES: Record<
  string,
  { icon: React.ReactNode; bg: string; ring: string; swatch: readonly string[] }
> = {
  classic: {
    icon: <Drum className="w-5 h-5" />,
    bg: C.teal,
    ring: C.marigold,
    swatch: [C.cream, C.teal, C.pink],
  },
  dj: {
    icon: <Headphones className="w-5 h-5" />,
    bg: C.purple,
    ring: C.sky,
    swatch: [C.ink, C.purple, C.sky],
  },
  groom: {
    icon: <Crown className="w-5 h-5" />,
    bg: C.chilli,
    ring: C.marigold,
    swatch: [C.cream, C.marigold, C.rose],
  },
  queen: {
    icon: <Sparkles className="w-5 h-5" />,
    bg: C.pink,
    ring: C.cream,
    swatch: [C.pink, C.teal, C.marigold],
  },
  bhangra: {
    icon: <Flame className="w-5 h-5" />,
    bg: C.marigold,
    ring: C.teal,
    swatch: [C.marigold, C.pink, C.teal],
  },
};

const DHOL_SWATCHES: Record<
  string,
  { body: string; stripes: readonly string[]; rim: string }
> = {
  dholClassic: {
    body: '#9A5B23',
    stripes: [C.chilli, C.marigold, C.teal],
    rim: C.cream,
  },
  dholMarigold: {
    body: '#B96A1B',
    stripes: [C.marigold, '#F2762E', C.cream],
    rim: C.street,
  },
  dholRoyal: {
    body: '#5E2140',
    stripes: [C.marigold, C.purple, C.cream],
    rim: C.marigold,
  },
  dholNeon: {
    body: C.indigo,
    stripes: [C.pink, C.sky, C.purple],
    rim: '#7FE3D4',
  },
};

const OUTFIT_SWATCHES: Record<string, readonly string[]> = {
  outfitClassic: CONFIG.PALETTE.slice(0, 5),
  outfitFestival: [C.pink, C.teal, C.marigold, C.rose, '#2EC4B6'],
  outfitRoyal: [C.indigo, C.royal, C.cream, C.purple, C.sky],
};

const THEME_SWATCHES: Record<
  string,
  { sky: string; accent: string; road: string }
> = {
  themeClassic: { sky: C.sky, accent: C.marigold, road: C.streetEdge },
  themeGolden: { sky: '#F2762E', accent: C.marigold, road: '#CDAE7C' },
  themeMonsoon: { sky: C.teal, accent: C.purple, road: '#5A6B8A' },
  themeNeonNight: { sky: C.indigo, accent: C.pink, road: '#474D68' },
};

function renderItemPreview(cat: ShopTab, id: string): React.ReactNode {
  if (cat === 'character') {
    const badge = CHARACTER_BADGES[id] ?? CHARACTER_BADGES.classic;
    return (
      <div
        className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 border-2 shadow-inner relative overflow-hidden"
        style={{ backgroundColor: badge.bg, borderColor: badge.ring, color: C.cream }}
        aria-hidden="true"
      >
        {badge.icon}
        <div className="absolute bottom-0 inset-x-0 h-1.5 flex">
          {badge.swatch.map((col, idx) => (
            <span key={idx} className="flex-1 h-full" style={{ backgroundColor: col }} />
          ))}
        </div>
      </div>
    );
  }

  if (cat === 'dhol') {
    const dhol = DHOL_SWATCHES[id] ?? DHOL_SWATCHES.dholClassic;
    return (
      <div
        className="w-12 h-12 rounded-2xl bg-[#0f1e33]/90 border border-[#FFF3D6]/20 flex items-center justify-center shrink-0 p-1.5"
        aria-hidden="true"
      >
        <div
          className="w-full h-7 rounded-lg border-2 flex overflow-hidden shadow"
          style={{ backgroundColor: dhol.body, borderColor: dhol.rim }}
        >
          {dhol.stripes.map((col, idx) => (
            <span
              key={idx}
              className="flex-1 h-full opacity-90"
              style={{
                backgroundColor: col,
                borderLeft: '1px solid rgba(255,243,214,0.35)',
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (cat === 'outfit') {
    const cols = OUTFIT_SWATCHES[id] ?? OUTFIT_SWATCHES.outfitClassic;
    return (
      <div
        className="w-12 h-12 rounded-2xl bg-[#0f1e33]/90 border border-[#FFF3D6]/20 flex items-center justify-center shrink-0 px-1"
        aria-hidden="true"
      >
        <div className="flex -space-x-1.5">
          {cols.slice(0, 4).map((col, idx) => (
            <span
              key={idx}
              className="w-4 h-4 rounded-full border border-[#1D3557] shadow-sm"
              style={{ backgroundColor: col }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (cat === 'theme') {
    const theme = THEME_SWATCHES[id] ?? THEME_SWATCHES.themeClassic;
    return (
      <div
        className="w-12 h-12 rounded-2xl border-2 border-[#FFF3D6]/25 overflow-hidden shrink-0 flex flex-col shadow-inner"
        aria-hidden="true"
      >
        <div className="flex-1" style={{ backgroundColor: theme.sky }} />
        <div className="h-2" style={{ backgroundColor: theme.accent }} />
        <div className="h-3.5" style={{ backgroundColor: theme.road }} />
      </div>
    );
  }

  return (
    <div
      className="w-11 h-11 rounded-2xl bg-[#FFB627]/15 border border-[#FFB627]/45 flex items-center justify-center text-[#FFB627] shrink-0"
      aria-hidden="true"
    >
      <Zap className="w-5 h-5" />
    </div>
  );
}

export const ShopModal: React.FC<ShopModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<ShopTab>('character');
  const [flashId, setFlashId] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const save = useGameStore((s) => s.save);
  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const equipShopItem = useGameStore((s) => s.equipShopItem);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const triggerFlash = (id: string) => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setFlashId(id);
    flashTimerRef.current = window.setTimeout(
      () => setFlashId(null),
      save.reducedMotion ? 300 : 850,
    );
  };

  const items = SHOP_ITEMS.filter((it) => it.cat === tab);

  return (
    <ModalShell
      title="Baraat Bazaar"
      subtitle="Unlock characters, skins, street themes & upgrades"
      icon={<ShoppingBag className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      headerRight={
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D3557] border border-[#FFB627]/60 text-[#FFB627] font-extrabold text-xs tabular-nums shadow-inner">
          <Coins className="w-4 h-4" />
          <span>{formatNum(save.coins)}</span>
        </div>
      }
    >
      {/* Category Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-3 mb-3.5 border-b border-[#FFF3D6]/15 baraat-scroll">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playClick();
                setTab(t.id);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition-all duration-150 cursor-pointer active:scale-95 ${
                active
                  ? 'bg-[#FFB627] border-[#FFF3D6] text-[#1D3557] shadow-md'
                  : 'bg-[#152845]/80 border-[#FFF3D6]/15 text-[#FFF3D6]/75 hover:text-[#FFF3D6] hover:border-[#FFB627]/40'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Items List */}
      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const isFlashing = flashId === item.id;

          if (item.cat === 'upgrade' && item.upgradeKey) {
            const lvl = save.shop.upgrades[item.upgradeKey] || 0;
            const maxLvl = item.maxLevel ?? 5;
            const maxed = lvl >= maxLvl;
            const nextPrice = upgradePrice(save, item.id);
            const canAfford = nextPrice !== null && save.coins >= nextPrice;

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border transition-all duration-300 ${
                  isFlashing
                    ? 'bg-[#FFB627]/20 border-[#FFB627] ring-2 ring-[#FFB627]/60 scale-[1.01]'
                    : 'bg-[#152845]/85 border-[#FFF3D6]/15 hover:border-[#FFB627]/35'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {renderItemPreview('upgrade', item.id)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-extrabold text-base text-[#FFF3D6]">
                        {item.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#0E7C7B]/35 border border-[#5eead4]/40 text-[#5eead4] text-[11px] font-extrabold tabular-nums">
                        Lv {lvl}/{maxLvl}
                      </span>
                      {isFlashing && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold animate-pulse">
                          UPGRADED!
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#FFE9A8]/80 mt-0.5">{item.desc}</p>
                    <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
                      {Array.from({ length: maxLvl }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 w-4 rounded-full transition-colors ${
                            i < lvl ? 'bg-[#FFB627]' : 'bg-[#0f1e33]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-bold text-[#FFB627] mt-1.5 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.perk}</span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0 self-end sm:self-center">
                  {maxed ? (
                    <span className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0E7C7B]/30 border border-[#5eead4]/50 text-[#5eead4] text-xs font-extrabold">
                      <Check className="w-4 h-4" />
                      MAXED
                    </span>
                  ) : (
                    <ArcadeButton
                      variant={canAfford ? 'gold' : 'indigo'}
                      size="sm"
                      disabled={!canAfford}
                      onClick={() => {
                        const res = buyShopItem(item.id);
                        if (res.ok) triggerFlash(item.id);
                      }}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Upgrade · {formatNum(nextPrice ?? 0)}</span>
                    </ArcadeButton>
                  )}
                </div>
              </div>
            );
          }

          const owned = save.shop.owned.includes(item.id);
          const equipped =
            item.cat !== 'upgrade' && save.shop.equipped[item.cat] === item.id;
          const canAfford = save.coins >= item.price;

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border transition-all duration-300 ${
                isFlashing
                  ? 'bg-[#FFB627]/20 border-[#FFB627] ring-2 ring-[#FFB627]/70 scale-[1.01]'
                  : equipped
                    ? 'bg-[#1D3557] border-[#FFB627] shadow-[0_0_20px_rgba(255,182,39,0.18)]'
                    : 'bg-[#152845]/85 border-[#FFF3D6]/15 hover:border-[#FFB627]/35'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {renderItemPreview(item.cat, item.id)}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-extrabold text-base text-[#FFF3D6]">
                      {item.name}
                    </h3>
                    {equipped ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold tracking-wide">
                        EQUIPPED
                      </span>
                    ) : owned ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#0E7C7B]/35 border border-[#5eead4]/40 text-[#5eead4] text-[10px] font-extrabold tracking-wide">
                        OWNED
                      </span>
                    ) : null}
                    {isFlashing && (
                      <span className="px-2 py-0.5 rounded-full bg-[#5eead4] text-[#1D3557] text-[10px] font-extrabold animate-pulse">
                        UNLOCKED!
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#FFE9A8]/80 mt-0.5">{item.desc}</p>
                  <p className="text-xs font-bold text-[#5eead4] mt-1">{item.perk}</p>
                </div>
              </div>

              <div className="shrink-0 self-end sm:self-center">
                {equipped ? (
                  <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0E7C7B]/30 border border-[#5eead4]/50 text-[#5eead4] text-xs font-extrabold">
                    <Check className="w-4 h-4" />
                    Equipped
                  </span>
                ) : owned ? (
                  <ArcadeButton
                    variant="teal"
                    size="sm"
                    onClick={() => {
                      if (equipShopItem(item.id)) triggerFlash(item.id);
                    }}
                  >
                    Equip
                  </ArcadeButton>
                ) : (
                  <ArcadeButton
                    variant={canAfford ? 'gold' : 'indigo'}
                    size="sm"
                    disabled={!canAfford}
                    onClick={() => {
                      const res = buyShopItem(item.id);
                      if (res.ok) {
                        equipShopItem(item.id);
                        triggerFlash(item.id);
                      }
                    }}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>{formatNum(item.price)}</span>
                  </ArcadeButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
