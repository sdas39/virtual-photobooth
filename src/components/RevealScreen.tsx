'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share2, RotateCcw, Heart, Sparkles } from 'lucide-react';
import type { PairedPhoto, StripCustomization } from '@/types/photobooth';
import { renderPhotoStripToCanvas } from '@/lib/stripCanvas';
import { FloatingHearts } from './FloatingHearts';

interface RevealScreenProps {
  photos: PairedPhoto[];
  customization: StripCustomization;
  hostName: string;
  guestName: string;
  role: 'host' | 'guest';
  onTakeAnother: () => void;
}

export function RevealScreen({
  photos,
  customization,
  hostName,
  guestName,
  role,
  onTakeAnother,
}: RevealScreenProps) {
  const [selectedCopy, setSelectedCopy] = useState<'host' | 'guest'>(role);
  const [hostPngUrl, setHostPngUrl] = useState<string>('');
  const [guestPngUrl, setGuestPngUrl] = useState<string>('');
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function generateBoth() {
      const c1 = document.createElement('canvas');
      const c2 = document.createElement('canvas');

      await Promise.all([
        renderPhotoStripToCanvas(c1, {
          photos,
          customization,
          hostName,
          guestName,
          copyOwner: 'host',
        }),
        renderPhotoStripToCanvas(c2, {
          photos,
          customization,
          hostName,
          guestName,
          copyOwner: 'guest',
        }),
      ]);

      if (!cancelled) {
        setHostPngUrl(c1.toDataURL('image/png'));
        setGuestPngUrl(c2.toDataURL('image/png'));
      }
    }

    generateBoth().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [photos, customization, hostName, guestName]);

  const activeUrl = selectedCopy === 'host' ? hostPngUrl : guestPngUrl;
  const activeOwnerName =
    selectedCopy === 'host'
      ? hostName || 'Partner 1'
      : guestName || 'Partner 2';

  const handleSave = () => {
    if (!activeUrl) return;
    const link = document.createElement('a');
    link.href = activeUrl;
    link.download = `virtual-photobooth-${activeOwnerName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    if (!activeUrl) return;
    try {
      const res = await fetch(activeUrl);
      const blob = await res.blob();
      const file = new File([blob], 'virtual-photobooth-strip.png', {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        navigator.share &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({
          title: 'Our Virtual Photobooth Strip',
          text: `${hostName} & ${guestName} — Virtual Photobooth`,
          files: [file],
        });
        return;
      }
    } catch {
      // User cancelled or Web Share unsupported; fall through to friendly download
    }

    handleSave();
    setShareNote('Saved PNG to your device for sharing!');
    setTimeout(() => setShareNote(null), 2600);
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between bg-[#FFF7F2] px-4 py-6 pb-10">
      <FloatingHearts className="fixed inset-0 z-0" density="medium" />

      {shareNote && (
        <div className="fixed top-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#222222] px-4 py-2 text-xs font-medium text-white shadow-lg">
          {shareNote}
        </div>
      )}

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-5">
        <header className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE8EC] px-3 py-1 text-xs font-semibold text-[#E63946]">
            <Sparkles size={13} />
            <span>Freshly Printed</span>
          </div>
          <h1
            className="mt-2 text-2xl font-bold text-[#222222]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Your two copies are ready
          </h1>
        </header>

        {/* Copy toggle */}
        <div className="flex w-full rounded-full border border-[#222222]/10 bg-white/85 p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setSelectedCopy('host')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition ${
              selectedCopy === 'host'
                ? 'bg-[#E63946] text-white shadow'
                : 'text-[#222222]/75 hover:text-[#222222]'
            }`}
          >
            <Heart size={12} className={selectedCopy === 'host' ? 'fill-white' : ''} />
            <span>{hostName || 'Partner 1'}&apos;s copy</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedCopy('guest')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition ${
              selectedCopy === 'guest'
                ? 'bg-[#E63946] text-white shadow'
                : 'text-[#222222]/75 hover:text-[#222222]'
            }`}
          >
            <Heart size={12} className={selectedCopy === 'guest' ? 'fill-white' : ''} />
            <span>{guestName || 'Partner 2'}&apos;s copy</span>
          </button>
        </div>

        {/* Animated printing slot & strip reveal */}
        <div className="relative w-full max-w-[290px]">
          {/* Dispenser slot */}
          <div className="relative z-20 mx-auto h-5 w-full rounded-full border-2 border-[#222222]/15 bg-[#222222] shadow-md">
            <div className="mx-auto mt-1.5 h-1.5 w-[88%] rounded-full bg-black/70" />
          </div>

          {/* Sliding photo strip */}
          <div className="relative z-10 -mt-2 overflow-hidden px-3 pt-2 pb-4">
            {activeUrl ? (
              <img
                key={selectedCopy}
                src={activeUrl}
                alt={`${activeOwnerName}'s photo strip`}
                className="animate-print-slide mx-auto h-auto w-full rounded-xl shadow-[0_18px_40px_rgba(34,34,34,0.18)]"
              />
            ) : (
              <div className="flex h-80 items-center justify-center rounded-xl bg-white/80 text-xs font-medium text-[#222222]/60">
                Printing strip...
              </div>
            )}
          </div>
        </div>

        {/* Save, Share, Take another strip */}
        <div className="flex w-full flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!activeUrl}
              onClick={handleSave}
              className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(230,57,70,0.28)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              <Download size={17} />
              <span>Save strip</span>
            </button>

            <button
              type="button"
              disabled={!activeUrl}
              onClick={handleShare}
              className="flex items-center justify-center gap-2 rounded-full border border-[#222222]/12 bg-white px-5 py-3.5 text-sm font-semibold text-[#222222] shadow-sm transition hover:bg-[#FFE8EC] active:scale-[0.98] disabled:opacity-50"
            >
              <Share2 size={17} className="text-[#E63946]" />
              <span>Share</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onTakeAnother}
            className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-[#222222]/70 transition hover:text-[#E63946]"
          >
            <RotateCcw size={15} />
            <span>Take another strip</span>
          </button>
        </div>
      </div>
    </main>
  );
}
