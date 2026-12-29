'use client';

import React, { useState } from 'react';
import { Copy, Check, MessageCircle, Sparkles } from 'lucide-react';
import { PhotoboothCurtains } from './PhotoboothCurtains';
import { FloatingHearts } from './FloatingHearts';

interface WaitingScreenProps {
  roomUrl: string;
  hostName: string;
  curtainsOpen: boolean;
}

export function WaitingScreen({
  roomUrl,
  hostName,
  curtainsOpen,
}: WaitingScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback for older mobile browsers
      const input = document.createElement('input');
      input.value = roomUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${hostName} invited you to our Virtual Photobooth! Step inside: ${roomUrl}`
  )}`;

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <FloatingHearts className="fixed inset-0 z-0" density="subtle" />

      {/* Copied toast */}
      {copied && (
        <div
          role="status"
          className="fixed top-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#222222] px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          <Check size={15} className="text-[#FF6B81]" />
          <span>Copied!</span>
        </div>
      )}

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-6">
        <PhotoboothCurtains isOpen={curtainsOpen}>
          <div className="flex flex-col items-center gap-2">
            <Sparkles className="h-7 w-7 text-[#E63946] animate-pulse-soft" />
            <p
              className="text-xl font-semibold text-[#222222]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {curtainsOpen ? 'Partner arrived!' : 'Booth is ready'}
            </p>
          </div>
        </PhotoboothCurtains>

        <div className="space-y-2 text-center">
          <p className="text-base font-medium text-[#222222]/85">
            Waiting for your partner — curtains open as soon as they arrive.
          </p>
          <div className="mx-auto max-w-full truncate rounded-full border border-[#222222]/10 bg-white/80 px-4 py-2 font-mono text-xs text-[#222222]/70 shadow-sm">
            {roomUrl}
          </div>
        </div>

        <div className="flex w-full flex-col gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-6 py-3.5 text-base font-semibold text-white shadow-[0_8px_22px_rgba(230,57,70,0.28)] transition hover:brightness-105 active:scale-[0.98]"
          >
            <MessageCircle size={18} />
            <span>Send on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#222222]/12 bg-white px-6 py-3.5 text-base font-semibold text-[#222222] shadow-sm transition hover:bg-[#FFF7F2] active:scale-[0.98]"
          >
            {copied ? <Check size={18} className="text-[#E63946]" /> : <Copy size={18} />}
            <span>{copied ? 'Copied!' : 'Copy link'}</span>
          </button>
        </div>
      </div>
    </main>
  );
}
