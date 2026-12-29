'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { PhotoboothCurtains } from '@/components/PhotoboothCurtains';
import { FloatingHearts } from '@/components/FloatingHearts';

function generateRoomId(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 7; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return `vp-${id}`;
}

export default function LandingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || isCreating) return;
    setIsCreating(true);

    const roomId = generateRoomId();
    try {
      sessionStorage.setItem(
        `vp_session_${roomId}`,
        JSON.stringify({ role: 'host', name: trimmed })
      );
      sessionStorage.setItem('vp_last_name', trimmed);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    router.push(`/booth/${roomId}`);
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between px-5 py-8 sm:py-12">
      <FloatingHearts className="fixed inset-0 z-0" density="subtle" />

      <div className="relative z-10 flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6">
        {/* Cute illustrated photobooth header with curtains */}
        <div className="w-full">
          <PhotoboothCurtains isOpen={true} compact>
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#E63946] shadow-md">
                <Heart className="h-6 w-6 fill-[#FF6B81] text-[#E63946]" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-[#222222]/80 shadow-sm">
                <Sparkles size={12} className="text-[#E63946]" />
                4 poses • 2 phones • 1 strip
              </span>
            </div>
          </PhotoboothCurtains>
        </div>

        {/* Title & Tagline */}
        <div className="space-y-2 text-center">
          <h1
            className="text-4xl font-bold tracking-tight text-[#222222] sm:text-5xl"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Virtual Photobooth
          </h1>
          <p className="text-base font-medium text-[#222222]/70 sm:text-lg">
            One photobooth, two phones.
          </p>
        </div>

        {/* Name input & Create button */}
        <form
          onSubmit={handleCreate}
          className="w-full space-y-4 rounded-[28px] border border-[#222222]/8 bg-white/85 p-6 shadow-[0_12px_35px_rgba(34,34,34,0.06)] backdrop-blur-sm"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="creator-name"
              className="block pl-1 text-sm font-semibold text-[#222222]/85"
            >
              Your name
            </label>
            <input
              id="creator-name"
              type="text"
              maxLength={24}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full rounded-full border border-[#222222]/12 bg-[#FFF7F2]/70 px-5 py-3.5 text-base text-[#222222] placeholder-[#222222]/40 transition outline-none focus:border-[#E63946] focus:bg-white focus:ring-4 focus:ring-[#FF6B81]/15"
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim() || isCreating}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-6 py-4 text-base font-semibold text-white shadow-[0_8px_22px_rgba(230,57,70,0.3)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{isCreating ? 'Opening booth...' : 'Create our booth'}</span>
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </form>
      </div>

      {/* Footer note */}
      <footer className="relative z-10 mt-6 flex items-center gap-1.5 text-center text-xs font-medium text-[#222222]/55">
        <ShieldCheck size={14} className="shrink-0 text-[#E63946]/75" />
        <span>Free, no login. Photos stay only on your phones.</span>
      </footer>
    </main>
  );
}
