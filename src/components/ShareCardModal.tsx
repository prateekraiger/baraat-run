import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, Sparkles } from 'lucide-react';
import { drawShareCard, shareCardData, shareText } from '../engine';
import { useGameStore } from '../store/gameStore';
import { ArcadeButton, ModalShell } from './ui';

export interface ShareCardModalProps {
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ onClose }) => {
  const save = useGameStore((s) => s.save);
  const lastRunStats = useGameStore((s) => s.lastRunStats);
  const runResults = useGameStore((s) => s.runResults);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const statsObj = (runResults?.stats || lastRunStats || save.lastRun || {}) as Record<string, unknown>;

  const cardData = useMemo(
    () => shareCardData(statsObj, save),
    [statsObj, save],
  );
  const challengeText = useMemo(() => shareText(cardData), [cardData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawShareCard(ctx, 1080, 1350, cardData);
  }, [cardData]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `baraat-run-${cardData.dateKey}.png`;
    a.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      await handleCopy();
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (blob && typeof File === 'function') {
        const file = new File([blob], `baraat-run-${cardData.dateKey}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: 'Baraat Run: Dhol Dhamaka',
            text: challengeText,
            files: [file],
          });
          return;
        }
      }
      await navigator.share({
        title: 'Baraat Run: Dhol Dhamaka',
        text: challengeText,
      });
    } catch {
      // user cancelled or share unavailable
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(challengeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <ModalShell
      title="Share Baraat Card"
      subtitle="1080×1350 wedding procession poster"
      icon={<Share2 className="w-5 h-5" />}
      onClose={onClose}
      maxWidthClass="max-w-md"
      headerRight={
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFB627]/15 border border-[#FFB627]/40 text-[#FFB627] text-[10px] font-extrabold">
          <Sparkles className="w-3 h-3" />
          HD PNG
        </span>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div className="p-2 rounded-3xl bg-[#0f1e33]/90 border border-[#FFB627]/35 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={1080}
            height={1350}
            className="w-full max-w-[280px] aspect-[4/5] rounded-2xl border-2 border-[#FFB627]/70 bg-[#1D3557]"
          />
        </div>

        <p className="text-xs text-[#FFE9A8]/80 text-center">
          Challenge friends with your{' '}
          <strong className="text-[#FFB627]">{cardData.city}</strong> procession as{' '}
          <strong className="text-[#FFF3D6]">{cardData.character}</strong>.
        </p>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <ArcadeButton variant="gold" size="md" onClick={handleDownload}>
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </ArcadeButton>

          <ArcadeButton variant="teal" size="md" onClick={handleShare}>
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </ArcadeButton>

          <ArcadeButton
            variant="indigo"
            size="md"
            className="sm:col-span-2"
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#5eead4]" />
                <span>Copied Challenge Text!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Challenge Text</span>
              </>
            )}
          </ArcadeButton>
        </div>
      </div>
    </ModalShell>
  );
};
