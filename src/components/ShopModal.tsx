import React, { useState } from 'react';
import {
  Check,
  Coins,
  Drum,
  Palette,
  Shirt,
  ShoppingBag,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import { SHOP_ITEMS, upgradePrice } from '../engine';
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

export const ShopModal: React.FC<ShopModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<ShopTab>('character');
  const save = useGameStore((s) => s.save);
  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const equipShopItem = useGameStore((s) => s.equipShopItem);

  const items = SHOP_ITEMS.filter((it) => it.cat === tab);

  return (
    <ModalShell
      title="Baraat Bazaar"
      subtitle="Unlock characters, skins, street themes & upgrades"
      icon={<ShoppingBag className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      headerRight={
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D3557] border border-[#FFB627]/60 text-[#FFB627] font-extrabold text-xs tabular-nums">
          <Coins className="w-4 h-4" />
          <span>{formatNum(save.coins)}</span>
        </div>
      }
    >
      {/* Category Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-3 mb-3 border-b border-[#FFF3D6]/15">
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
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FFB627] border-[#FFF3D6] text-[#1D3557]'
                  : 'bg-[#152845]/80 border-[#FFF3D6]/15 text-[#FFF3D6]/75 hover:text-[#FFF3D6]'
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
          if (item.cat === 'upgrade' && item.upgradeKey) {
            const lvl = save.shop.upgrades[item.upgradeKey] || 0;
            const maxLvl = item.maxLevel ?? 5;
            const maxed = lvl >= maxLvl;
            const nextPrice = upgradePrice(save, item.id);
            const canAfford = nextPrice !== null && save.coins >= nextPrice;

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#152845]/85 border border-[#FFF3D6]/15 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-extrabold text-base text-[#FFF3D6]">
                      {item.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-[#0E7C7B]/35 border border-[#5eead4]/40 text-[#5eead4] text-[11px] font-extrabold">
                      Lv {lvl}/{maxLvl}
                    </span>
                  </div>
                  <p className="text-xs text-[#FFE9A8]/80 mt-0.5">{item.desc}</p>
                  <p className="text-xs font-bold text-[#FFB627] mt-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.perk}</span>
                  </p>
                </div>

                <div className="shrink-0">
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
                      onClick={() => buyShopItem(item.id)}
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
              className={`rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                equipped
                  ? 'bg-[#1D3557] border-[#FFB627]'
                  : 'bg-[#152845]/85 border-[#FFF3D6]/15'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-extrabold text-base text-[#FFF3D6]">
                    {item.name}
                  </h3>
                  {equipped && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFB627] text-[#1D3557] text-[10px] font-extrabold">
                      EQUIPPED
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#FFE9A8]/80 mt-0.5">{item.desc}</p>
                <p className="text-xs font-bold text-[#5eead4] mt-1">{item.perk}</p>
              </div>

              <div className="shrink-0">
                {equipped ? (
                  <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0E7C7B]/30 border border-[#5eead4]/50 text-[#5eead4] text-xs font-extrabold">
                    <Check className="w-4 h-4" />
                    Active
                  </span>
                ) : owned ? (
                  <ArcadeButton
                    variant="teal"
                    size="sm"
                    onClick={() => equipShopItem(item.id)}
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
                      if (res.ok) equipShopItem(item.id);
                    }}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Buy · {formatNum(item.price)}</span>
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
