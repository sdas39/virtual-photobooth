'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Printer, Sparkles, MapPin, Calendar, MessageSquareHeart } from 'lucide-react';
import type {
  PairedPhoto,
  StripCustomization,
} from '@/types/photobooth';
import { FILTERS } from '@/lib/filters';
import {
  TEMPLATES,
  cityToAirportCode,
  renderPhotoStripToCanvas,
} from '@/lib/stripCanvas';

interface StripStudioProps {
  photos: PairedPhoto[];
  hostName: string;
  guestName: string;
  role: 'host' | 'guest';
  customization: StripCustomization;
  onChangeCustomization: (next: StripCustomization) => void;
  onPrintTwoCopies: () => void;
}

export function StripStudio({
  photos,
  hostName,
  guestName,
  role,
  customization,
  onChangeCustomization,
  onPrintTwoCopies,
}: StripStudioProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || photos.length === 0) return;

    let active = true;
    setIsRendering(true);

    renderPhotoStripToCanvas(canvas, {
      photos,
      customization,
      hostName,
      guestName,
      copyOwner: role,
    })
      .catch(() => {})
      .finally(() => {
        if (active) setIsRendering(false);
      });

    return () => {
      active = false;
    };
  }, [photos, customization, hostName, guestName, role]);

  const updateField = <K extends keyof StripCustomization>(
    key: K,
    value: StripCustomization[K]
  ) => {
    onChangeCustomization({ ...customization, [key]: value });
  };

  const code1 = cityToAirportCode(customization.city1, 'YOU');
  const code2 = cityToAirportCode(customization.city2, 'ME');

  return (
    <main className="min-h-dvh bg-[#FFF7F2] px-4 py-6 pb-12">
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <header className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE8EC] px-3 py-1 text-xs font-semibold text-[#E63946]">
            <Sparkles size={13} />
            <span>Strip Customization Studio</span>
          </div>
          <h1
            className="mt-2 text-2xl font-bold text-[#222222]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Make it yours
          </h1>
        </header>

        {/* Live preview of the photo strip at the top */}
        <section className="relative flex flex-col items-center justify-center rounded-[28px] border border-[#222222]/10 bg-white/75 p-4 shadow-[0_12px_34px_rgba(34,34,34,0.06)]">
          <div className="relative max-h-[420px] w-full overflow-y-auto rounded-2xl border border-[#222222]/8 bg-[#FFF7F2] p-3">
            <canvas
              ref={previewCanvasRef}
              className="mx-auto h-auto w-full max-w-[230px] rounded-lg shadow-md"
            />
            {isRendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
                <span className="rounded-full bg-[#222222] px-3 py-1 text-xs font-medium text-white">
                  Updating...
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Horizontal scrollable template selector */}
        <section className="space-y-2">
          <h2 className="pl-1 text-xs font-bold tracking-wider text-[#222222]/60 uppercase">
            Template
          </h2>
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {TEMPLATES.map((tpl) => {
              const selected = customization.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => updateField('template', tpl.id)}
                  className={`flex shrink-0 flex-col items-start rounded-2xl border px-4 py-2.5 text-left transition ${
                    selected
                      ? 'border-[#E63946] bg-[#FFE8EC] shadow-sm'
                      : 'border-[#222222]/10 bg-white/85 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: tpl.accent }}
                    />
                    <span className="text-sm font-semibold text-[#222222]">
                      {tpl.name}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-[#222222]/60">
                    {tpl.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filter selector */}
        <section className="space-y-2">
          <h2 className="pl-1 text-xs font-bold tracking-wider text-[#222222]/60 uppercase">
            Filter
          </h2>
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
            {FILTERS.map((f) => {
              const selected = customization.filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateField('filter', f.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#222222] text-white shadow-sm'
                      : 'border border-[#222222]/10 bg-white/85 text-[#222222]/80 hover:bg-white'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full border border-black/15 ${f.swatchClass}`}
                  />
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Add your touch fields */}
        <section className="space-y-3.5 rounded-[28px] border border-[#222222]/8 bg-white/85 p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <MessageSquareHeart size={16} className="text-[#E63946]" />
            <h2 className="text-sm font-bold text-[#222222]">Add your touch</h2>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="strip-caption"
              className="block pl-1 text-xs font-semibold text-[#222222]/70"
            >
              Custom caption
            </label>
            <input
              id="strip-caption"
              type="text"
              maxLength={54}
              value={customization.caption}
              onChange={(e) => updateField('caption', e.target.value)}
              placeholder="Our next photo, from the same place"
              className="w-full rounded-full border border-[#222222]/12 bg-[#FFF7F2]/60 px-4 py-2.5 text-sm text-[#222222] placeholder-[#222222]/40 outline-none focus:border-[#E63946] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="city-1"
                className="flex items-center justify-between pl-1 text-xs font-semibold text-[#222222]/70"
              >
                <span className="flex items-center gap-1">
                  <MapPin size={11} className="text-[#E63946]" />
                  {hostName || 'Partner 1'} City
                </span>
                <span className="font-mono text-[10px] text-[#E63946]">{code1}</span>
              </label>
              <input
                id="city-1"
                type="text"
                maxLength={24}
                value={customization.city1}
                onChange={(e) => updateField('city1', e.target.value)}
                placeholder="e.g. New York"
                className="w-full rounded-full border border-[#222222]/12 bg-[#FFF7F2]/60 px-4 py-2.5 text-sm text-[#222222] placeholder-[#222222]/40 outline-none focus:border-[#E63946] focus:bg-white"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="city-2"
                className="flex items-center justify-between pl-1 text-xs font-semibold text-[#222222]/70"
              >
                <span className="flex items-center gap-1">
                  <MapPin size={11} className="text-[#FF6B81]" />
                  {guestName || 'Partner 2'} City
                </span>
                <span className="font-mono text-[10px] text-[#E63946]">{code2}</span>
              </label>
              <input
                id="city-2"
                type="text"
                maxLength={24}
                value={customization.city2}
                onChange={(e) => updateField('city2', e.target.value)}
                placeholder="e.g. London"
                className="w-full rounded-full border border-[#222222]/12 bg-[#FFF7F2]/60 px-4 py-2.5 text-sm text-[#222222] placeholder-[#222222]/40 outline-none focus:border-[#E63946] focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="strip-datetime"
              className="flex items-center gap-1 pl-1 text-xs font-semibold text-[#222222]/70"
            >
              <Calendar size={11} className="text-[#E63946]" />
              Date & Time stamp
            </label>
            <input
              id="strip-datetime"
              type="text"
              maxLength={32}
              value={customization.dateTime}
              onChange={(e) => updateField('dateTime', e.target.value)}
              className="w-full rounded-full border border-[#222222]/12 bg-[#FFF7F2]/60 px-4 py-2.5 font-mono text-xs text-[#222222] outline-none focus:border-[#E63946] focus:bg-white"
            />
          </div>
        </section>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onPrintTwoCopies}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-6 py-4 text-base font-semibold text-white shadow-[0_8px_22px_rgba(230,57,70,0.3)] transition hover:brightness-105 active:scale-[0.98]"
        >
          <Printer size={19} />
          <span>Print two copies</span>
        </button>
      </div>
    </main>
  );
}
