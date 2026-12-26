import React, { useState, useEffect, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence, useDragControls, useMotionValue } from 'framer-motion';
import {
  Folder,
  FileText,
  Terminal,
  Mail,
  Trash2,
  HardDrive,
  Sparkles,
  Volume2,
  VolumeX,
  Tv,
  Maximize2,
  Minus,
  X,
  Clock,
  Layers,
  Wrench,
  Disc3,
  ExternalLink,
  ChevronDown,
  Gamepad2,
  Moon,
  Sun,
} from 'lucide-react';

// Web Audio API Retro Sound Generator (No external files needed)
class RetroAudio {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.8;

  constructor() {}

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
  }

  public hapticPulse() {
    // Hardware system motor vibration (mobile/tablet) + low-end tactile motor click
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(18);
      } catch {}
    }
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(52, this.ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.14 * Math.max(0.2, this.volume), this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.045);
    } catch {}
  }

  public click() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.08 * this.volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.04);
    } catch {}
  }

  public windowOpen() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.09);
    } catch {}
  }

  public windowClose() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(280, this.ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.07);
    } catch {}
  }

  public error() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.setValueAtTime(140, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.18);
    } catch {}
  }
}

export const retroAudio = new RetroAudio();
export const MAC_MENUBAR_HEIGHT = 40;

// Retro Macintosh Top Menu Bar
export function MacMenuBar({
  onOpenWindow,
  crtEnabled,
  onToggleCrt,
  soundEnabled,
  onToggleSound,
  dark,
  onToggleTheme,
  animeEnabled,
  onToggleAnime,
  lowLatency,
  onToggleLowLatency,
  eightBit,
  onToggleEightBit,
  bezelEnabled,
  onToggleBezel,
  bgmPlaying,
  onToggleBgm,
  onEnterRoom,
  tvChannelCode,
  tvPlaying,
  tvMuted,
  onToggleTvPlay,
  onPrevTvChannel,
  onNextTvChannel,
  onToggleTvMute,
  sentinelStatus,
}: {
  onOpenWindow: (id: string) => void;
  crtEnabled: boolean;
  onToggleCrt: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  animeEnabled?: boolean;
  onToggleAnime?: () => void;
  lowLatency?: boolean;
  onToggleLowLatency?: () => void;
  eightBit?: boolean;
  onToggleEightBit?: () => void;
  bezelEnabled?: boolean;
  onToggleBezel?: () => void;
  bgmPlaying?: boolean;
  onToggleBgm?: () => void;
  onEnterRoom?: () => void;
  tvChannelCode?: string;
  tvPlaying?: boolean;
  tvMuted?: boolean;
  onToggleTvPlay?: () => void;
  onPrevTvChannel?: () => void;
  onNextTvChannel?: () => void;
  onToggleTvMute?: () => void;
  sentinelStatus?: { roomOk: boolean; osOk: boolean; backendOk: boolean };
}) {
  const [time, setTime] = useState<string>('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedHours = (hours % 12 || 12).toString().padStart(2, '0');
      setTime(`${formattedHours}:${minutes} ${ampm}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const [startOpen, setStartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const allApps = [
    { id: 'work', label: 'Works', sub: 'Projects & case studies', badge: '📁', color: 'from-amber-400/20 to-orange-500/20 text-amber-300 border-amber-300/25' },
    { id: 'experience', label: 'Experience', sub: 'Roles & collaborations', badge: '💼', color: 'from-emerald-400/20 to-teal-500/20 text-emerald-300 border-emerald-300/25' },
    { id: 'skills', label: 'Skills', sub: 'Tools & disciplines', badge: '✦', color: 'from-sky-400/20 to-indigo-500/20 text-sky-300 border-sky-300/25' },
    { id: 'about', label: 'About', sub: 'The person behind the work', badge: '👤', color: 'from-violet-400/20 to-purple-500/20 text-violet-300 border-violet-300/25' },
    { id: 'contact', label: 'Connect', sub: 'Start a conversation', badge: '✉', color: 'from-cyan-400/20 to-blue-500/20 text-cyan-300 border-cyan-300/25' },
    { id: 'games', label: 'Games', sub: 'Take a break from work', badge: '🎮', color: 'from-rose-400/20 to-pink-500/20 text-rose-300 border-rose-300/25' },
    { id: 'project-modal', label: 'Brief', sub: 'Discuss a project scope', badge: '✨', color: 'from-lime-300/20 to-emerald-400/20 text-[#d8ee57] border-[#d8ee57]/30' },
    { id: 'disclaimer', label: 'Notice', sub: 'Parody & fair-use details', badge: '⚖', color: 'from-amber-300/20 to-yellow-500/20 text-amber-200 border-amber-200/25' },
    { id: 'trash', label: 'Trash', sub: 'Discarded drafts', badge: '🗑', color: 'from-slate-400/20 to-slate-500/20 text-slate-300 border-white/15' },
  ];

  const filteredApps = searchQuery.trim()
    ? allApps.filter((a) => a.label.toLowerCase().includes(searchQuery.trim().toLowerCase()) || a.sub.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : allApps;

  const shortTime = (time || '12:37').replace(/\s*(AM|PM)$/i, '');

  return (
    <>
      {/* Top-Left Minimal Acid-Lime Sparkle Mark (no Portfolio OS label) */}
      <div className="pointer-events-none absolute top-2.5 left-3 z-30 flex items-center select-none">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#dff472] text-[13px] font-bold text-[#0c0f1d] shadow-[0_4px_14px_rgba(216,238,87,0.3)]">
          ✦
        </div>
      </div>

      {/* Top-Center Cosmic Glass Clock Pill */}
      <div className="pointer-events-none absolute top-2.5 left-1/2 z-30 -translate-x-1/2 select-none">
        <div className="rounded-full border border-white/15 bg-[#14172b]/75 px-4 py-1 text-[12px] font-semibold tracking-wide text-white shadow-[0_8px_24px_rgba(3,5,16,0.45)] backdrop-blur-2xl tabular-nums">
          {shortTime}
        </div>
      </div>

      {/* Top-Right Cosmic Glass Status Pill */}
      <div className="pointer-events-auto absolute top-2.5 right-2.5 z-30 flex items-center gap-1 rounded-full border border-white/12 bg-[#14172b]/65 px-2 py-1 text-slate-200 shadow-[0_8px_24px_rgba(3,5,16,0.45)] backdrop-blur-2xl select-none">
        <button
          type="button"
          onClick={() => {
            retroAudio.click();
            onToggleCrt();
          }}
          title="Toggle Screen Effect"
          className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors cursor-pointer ${
            crtEnabled ? 'bg-[#dff472]/15 text-[#dff472]' : 'hover:bg-white/10 text-slate-300'
          }`}
        >
          <Tv size={12} />
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleSound();
            retroAudio.click();
          }}
          title="Toggle Audio"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
        </button>
        {onEnterRoom && (
          <button
            type="button"
            onClick={() => {
              retroAudio.windowClose();
              onEnterRoom();
            }}
            title="Back to 3D Room"
            className="rounded-full border border-white/12 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#dff472] hover:text-[#0b0e1c] transition-colors cursor-pointer"
          >
            Room
          </button>
        )}
      </div>

      {/* Floating Start Menu Cosmic Glass Launcher with smooth fade-in / fade-out */}
      <AnimatePresence>
      {startOpen && (
        <motion.div
          key="start-apps-launcher"
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.975 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-16 left-1/2 z-40 w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-[24px] border border-white/16 bg-[#14172d]/90 p-4 sm:p-5 text-slate-100 shadow-[0_28px_72px_rgba(3,5,16,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl select-none"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-sub text-[11px] uppercase tracking-[0.14em] text-[#cdd8ec]">Launcher / 01</div>
              <div className="text-[20px] font-bold tracking-tight text-white leading-tight">All apps</div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5">
              <span className="text-[12px] text-[#cdd8ec]">⌕</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps"
                className="w-32 sm:w-40 bg-transparent text-[12px] font-medium text-white placeholder:text-[#b7c4dc] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 @[480px]:grid-cols-[1.2fr_0.95fr] gap-3">
            {/* Left Column: Rich Stacked App List */}
            <div className="no-scrollbar flex max-h-[240px] flex-col gap-1 overflow-y-auto pr-0.5">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    retroAudio.windowOpen();
                    onOpenWindow(app.id);
                    setStartOpen(false);
                  }}
                  className="group flex items-center justify-between gap-2.5 rounded-2xl border border-transparent px-2.5 py-2 text-left transition-all duration-200 hover:border-white/14 hover:bg-white/[0.08] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${app.color} text-[14px]`}>
                      {app.badge}
                    </span>
                    <div className="min-w-0 leading-snug">
                      <div className="truncate text-[13.5px] font-semibold text-white">{app.label}</div>
                      <div className="font-sub truncate text-[12px] text-[#cdd8ec]">{app.sub}</div>
                    </div>
                  </div>
                  <span className="text-[14px] text-[#cdd8ec] transition-colors group-hover:text-[#dff472]">›</span>
                </button>
              ))}
            </div>

            {/* Right Column: Weather + Mail + Games */}
            <div className="hidden @[480px]:flex flex-col gap-2.5">
              <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-indigo-200/25 bg-gradient-to-br from-[#37467c]/75 via-[#2a3362]/80 to-[#1f264e]/90 p-3.5 text-white shadow-inner">
                <div className="font-sub flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-indigo-100">
                  <span>Chennai</span>
                  <span className="text-[14px]">☼</span>
                </div>
                <div className="my-1 text-[30px] font-semibold leading-none tracking-tight tabular-nums">80°</div>
                <div className="font-sub text-[12px] text-indigo-100/90">72°/86° · Sunny</div>
              </div>

              <button
                type="button"
                onClick={() => {
                  retroAudio.windowOpen();
                  onOpenWindow('contact');
                  setStartOpen(false);
                }}
                className="flex flex-col gap-0.5 rounded-2xl border border-white/12 bg-white/[0.06] p-3 text-left transition-all hover:border-white/24 hover:bg-white/[0.1] cursor-pointer"
              >
                <div className="flex items-center justify-between text-[13px] font-semibold text-white">
                  <span>Mail</span>
                  <span className="text-[#dff472]">✉</span>
                </div>
                <span className="font-sub text-[12px] text-[#cdd8ec]">Start a conversation</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  retroAudio.windowOpen();
                  onOpenWindow('games');
                  setStartOpen(false);
                }}
                className="flex flex-col gap-0.5 rounded-2xl border border-white/12 bg-white/[0.06] p-3 text-left transition-all hover:border-white/24 hover:bg-white/[0.1] cursor-pointer"
              >
                <div className="flex items-center justify-between text-[13px] font-semibold text-white">
                  <span>Games</span>
                  <span className="text-sky-300">🎮</span>
                </div>
                <span className="font-sub text-[12px] text-[#cdd8ec]">Take a break from work</span>
              </button>
            </div>
          </div>

          <div className="font-sub mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-2.5 text-[11px] uppercase tracking-[0.12em] text-[#cdd8ec]">
            <span className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  !sentinelStatus || (sentinelStatus.roomOk && sentinelStatus.osOk && sentinelStatus.backendOk)
                    ? 'bg-emerald-400'
                    : 'bg-amber-400'
                }`}
              />
              <span>
                {!sentinelStatus || (sentinelStatus.roomOk && sentinelStatus.osOk) ? '2/2 Guardians OK' : 'Guarding'}
              </span>
            </span>
            <span>{String(allApps.length).padStart(2, '0')} Apps · {!sentinelStatus || sentinelStatus.backendOk ? 'Edge OK' : 'Offline'}</span>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Bottom Floating Tri-Pill Bar (Left Music, Center Dock, Right Quick Actions) */}
      <div className="mac-safe-bottom pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-40 flex items-center justify-between gap-2 select-none">
        {/* Bottom-Left Live Room TV Control Pill — Dark Cosmic Glass */}
        <div className="pointer-events-auto hidden @[640px]:flex items-center gap-1.5 rounded-full border border-white/12 bg-[#14172b]/72 px-2.5 py-1.5 text-slate-100 shadow-[0_10px_28px_rgba(3,5,16,0.5)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-semibold text-white tabular-nums">
            {(tvChannelCode || 'CH-01').replace('CH-', '')}
          </div>
          <div className="leading-tight pr-0.5 min-w-[44px]">
            <div className="text-[10px] font-semibold text-white whitespace-nowrap">
              {tvChannelCode || 'CH-01'}
            </div>
            <div className="text-[9px] text-slate-400 whitespace-nowrap">
              {tvPlaying ? (tvMuted ? 'Muted' : 'Playing') : 'Paused'}
            </div>
          </div>
          {onPrevTvChannel && (
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                onPrevTvChannel();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/12 text-[10px] font-bold text-slate-300 cursor-pointer transition-colors"
              title="Previous TV Channel"
            >
              ‹
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              if (onToggleTvPlay) {
                onToggleTvPlay();
              } else if (onToggleBgm) {
                onToggleBgm();
              }
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/12 hover:bg-white/20 text-[10px] font-bold text-white cursor-pointer transition-colors"
            title={tvPlaying ? 'Pause TV Video' : 'Play TV Video'}
          >
            {tvPlaying ?? bgmPlaying ? '❚❚' : '▶'}
          </button>
          {onNextTvChannel && (
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                onNextTvChannel();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/12 text-[10px] font-bold text-slate-300 cursor-pointer transition-colors"
              title="Next TV Channel"
            >
              ›
            </button>
          )}
          {onToggleTvMute && (
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                onToggleTvMute();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/12 text-[10px] text-slate-300 cursor-pointer transition-colors"
              title={tvMuted ? 'Unmute TV Audio' : 'Mute TV Audio'}
            >
              {tvMuted ? '🔇' : '🔊'}
            </button>
          )}
        </div>

        {/* Bottom-Center Main Cosmic Glass Dock Pill */}
        <div className="pointer-events-auto mx-auto flex items-center gap-1.5 rounded-full border border-white/12 bg-[#14172b]/75 px-2.5 py-1.5 text-slate-200 shadow-[0_12px_32px_rgba(3,5,16,0.55)] backdrop-blur-2xl">
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setStartOpen((v) => !v);
            }}
            title="All apps"
            className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all cursor-pointer ${
              startOpen
                ? 'border-[#dff472]/50 bg-[#dff472]/18 text-[#dff472]'
                : 'border-transparent hover:bg-white/10 text-slate-200'
            }`}
          >
            <span className="grid grid-cols-2 gap-[2px]">
              <span className={`h-[6px] w-[6px] rounded-[2px] border ${startOpen ? 'border-[#dff472]' : 'border-current'}`} />
              <span className={`h-[6px] w-[6px] rounded-[2px] border ${startOpen ? 'border-[#dff472]' : 'border-current'}`} />
              <span className={`h-[6px] w-[6px] rounded-[2px] border ${startOpen ? 'border-[#dff472]' : 'border-current'}`} />
              <span className={`h-[6px] w-[6px] rounded-[2px] border ${startOpen ? 'border-[#dff472]' : 'border-current'}`} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              setStartOpen(true);
            }}
            className="flex h-8 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-medium text-slate-300 hover:bg-white/[0.12] hover:text-white transition-colors cursor-pointer"
          >
            <span>⌕</span>
            <span className="hidden @[480px]:inline pr-3">Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setStartOpen(false);
              onOpenWindow('work');
            }}
            title="Works"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-amber-300 hover:bg-white/10 text-[14px] cursor-pointer transition-colors"
          >
            📁
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setStartOpen(false);
              onOpenWindow('experience');
            }}
            title="Experience"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-sky-300 hover:bg-white/10 text-[14px] cursor-pointer transition-colors"
          >
            💼
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setStartOpen(false);
              onOpenWindow('games');
            }}
            title="Games"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-violet-300 hover:bg-white/10 text-[14px] cursor-pointer transition-colors"
          >
            🎮
          </button>
        </div>

        {/* Bottom-Right Quick Action Pill — Dark Cosmic Glass */}
        <div className="pointer-events-auto hidden @[640px]:flex items-center gap-1 rounded-full border border-white/12 bg-[#14172b]/72 px-2 py-1.5 text-slate-200 shadow-[0_10px_28px_rgba(3,5,16,0.5)] backdrop-blur-2xl">
          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setStartOpen(false);
              onOpenWindow('project-modal');
            }}
            title="Project Brief"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#dff472] hover:bg-white/10 text-[13px] cursor-pointer transition-colors"
          >
            ✦
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setStartOpen(false);
              onOpenWindow('contact');
            }}
            title="Connect"
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-200 hover:bg-white/10 text-[13px] cursor-pointer transition-colors"
          >
            ✉
          </button>
        </div>
      </div>
    </>
  );
}

// Retro Desktop Icon with Bouncy Physics
export function DesktopIcon({
  id,
  title,
  icon,
  onClick,
  isSelected,
}: {
  id: string;
  title: string;
  icon: 'folder' | 'document' | 'terminal' | 'mail' | 'trash' | 'harddrive' | 'sparkles' | 'games';
  onClick: () => void;
  isSelected?: boolean;
}) {
  const getIcon = () => {
    switch (icon) {
      case 'folder':
        return <Folder size={44} strokeWidth={1.85} className="fill-[#ffea88] text-[#111111]" />;
      case 'document':
        return <FileText size={44} strokeWidth={1.85} className="fill-[#f5f5f5] text-[#111111]" />;
      case 'terminal':
        return <Terminal size={44} strokeWidth={1.85} className="fill-[#222222] text-[#78ff88]" />;
      case 'mail':
        return <Mail size={44} strokeWidth={1.85} className="fill-[#d4e4ff] text-[#111111]" />;
      case 'trash':
        return <Trash2 size={44} strokeWidth={1.85} className="fill-[#e8e8e8] text-[#111111]" />;
      case 'harddrive':
        return <HardDrive size={44} strokeWidth={1.85} className="fill-[#c8c8c8] text-[#111111]" />;
      case 'sparkles':
        return <Sparkles size={44} strokeWidth={1.85} className="fill-[#d8ee57] text-[#111111]" />;
      case 'games':
        return <Gamepad2 size={44} strokeWidth={1.85} className="fill-[#ff7a59] text-[#111111]" />;
      default:
        return <Folder size={44} strokeWidth={1.85} className="fill-[#ffea88] text-[#111111]" />;
    }
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      dragElastic={0.05}
      onClick={() => {
        retroAudio.click();
        onClick();
      }}
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
      className="group flex h-[84px] w-[96px] sm:h-[92px] sm:w-[120px] max-w-full flex-col items-center justify-center p-1 text-center select-none cursor-grab active:cursor-grabbing focus:outline-none"
    >
      <div className="relative mb-1.5 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border border-white/80 bg-white/70 shadow-[0_8px_20px_rgba(15,23,42,0.12)] backdrop-blur-md transition-all group-hover:-translate-y-0.5 group-hover:bg-white/90">
        {getIcon()}
      </div>
      <span
        className={`max-w-full truncate rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold leading-tight whitespace-nowrap backdrop-blur-md transition-colors ${
          isSelected
            ? 'bg-blue-500/20 text-blue-950 ring-1 ring-blue-500/40'
            : 'bg-white/72 text-slate-900 shadow-sm group-hover:bg-white/95'
        }`}
      >
        {title}
      </span>
    </motion.div>
  );
}

// Bouncy Retro Macintosh Window with Dynamic Adaptive Mobile Positioning
// Bouncy Retro Macintosh Window with Authentic Freehand Drag
export function MacWindow({
  id,
  title,
  isOpen,
  onClose,
  zIndex,
  onFocus,
  defaultPos = { x: 40, y: 50 },
  defaultSize = { width: 720, height: 520 },
  children,
}: {
  id: string;
  title: string;
  isOpen: boolean;
  onClose: () => void;
  zIndex: number;
  onFocus: () => void;
  defaultPos?: { x: number; y: number };
  defaultSize?: { width: number | string; height: number | string };
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const dragControls = useDragControls();
  const winRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  const [viewport, setViewport] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });

  useEffect(() => {
    const updateSize = () => {
      const parent = winRef.current?.parentElement;
      if (parent && parent.clientWidth > 0 && parent.clientHeight > 0) {
        setViewport({ width: parent.clientWidth, height: parent.clientHeight });
      } else {
        setViewport({ width: window.innerWidth, height: window.innerHeight });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (winRef.current?.parentElement) {
      ro.observe(winRef.current.parentElement);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [isOpen]);

  // Reset residual drag transform cleanly whenever maximize state or viewport changes
  useEffect(() => {
    if (maximized || viewport.width < 640 || viewport.height < 520) {
      dragX.set(0);
      dragY.set(0);
    }
  }, [maximized, viewport.width, viewport.height, dragX, dragY]);

  const topSafe = 44;
  const bottomDockSafe = 68;
  const isCompact = viewport.width < 640;
  const isShort = viewport.height < 520;
  const numDefaultWidth = typeof defaultSize.width === 'number' ? defaultSize.width : 720;
  const numDefaultHeight = typeof defaultSize.height === 'number' ? defaultSize.height : 520;

  const usableHeight = Math.max(160, viewport.height - topSafe - bottomDockSafe);
  const responsiveWidth = isCompact
    ? Math.max(240, viewport.width - 12)
    : Math.min(numDefaultWidth, Math.max(280, viewport.width - 24));
  const responsiveHeight = isCompact || isShort
    ? Math.max(180, usableHeight - 8)
    : Math.min(numDefaultHeight, Math.max(220, usableHeight - 16));

  const initialX = isCompact
    ? 6
    : Math.max(8, Math.min(defaultPos.x, viewport.width - responsiveWidth - 8));
  const initialY = isCompact || isShort
    ? topSafe
    : Math.max(topSafe, Math.min(defaultPos.y, viewport.height - bottomDockSafe - responsiveHeight - 4));

  const isMaxActive = maximized;

  return (
    <AnimatePresence>
    {isOpen && (
    <motion.div
      key={`os-win-${id}`}
      data-os-window={id}
      ref={winRef}
      drag={!isCompact && !isShort && !isMaxActive}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={{
        left: -initialX + 4,
        right: Math.max(0, viewport.width - initialX - 120),
        top: -initialY + topSafe,
        bottom: Math.max(topSafe, viewport.height - initialY - bottomDockSafe - 36),
      }}
      onMouseDown={onFocus}
      onTouchStart={onFocus}
      initial={{ scale: 0.965, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.975, opacity: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      style={{
        zIndex,
        x: dragX,
        y: dragY,
        position: 'absolute',
        left: isMaxActive ? 8 : initialX,
        right: isMaxActive ? 8 : undefined,
        top: isMaxActive ? topSafe : initialY,
        bottom: isMaxActive && !collapsed ? bottomDockSafe : undefined,
        width: isMaxActive ? 'calc(100% - 16px)' : responsiveWidth,
        height: collapsed ? 'auto' : isMaxActive ? `calc(100% - ${topSafe + bottomDockSafe}px)` : responsiveHeight,
        maxWidth: isMaxActive ? 'calc(100% - 16px)' : isCompact ? 'calc(100% - 8px)' : 'calc(100% - 12px)',
        maxHeight: `calc(100% - ${topSafe + bottomDockSafe}px)`,
        touchAction: isCompact || isShort ? 'pan-y' : 'auto',
      }}
      className="flex flex-col rounded-[22px] border border-white/13 bg-[#12152a]/82 text-slate-100 mac-window-frame overflow-hidden select-text shadow-[0_28px_72px_rgba(3,5,16,0.62),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl transition-shadow duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      {/* Portfolio OS Dark Cosmic Glass Title Bar */}
      <div
        className={`flex h-10 shrink-0 items-center justify-between gap-2 border-b border-white/8 bg-white/[0.025] px-4 select-none ${
          !isCompact && !isShort && !isMaxActive ? 'cursor-move' : ''
        }`}
        onPointerDown={(e) => {
          onFocus();
          if (!isCompact && !isShort && !isMaxActive) {
            dragControls.start(e);
          }
        }}
        onDoubleClick={() => {
          dragX.set(0);
          dragY.set(0);
          setMaximized((m) => !m);
        }}
      >
        {/* Clean Left-Aligned Satoshi Title */}
        <div className="flex flex-1 min-w-0 items-center gap-2 overflow-hidden pointer-events-none">
          <span className="max-w-full truncate text-[11px] sm:text-[12px] font-medium tracking-tight text-slate-200">
            {title}
          </span>
        </div>

        {/* Right subtle circular glass window controls */}
        <div className="flex items-center gap-1.5 shrink-0 text-slate-400">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              retroAudio.click();
              setCollapsed((c) => !c);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <Minus size={11} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              retroAudio.click();
              dragX.set(0);
              dragY.set(0);
              setMaximized((m) => !m);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <Maximize2 size={10} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              retroAudio.windowClose();
              onClose();
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] hover:bg-rose-500 hover:text-white cursor-pointer"
          >
            <X size={11} strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* Window Body with Bouncy Spring Scroll - Pure Native Interaction, Never Drags Window */}
      {!collapsed && (
        <div
          className={`mac-window-body flex-1 min-h-0 overflow-y-auto overflow-x-hidden mac-scrollbar bg-transparent p-3.5 sm:p-6 ${
            isMaxActive && !isCompact && !isShort ? 'pb-16 sm:pb-16' : 'pb-6 sm:pb-8'
          } text-slate-200 overscroll-contain select-text cursor-auto`}
        >
          {children}
        </div>
      )}
    </motion.div>
    )}
    </AnimatePresence>
  );
}

// CRT Screen Effects (AWGE Aesthetic)
export function CrtOverlay({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <>
      <div className="crt-scanlines pointer-events-none opacity-30" />
      <div className="crt-vignette pointer-events-none opacity-30" />
    </>
  );
}

// 80s/90s Retro Anime Slam Dunk Background Animated Loop with 8-Bit Pixelation & Macintosh Dotted Overlay
export function SlamDunkBackground({
  enabled = true,
  lowLatency = false,
  eightBit = true,
}: {
  enabled?: boolean;
  lowLatency?: boolean;
  eightBit?: boolean;
}) {
  if (!enabled) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none will-change-transform">
      {/* High-Performance Looping Video (Paused/Disabled in Low-Latency Eco Mode) */}
      {!lowLatency && (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          className={`absolute inset-0 w-full h-full object-cover opacity-30 sm:opacity-35 transition-opacity duration-500 will-change-transform ${
            eightBit ? 'retro-8bit-screen' : 'retro-anime-backdrop'
          }`}
          poster="https://media.tenor.com/5oVACB0JkrUAAAAe/hanamichi-sakuragi.png"
        >
          <source
            src="https://media.tenor.com/5oVACB0JkrUAAAPo/hanamichi-sakuragi.mp4"
            type="video/mp4"
          />
          <source
            src="https://media.tenor.com/5oVACB0JkrUAAAPs/hanamichi-sakuragi.webm"
            type="video/webm"
          />
          <img
            src="https://media1.tenor.com/m/5oVACB0JkrUAAAAC/hanamichi-sakuragi.gif"
            alt="Slam Dunk 80s/90s Anime Loop"
            className={`absolute inset-0 w-full h-full object-cover opacity-35 ${
              eightBit ? 'retro-8bit-screen' : ''
            }`}
            loading="lazy"
          />
        </video>
      )}

      {/* 8-Bit Pixel Dither Matrix Texture */}
      {eightBit && (
        <>
          <div className="retro-8bit-dither absolute inset-0 w-full h-full opacity-60 pointer-events-none" />
          <div className="retro-8bit-scanlines absolute inset-0 w-full h-full opacity-35 pointer-events-none" />
        </>
      )}

      {/* Macintosh Dotted Micro-Grid Halftone Matrix Overlay (Butter-Smooth 0% Latency) */}
      <div className="mac-dotted-overlay absolute inset-0 w-full h-full opacity-70" />

      {/* Dark Macintosh Atmospheric Gradient for pristine text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1b2b35]/70 via-transparent to-[#101b22]/80" />
    </div>
  );
}

// Authentic Classic Macintosh CRT Monitor Chassis / Bezel System (Inspired by Areeb Ali's Physical Device Framing)
export function MacintoshBezelFrame({
  children,
  bezelEnabled = true,
  onToggleBezel,
  powerOn = true,
  onTogglePower,
  floppyInserted = false,
  onToggleFloppy,
}: {
  children: ReactNode;
  bezelEnabled?: boolean;
  onToggleBezel?: () => void;
  powerOn?: boolean;
  onTogglePower?: () => void;
  floppyInserted?: boolean;
  onToggleFloppy?: () => void;
}) {
  if (!bezelEnabled) {
    return <div className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden">{children}</div>;
  }

  return (
    <div className="fixed inset-0 h-[100dvh] w-[100dvw] bg-[#d9d5cb] border-[5px] sm:border-[10px] md:border-[14px] lg:border-[18px] border-[#b4afa2] shadow-[inset_0_2px_0_rgba(255,255,255,0.7),_inset_0_-3px_0_rgba(0,0,0,0.35)] flex flex-col select-none overflow-hidden transition-all duration-300">
      {/* Top Chassis Ventilation Slats & Recessed Handle */}
      <div className="shrink-0 h-5 sm:h-6 md:h-7 px-2 sm:px-6 flex items-center justify-between bg-[#d9d5cb] border-b border-[#c4bfae]">
        {/* Top Cooling Grille / Slats */}
        <div className="flex items-center gap-1 opacity-70">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-1 sm:h-1.5 w-4 sm:w-8 md:w-10 rounded-full bg-[#a8a396] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
          ))}
        </div>

        {/* Recessed Handle Indent */}
        <div className="h-1.5 sm:h-2 w-20 sm:w-36 md:w-44 rounded-full bg-[#9e998b] shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)] border-t border-[#c4bfae]" />

        {/* Right Cooling Grille */}
        <div className="flex items-center gap-1 opacity-70">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-1 sm:h-1.5 w-4 sm:w-8 md:w-10 rounded-full bg-[#a8a396] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
          ))}
        </div>
      </div>

      {/* CRT Screen Bezel Aperture - Fills 100% of Screen Edge-to-Edge */}
      <div className="flex-1 w-full relative overflow-hidden rounded-xs sm:rounded-md md:rounded-lg border-2 sm:border-4 md:border-[5px] border-[#36383b] bg-black shadow-[inset_0_4px_16px_rgba(0,0,0,0.95)]">
        {/* Subtle CRT Glass Glare / Vignette Corner Depth */}
        <div className="pointer-events-none absolute inset-0 z-35 rounded-xs sm:rounded-md md:rounded-lg shadow-[inset_0_0_20px_rgba(0,0,0,0.85)]" />

        {/* HarisOS Desktop Content Container with CRT Power-On / Power-Off Collapse Animation */}
        <motion.div
          animate={
            powerOn
              ? { scaleY: 1, scaleX: 1, opacity: 1, filter: 'brightness(1)' }
              : { scaleY: 0.008, scaleX: 0.12, opacity: 0, filter: 'brightness(2.5)' }
          }
          transition={{ duration: powerOn ? 0.35 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-full w-full overflow-hidden origin-center"
        >
          {children}
        </motion.div>

        {/* Powered-Off CRT Screen Overlay */}
        {!powerOn && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#06080a] p-6 text-center font-mono">
            <div className="mb-4 h-1 w-16 rounded-full bg-white/10" />
            <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-white/60">
              Macintosh Power OFF
            </p>
            {onTogglePower && (
              <button
                type="button"
                onClick={() => {
                  retroAudio.windowOpen();
                  onTogglePower();
                }}
                className="mt-4 rounded border-2 border-[#d8ee57] bg-[#d8ee57] px-4 py-2 text-xs font-bold text-black shadow-[3px_3px_0px_#000] hover:bg-white cursor-pointer"
              >
                ⏻ Power ON Macintosh
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Chassis Chin: Apple Rainbow Logo, Macintosh Haris badge, Floppy Slot, Power LED */}
      <div className="shrink-0 h-8 sm:h-9 md:h-11 px-2.5 sm:px-6 flex items-center justify-between bg-[#d9d5cb] border-t border-[#c5c1b5] font-mono select-none">
        {/* Vintage Rainbow Apple Logo & Macintosh Haris typography */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Classic 6-Color Retro Apple Emblem */}
          <div className="flex h-3.5 sm:h-4 md:h-5 w-3 sm:w-3.5 md:w-4 flex-col overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#61bb46]" />
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#fdb827]" />
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#f5821f]" />
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#e03a3e]" />
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#963d97]" />
            <div className="h-[2px] sm:h-[2.6px] md:h-[3.3px] bg-[#009ddc]" />
          </div>

          {/* Embossed Macintosh Title */}
          <div className="flex flex-col leading-none">
            <span className="font-serif text-[11px] sm:text-xs md:text-sm font-bold tracking-tight text-[#423f39] drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
              Macintosh <span className="font-sans font-semibold">Haris</span>
            </span>
            <span className="text-[7px] sm:text-[7.5px] md:text-[8px] font-bold uppercase tracking-widest text-[#736f65] hidden sm:block">
              System 7.5 · 16MHz Edition
            </span>
          </div>
        </div>

        {/* Interactive Molded Floppy Drive Slot (Classic 1.44MB SuperDrive) */}
        <button
          type="button"
          onClick={() => {
            retroAudio.windowOpen();
            onToggleFloppy?.();
          }}
          title={floppyInserted ? 'Click to Eject 1.44MB Floppy Disk' : 'Click to Insert 1.44MB Floppy Disk'}
          className="hidden md:flex items-center gap-2 rounded border border-[#8a8577] bg-[#a8a396] px-2 sm:px-2.5 py-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)] hover:bg-[#9c978a] active:translate-y-px cursor-pointer"
        >
          <div className="relative h-1.5 w-20 sm:w-24 md:w-28 rounded-xs bg-[#242628] shadow-[inset_0_1px_2px_#000] overflow-hidden">
            {floppyInserted && (
              <motion.div
                initial={{ x: -30 }}
                animate={{ x: 0 }}
                className="h-full w-full bg-[#2b59c3]"
              />
            )}
          </div>
          <div
            className={`h-2 w-2 rounded-xs border border-[#555] shadow-xs ${
              floppyInserted ? 'bg-[#39e658]' : 'bg-[#807b6e]'
            }`}
          />
          <span className="text-[7.5px] sm:text-[8.5px] font-bold uppercase tracking-wider text-[#38352e]">
            {floppyInserted ? 'EJECT FD' : '1.44MB FD'}
          </span>
        </button>

        {/* Status & Power Indicators */}
        <div className="flex items-center gap-2 sm:gap-3.5 text-[9px] sm:text-[10px] font-bold text-[#444]">
          {/* Interactive Power Switch + Green CRT Power Phosphor LED */}
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              onTogglePower?.();
            }}
            title="Toggle Macintosh Power ON / OFF"
            className="flex items-center gap-1 sm:gap-1.5 rounded border border-[#8a8577] bg-[#cfcbbf] px-1.5 py-0.5 hover:bg-[#c0bcb0] active:translate-y-px cursor-pointer"
          >
            <span
              className={`h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full border transition-all ${
                powerOn
                  ? 'bg-[#39e658] border-[#238a36] shadow-[0_0_6px_#39e658] animate-pulse'
                  : 'bg-[#402222] border-[#221111]'
              }`}
            />
            <span className="text-[#3c3933] text-[8.5px] sm:text-[9.5px] drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
              {powerOn ? 'PWR ON' : 'PWR OFF'}
            </span>
          </button>

          {/* Bezel Toggle */}
          {onToggleBezel && (
            <button
              type="button"
              onClick={onToggleBezel}
              className="mac-button hidden md:inline-flex rounded border border-[#8a8577] bg-[#cfcbbf] px-2 py-0.5 text-[9px] font-bold text-[#333] hover:bg-[#222] hover:text-white cursor-pointer"
              title="Toggle Bezel Frame / Borderless"
            >
              Borderless [⤢]
            </button>
          )}

          {/* Speaker Grille Dots */}
          <div className="hidden lg:grid grid-cols-4 gap-1 opacity-60">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-1 w-1 rounded-full bg-[#6a665a] shadow-[inset_0_0.5px_1px_rgba(0,0,0,0.8)]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Tactile Rotary Volume Knob with Haptic Motor Vibration on every step
 */
export function VolumeKnob({
  value,
  onChange,
  compact = false,
}: {
  value: number;
  onChange: (next: number) => void;
  compact?: boolean;
}) {
  const [vibrating, setVibrating] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const dragStartVal = useRef<number>(value);

  const triggerStep = (nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal / 5) * 5));
    if (clamped === value) return;
    retroAudio.setVolume(clamped / 100);
    retroAudio.hapticPulse();
    setVibrating(true);
    window.setTimeout(() => setVibrating(false), 90);
    onChange(clamped);
  };

  const angle = -135 + (value / 100) * 270;

  return (
    <div
      className={`flex shrink-0 items-center gap-1.5 rounded-full border border-slate-900/10 bg-white/75 px-2 py-0.5 select-none shadow-sm ${
        vibrating ? 'translate-x-[1px] -translate-y-[1px]' : ''
      } transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      title="Drag Knob, Scroll, or Click -/+ to Adjust Volume"
    >
      <button
        type="button"
        onClick={() => triggerStep(value - 10)}
        className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/6 text-[11px] font-bold text-slate-800 hover:bg-slate-900/12 cursor-pointer transition-colors"
        aria-label="Decrease volume"
      >
        −
      </button>

      <div
        role="slider"
        aria-label="Volume Knob"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragStartY.current = e.clientY;
          dragStartVal.current = value;
        }}
        onPointerMove={(e) => {
          if (dragStartY.current === null) return;
          const dy = dragStartY.current - e.clientY;
          triggerStep(dragStartVal.current + dy * 0.8);
        }}
        onPointerUp={() => {
          dragStartY.current = null;
        }}
        onWheel={(e) => {
          e.preventDefault();
          triggerStep(value + (e.deltaY < 0 ? 10 : -10));
        }}
        className={`relative flex items-center justify-center rounded-full border border-slate-900/15 bg-slate-900 cursor-ns-resize touch-none shadow-inner ${
          compact ? 'h-5 w-5' : 'h-6 w-6'
        }`}
      >
        <div
          style={{ transform: `rotate(${angle}deg)` }}
          className="relative h-full w-full transition-transform duration-75"
        >
          <span className="absolute left-1/2 top-0.5 h-2 w-0.5 -translate-x-1/2 rounded-full bg-[#d8ee57]" />
        </div>
      </div>

      <button
        type="button"
        onClick={() => triggerStep(value + 10)}
        className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/6 text-[11px] font-bold text-slate-800 hover:bg-slate-900/12 cursor-pointer transition-colors"
        aria-label="Increase volume"
      >
        +
      </button>

      <span className="min-w-[28px] text-center text-[10px] font-semibold text-slate-800 tabular-nums">
        {value}%
      </span>
    </div>
  );
}
