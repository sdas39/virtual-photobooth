'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  FlipHorizontal2,
  Heart,
  RefreshCw,
  WifiOff,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import type { FilterId } from '@/types/photobooth';
import { FILTERS, getFilterConfig } from '@/lib/filters';
import { playCountdownBeep, playShutterSound } from '@/lib/sound';
import { FloatingHearts } from './FloatingHearts';

const POSE_PROMPTS = [
  'Look at each other',
  'Bring your heads together',
  'Blow a flying kiss',
  'Goofy faces / Big smile',
];

interface DualCameraBoothProps {
  role: 'host' | 'guest';
  hostName: string;
  guestName: string;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  cameraError: string | null;
  onRetryCamera: () => void;
  connectionStatus: 'connected' | 'reconnecting' | 'disconnected';
  connectionSlow?: boolean;
  onRetryConnection?: () => void;
  onRemoteVideoReady?: () => void;
  activeFilter: FilterId;
  onSelectFilter: (filter: FilterId) => void;
  sequenceStartAt: number | null;
  onTriggerStartSequence: () => void;
  onLocalShotCaptured: (shotIndex: number, dataUrl: string) => void;
  isDeveloping: boolean;
  localVideoRefOut?: React.MutableRefObject<HTMLVideoElement | null>;
  remoteVideoRefOut?: React.MutableRefObject<HTMLVideoElement | null>;
}

export function DualCameraBooth({
  role,
  hostName,
  guestName,
  localStream,
  remoteStream,
  cameraError,
  onRetryCamera,
  connectionStatus,
  connectionSlow = false,
  onRetryConnection,
  onRemoteVideoReady,
  activeFilter,
  onSelectFilter,
  sequenceStartAt,
  onTriggerStartSequence,
  onLocalShotCaptured,
  isDeveloping,
  localVideoRefOut,
  remoteVideoRefOut,
}: DualCameraBoothProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [shotIndex, setShotIndex] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showFlash, setShowFlash] = useState(false);

  const filterCfg = getFilterConfig(activeFilter);

  // Bind streams to video elements without resetting srcObject on re-renders
  useEffect(() => {
    const el = localVideoRef.current;
    if (localVideoRefOut) localVideoRefOut.current = el;
    if (el && localStream) {
      if (el.srcObject !== localStream) {
        el.srcObject = localStream;
      }
      el.play().catch(() => {});
    }
  }, [localStream, localVideoRefOut]);

  useEffect(() => {
    const el = remoteVideoRef.current;
    if (remoteVideoRefOut) remoteVideoRefOut.current = el;
    if (!remoteStream) {
      setRemoteVideoReady(false);
      return;
    }
    if (el) {
      if (el.srcObject !== remoteStream) {
        el.srcObject = remoteStream;
      }
      el.play().catch(() => {});
    }
  }, [remoteStream, remoteVideoRefOut]);

  const captureLocalFrame = useCallback((): string => {
    const video = localVideoRef.current;
    const canvas = document.createElement('canvas');
    const vw = video?.videoWidth || 720;
    const vh = video?.videoHeight || 960;
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d');
    if (ctx && video && video.readyState >= 2) {
      ctx.save();
      if (mirrored) {
        ctx.translate(vw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, vw, vh);
      ctx.restore();
    } else if (ctx) {
      ctx.fillStyle = '#FFE8EC';
      ctx.fillRect(0, 0, vw, vh);
    }
    return canvas.toDataURL('image/jpeg', 0.88);
  }, [mirrored]);

  // Automated 4-shot synchronized sequence
  useEffect(() => {
    if (!sequenceStartAt) {
      setShotIndex(null);
      setCountdown(null);
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const runShot = (idx: number) => {
      if (cancelled || idx >= 4) return;
      setShotIndex(idx);

      // Pose prompt pause (1.4s), then 3-2-1 countdown (1s each)
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setCountdown(3);
          playCountdownBeep(false);
        }, 1200)
      );
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setCountdown(2);
          playCountdownBeep(false);
        }, 2200)
      );
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setCountdown(1);
          playCountdownBeep(true);
        }, 3200)
      );
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setCountdown(null);
          setShowFlash(true);
          playShutterSound();
          const dataUrl = captureLocalFrame();
          onLocalShotCaptured(idx, dataUrl);

          timers.push(
            setTimeout(() => {
              if (!cancelled) setShowFlash(false);
            }, 430)
          );

          if (idx < 3) {
            timers.push(setTimeout(() => runShot(idx + 1), 950));
          } else {
            setShotIndex(null);
          }
        }, 4200)
      );
    };

    const initialDelay = Math.max(0, sequenceStartAt - Date.now());
    timers.push(setTimeout(() => runShot(0), initialDelay));

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [sequenceStartAt, captureLocalFrame, onLocalShotCaptured]);

  const isRunning = shotIndex !== null || isDeveloping;

  const topFeed = {
    name: hostName || 'Partner 1',
    isLocal: role === 'host',
    videoRef: role === 'host' ? localVideoRef : remoteVideoRef,
    hasStream: role === 'host' ? !!localStream : !!remoteStream,
  };

  const bottomFeed = {
    name: guestName || 'Partner 2',
    isLocal: role === 'guest',
    videoRef: role === 'guest' ? localVideoRef : remoteVideoRef,
    hasStream: role === 'guest' ? !!localStream : !!remoteStream,
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between bg-[#FFF7F2] px-4 py-4 sm:py-6">
      {/* Shutter flash overlay */}
      {showFlash && (
        <div className="animate-shutter-flash pointer-events-none fixed inset-0 z-50 bg-white" />
      )}

      {/* Top status bar */}
      <header className="relative z-20 flex w-full max-w-md items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#E63946] animate-pulse" />
          <span
            className="text-base font-bold text-[#222222]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Virtual Photobooth
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMirrored((m) => !m)}
          title="Flip / mirror your camera"
          className="flex items-center gap-1.5 rounded-full border border-[#222222]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#222222] shadow-sm transition hover:bg-[#FFE8EC]"
        >
          <FlipHorizontal2 size={14} className="text-[#E63946]" />
          <span>{mirrored ? 'Mirrored' : 'Normal'}</span>
        </button>
      </header>

      {/* Reconnecting banner: only show "Reconnecting to your partner..." if DataConnection is not open */}
      {(connectionStatus !== 'connected' || (connectionSlow && !remoteVideoReady)) && (
        <div className="relative z-20 mb-2 flex w-full max-w-md items-center justify-between gap-2 rounded-full bg-[#222222] px-4 py-2 text-xs font-medium text-white shadow">
          <div className="flex items-center gap-2">
            <WifiOff size={14} className="shrink-0 text-[#FF6B81] animate-pulse" />
            <span>
              {connectionStatus !== 'connected'
                ? 'Reconnecting to your partner...'
                : 'Partner video taking a moment...'}
            </span>
          </div>
          {onRetryConnection && (
            <button
              type="button"
              onClick={onRetryConnection}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E63946] px-3 py-1 text-[11px] font-semibold text-white transition hover:brightness-110 active:scale-95"
            >
              <RefreshCw size={11} />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Camera permission denial banner */}
      {cameraError && (
        <div className="relative z-20 mb-2 flex w-full max-w-md flex-col gap-2 rounded-2xl border border-[#E63946]/30 bg-[#FFE8EC] p-3.5 text-xs text-[#222222]">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-[#E63946]" />
            <div>
              <p className="font-semibold">Camera access needed</p>
              <p className="mt-0.5 text-[#222222]/75">{cameraError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryCamera}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E63946] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <RefreshCw size={12} />
            <span>Try camera again</span>
          </button>
        </div>
      )}

      {/* Stacked vertical split-screen */}
      <section className="relative z-10 flex w-full max-w-md flex-1 flex-col gap-2.5">
        <div className="relative flex flex-1 flex-col gap-2.5 overflow-hidden rounded-[28px] border-2 border-[#222222]/10 bg-[#222222] p-2 shadow-[0_14px_38px_rgba(34,34,34,0.12)]">
          <FloatingHearts className="pointer-events-none absolute inset-0 z-20" density="subtle" />

          {[topFeed, bottomFeed].map((feed, i) => (
            <div
              key={i}
              className="relative flex-1 overflow-hidden rounded-[20px] bg-[#1D1B1C] min-h-[190px]"
            >
              {/* Apply CSS filter on wrapper container (not directly on <video>) to prevent mobile GPU black screens */}
              <div
                className="h-full w-full"
                style={{
                  filter: filterCfg.cssFilter,
                  willChange: 'filter',
                  transform: 'translateZ(0)',
                }}
              >
                <video
                  ref={feed.videoRef}
                  autoPlay
                  playsInline
                  muted={feed.isLocal}
                  onLoadedMetadata={() => {
                    if (!feed.isLocal) {
                      setRemoteVideoReady(true);
                      onRemoteVideoReady?.();
                    }
                  }}
                  onPlaying={() => {
                    if (!feed.isLocal) {
                      setRemoteVideoReady(true);
                      onRemoteVideoReady?.();
                    }
                  }}
                  className="h-full w-full object-cover"
                  style={{
                    transform:
                      feed.isLocal && mirrored ? 'scaleX(-1)' : 'scaleX(1)',
                  }}
                />
              </div>
              {filterCfg.tintColor && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: filterCfg.tintColor }}
                />
              )}

              {!(feed.isLocal ? feed.hasStream : feed.hasStream || remoteVideoReady) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70">
                  <Camera size={24} className="animate-pulse text-[#FF6B81]" />
                  <span className="text-xs font-medium">
                    {feed.isLocal
                      ? 'Starting your camera...'
                      : `Connecting ${feed.name}'s camera...`}
                  </span>
                </div>
              )}

              {/* Corner name tag */}
              <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                <Heart size={11} className="fill-[#FF6B81] text-[#FF6B81]" />
                <span>{feed.name}</span>
              </div>
            </div>
          ))}

          {/* Pose prompt & 3-2-1 countdown overlay */}
          {shotIndex !== null && (
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/25 px-4 text-center backdrop-blur-[1px]">
              <div className="mb-3 rounded-full bg-white/95 px-4 py-1.5 text-xs font-bold tracking-wide text-[#E63946] uppercase shadow">
                Shot {shotIndex + 1} of 4
              </div>
              <p
                className="max-w-xs rounded-2xl bg-[#222222]/85 px-5 py-2.5 text-lg font-semibold text-white shadow-lg"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {POSE_PROMPTS[shotIndex]}
              </p>
              {countdown !== null && (
                <div className="mt-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#E63946] text-4xl font-bold text-white shadow-[0_0_30px_rgba(230,57,70,0.7)]">
                  {countdown}
                </div>
              )}
            </div>
          )}

          {isDeveloping && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[#222222]/80 text-white backdrop-blur-sm">
              <Sparkles className="h-8 w-8 animate-spin text-[#FF6B81]" />
              <p className="text-sm font-semibold">Developing your 4-photo strip...</p>
            </div>
          )}
        </div>

        {/* Quick filter selector strip */}
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto py-1 no-scrollbar">
          {FILTERS.map((f) => {
            const selected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                disabled={isRunning}
                onClick={() => onSelectFilter(f.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
                  selected
                    ? 'bg-[#222222] text-white shadow-sm'
                    : 'border border-[#222222]/10 bg-white/85 text-[#222222]/80 hover:bg-white'
                } disabled:opacity-60`}
              >
                <span
                  className={`h-3 w-3 rounded-full border border-black/15 ${f.swatchClass}`}
                />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>

        {/* Primary Start photo button */}
        <button
          type="button"
          disabled={isRunning}
          onClick={onTriggerStartSequence}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E63946] to-[#FF6B81] px-6 py-4 text-base font-semibold text-white shadow-[0_8px_22px_rgba(230,57,70,0.3)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Camera size={19} />
          <span>{isRunning ? 'Pose for the camera...' : 'Start photo'}</span>
        </button>
      </section>
    </main>
  );
}
