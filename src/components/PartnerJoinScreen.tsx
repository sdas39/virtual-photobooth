'use client';

import React, { useState } from 'react';
import { Heart, ArrowRight, RefreshCw, WifiOff } from 'lucide-react';
import { PhotoboothCurtains } from './PhotoboothCurtains';
import { FloatingHearts } from './FloatingHearts';

interface PartnerJoinScreenProps {
  hostName: string | null;
  onJoin: (guestName: string) => void;
  isJoining?: boolean;
  connectionSlow?: boolean;
  onRetryConnection?: () => void;
}

export function PartnerJoinScreen({
  hostName,
  onJoin,
  isJoining = false,
  connectionSlow = false,
  onRetryConnection,
}: PartnerJoinScreenProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || isJoining) return;
    onJoin(trimmed);
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <FloatingHearts className="fixed inset-0 z-0" density="subtle" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-6">
        <PhotoboothCurtains isOpen={false} compact>
          <Heart className="h-8 w-8 fill-[#FF6B81] text-[#E63946]" />
        </PhotoboothCurtains>

        <div className="space-y-2 text-center">
          <h1
            className="text-2xl font-bold text-[#222222] sm:text-3xl"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {hostName
              ? `${hostName} is waiting for you in the photobooth.`
              : 'Your partner is waiting for you in the photobooth.'}
          </h1>
          {connectionSlow && !hostName && (
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-[#222222] px-4 py-1.5 text-xs font-medium text-white shadow">
              <WifiOff size={13} className="text-[#FF6B81] animate-pulse" />
              <span>Reconnecting...</span>
              {onRetryConnection && (
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E63946] px-2.5 py-0.5 text-[11px] font-semibold text-white"
                >
                  <RefreshCw size={10} />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full space-y-4 rounded-[28px] border border-[#222222]/8 bg-white/85 p-6 shadow-[0_12px_35px_rgba(34,34,34,0.06)] backdrop-blur-sm"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="partner-name"
              className="block pl-1 text-sm font-semibold text-[#222222]/85"
            >
              Your name
            </label>
            <input
              id="partner-name"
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
            disabled={!name.trim() || isJoining}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-6 py-4 text-base font-semibold text-white shadow-[0_8px_22px_rgba(230,57,70,0.3)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{isJoining ? 'Stepping inside...' : 'Step inside'}</span>
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </form>
      </div>
    </main>
  );
}
