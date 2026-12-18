import React from 'react';
import {
  AlertTriangle,
  Drum,
  Gamepad2,
  HelpCircle,
  Music,
  Sparkles,
  Users,
} from 'lucide-react';
import { DHOL_CREDIT } from '../audio/index';
import { ModalShell } from './ui';

export interface HowToPlayModalProps {
  onClose: () => void;
}

const KeyCap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-[#0f1e33] border border-[#FFF3D6]/25 shadow-[0_2px_0_rgba(0,0,0,0.4)] font-mono text-[11px] font-bold text-[#FFF3D6]">
    {children}
  </kbd>
);

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <ModalShell
      title="How to Play"
      subtitle="Lead the baraat, blast on the beat, bank at venues"
      icon={<HelpCircle className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="flex flex-col gap-3.5 text-xs sm:text-sm">
        {/* Controls */}
        <section className="rounded-2xl bg-[#152845]/85 border border-[#FFF3D6]/15 p-3.5">
          <h3 className="font-display font-extrabold text-sm text-[#FFB627] mb-2 flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" />
            <span>Controls</span>
          </h3>
          <ul className="space-y-2 text-[#FFF3D6]/90">
            <li>
              <strong className="text-[#FFE9A8]">Steer:</strong> Drag / swipe left-right on the street, or use{' '}
              <KeyCap>←</KeyCap> <KeyCap>→</KeyCap> / <KeyCap>A</KeyCap> <KeyCap>D</KeyCap>.
            </li>
            <li>
              <strong className="text-[#FFE9A8]">Dhol Blast:</strong> Tap the{' '}
              <span className="text-[#FFB627] font-extrabold">DHOL!</span> button or press{' '}
              <KeyCap>Space</KeyCap>. Firing when the button says{' '}
              <span className="text-[#5eead4] font-bold">BEAT!</span> gives bonus coins &amp; 40% faster cooldown!
            </li>
            <li>
              <strong className="text-[#FFE9A8]">Shortcuts:</strong> <KeyCap>P</KeyCap> / <KeyCap>Esc</KeyCap> Pause ·{' '}
              <KeyCap>M</KeyCap> Mute · <KeyCap>H</KeyCap> Help
            </li>
          </ul>
        </section>

        {/* Dancers */}
        <section className="rounded-2xl bg-[#152845]/85 border border-[#FFF3D6]/15 p-3.5">
          <h3 className="font-display font-extrabold text-sm text-[#FFB627] mb-2 flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>Dancer Types</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="bg-[#0f1e33]/75 border border-[#FFF3D6]/10 rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#FFF3D6]">Guest &amp; Kid</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FFF3D6]/15 text-[#FFF3D6] text-[10px] font-extrabold">
                  1 pt
                </span>
              </div>
              <div className="text-[#FFE9A8]/75 mt-1">Bread-and-butter baraatis who keep your line growing.</div>
            </div>
            <div className="bg-[#0f1e33]/75 border border-[#FF8FA3]/25 rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#FF8FA3]">Dancing Aunty</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FF8FA3]/20 text-[#FF8FA3] text-[10px] font-extrabold">
                  3 pts
                </span>
              </div>
              <div className="text-[#FFE9A8]/75 mt-1">High energy! Boosts mood +2 and big venue score.</div>
            </div>
            <div className="bg-[#0f1e33]/75 border border-[#FFB627]/30 rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#FFB627]">VIP Baraati</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FFB627]/20 text-[#FFB627] text-[10px] font-extrabold">
                  5 pts
                </span>
              </div>
              <div className="text-[#FFE9A8]/75 mt-1">Huge value &amp; pulls nearby dancers in when joining!</div>
            </div>
            <div className="bg-[#0f1e33]/75 border border-[#4CC9F0]/25 rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#4CC9F0]">Wobbly Uncle</span>
                <span className="px-1.5 py-0.5 rounded bg-[#4CC9F0]/20 text-[#4CC9F0] text-[10px] font-extrabold">
                  2 pts
                </span>
              </div>
              <div className="text-[#FFE9A8]/75 mt-1">Swings your line briefly on join — handle with care!</div>
            </div>
          </div>
        </section>

        {/* Gates & Hazards */}
        <section className="rounded-2xl bg-[#152845]/85 border border-[#FFF3D6]/15 p-3.5">
          <h3 className="font-display font-extrabold text-sm text-[#FFB627] mb-2 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>Gates, Pickups &amp; Hazards</span>
          </h3>
          <ul className="space-y-2 text-xs text-[#FFF3D6]/90">
            <li>
              <strong className="text-[#5eead4]">Venue Arch:</strong> Banks your entire conga line for points &amp; coins (longer lines multiply coins!) and refills Mood.
            </li>
            <li>
              <strong className="text-[#FFB627]">Choice Gates:</strong> Pick between +5 Dancers, 2x Coins, Magnet, or Shield.
            </li>
            <li>
              <strong className="text-[#4CC9F0]">Pickups:</strong> Steaming Chai (+Mood), Garland Magnet, DJ Bass Boost, and Shield.
            </li>
            <li className="flex items-start gap-1.5 rounded-xl bg-[#E4572E]/12 border border-[#E4572E]/30 p-2">
              <AlertTriangle className="w-4 h-4 text-[#E4572E] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FF9D80]">Hazards:</strong> Dodge Puddles, Barricades, placid Cows, crossing Scooters, rolling Barrels, Shifters, and DJ Trucks. Near-misses earn bonus coins!
              </span>
            </li>
          </ul>
        </section>

        {/* Audio Credit */}
        <section className="rounded-2xl bg-[#0f1e33]/90 border border-[#FFB627]/30 p-3 text-xs flex items-start gap-2.5">
          <Music className="w-4 h-4 text-[#FFB627] shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-[#FFE9A8] flex items-center gap-1">
              <Drum className="w-3.5 h-3.5" />
              <span>Audio Credit</span>
            </div>
            <p className="text-[#FFF3D6]/80 mt-0.5">{DHOL_CREDIT}</p>
          </div>
        </section>
      </div>
    </ModalShell>
  );
};
