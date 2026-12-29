'use client';

import React from 'react';
import { Sparkles, Camera } from 'lucide-react';

interface PhotoboothCurtainsProps {
  isOpen?: boolean;
  compact?: boolean;
  children?: React.ReactNode;
}

export function PhotoboothCurtains({
  isOpen = false,
  compact = false,
  children,
}: PhotoboothCurtainsProps) {
  return (
    <div
      className={`relative mx-auto w-full overflow-hidden rounded-[28px] border-2 border-[#222222]/10 bg-[#2A1D21] shadow-[0_14px_40px_rgba(230,57,70,0.12)] ${
        compact ? 'h-48 max-w-sm' : 'h-64 max-w-md'
      }`}
    >
      {/* Top vintage marquee header */}
      <div className="relative z-30 flex items-center justify-between border-b border-white/15 bg-gradient-to-r from-[#E63946] via-[#FF6B81] to-[#E63946] px-4 py-2 text-white shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FFF7F2] shadow-[0_0_6px_#FFF7F2]" />
          <span className="h-2 w-2 rounded-full bg-[#FFF7F2]/60" />
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.22em] uppercase">
          <Camera size={12} />
          <span>Photo Booth</span>
          <Sparkles size={11} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FFF7F2]/60" />
          <span className="h-2 w-2 rounded-full bg-[#FFF7F2] shadow-[0_0_6px_#FFF7F2]" />
        </div>
      </div>

      {/* Interior warm glow & content */}
      <div className="relative h-[calc(100%-34px)] w-full overflow-hidden bg-gradient-to-b from-[#FFF7F2] to-[#FFE8EC]">
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-5 text-center">
          {children}
        </div>

        {/* Left velvet curtain */}
        <div
          className={`absolute inset-y-0 left-0 z-20 w-[52%] origin-left transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? '-translate-x-[86%] scale-x-75' : 'translate-x-0 scale-x-100'
          }`}
          style={{
            background:
              'repeating-linear-gradient(90deg, #B82334 0px, #D63245 14px, #E63946 24px, #9E1C2B 36px)',
            boxShadow: 'inset -10px 0 20px rgba(0,0,0,0.22), 6px 0 18px rgba(0,0,0,0.25)',
          }}
        >
          {/* Curtain tie-back accent */}
          <div className="absolute right-0 top-1/2 h-10 w-2 -translate-y-1/2 rounded-l-full bg-[#FFEAD8]/80 shadow" />
        </div>

        {/* Right velvet curtain */}
        <div
          className={`absolute inset-y-0 right-0 z-20 w-[52%] origin-right transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? 'translate-x-[86%] scale-x-75' : 'translate-x-0 scale-x-100'
          }`}
          style={{
            background:
              'repeating-linear-gradient(90deg, #9E1C2B 0px, #E63946 12px, #D63245 22px, #B82334 36px)',
            boxShadow: 'inset 10px 0 20px rgba(0,0,0,0.22), -6px 0 18px rgba(0,0,0,0.25)',
          }}
        >
          <div className="absolute left-0 top-1/2 h-10 w-2 -translate-y-1/2 rounded-r-full bg-[#FFEAD8]/80 shadow" />
        </div>

        {/* Top scalloped valance */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-3.5 bg-gradient-to-b from-[#8E1624] to-transparent opacity-70"
        />
      </div>
    </div>
  );
}
