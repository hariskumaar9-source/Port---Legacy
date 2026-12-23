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

  const menus = [
    {
      id: 'apple',
      label: 'H.',
      items: [
        { label: 'About HarisOS', action: () => onOpenWindow('about') },
        { label: 'Selected Work', action: () => onOpenWindow('work') },
        { label: 'Work Experience', action: () => onOpenWindow('experience') },
        { label: 'Toolkit & Skills', action: () => onOpenWindow('skills') },
        { label: 'Contact Desk', action: () => onOpenWindow('contact') },
        { label: 'Discuss Project Brief', action: () => onOpenWindow('project-modal') },
        { label: 'HarisOS Arcade (Dino & Snakes)', action: () => onOpenWindow('games') },
        { label: 'Parody & Fair-Use Disclaimer', action: () => onOpenWindow('disclaimer') },
      ],
    },
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'Open Work Showcase', action: () => onOpenWindow('work') },
        { label: 'Open Experience Log', action: () => onOpenWindow('experience') },
        { label: 'Open Contact Desk', action: () => onOpenWindow('contact') },
        { label: 'View Resume Info', action: () => onOpenWindow('about') },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: bgmPlaying ? '✓ 🎵 Kanye - Stronger (8-Bit BGM: ON)' : '🎵 Kanye - Stronger (8-Bit BGM: OFF)', action: () => onToggleBgm && onToggleBgm() },
        { label: bezelEnabled ? '✓ Vintage Mac Monitor Bezel (ON)' : '🖥 Vintage Mac Monitor Bezel (OFF)', action: () => onToggleBezel && onToggleBezel() },
        { label: eightBit ? '✓ 8-Bit Retro Anime Shader (ON)' : '👾 8-Bit Retro Anime Shader (OFF)', action: () => onToggleEightBit && onToggleEightBit() },
        { label: lowLatency ? '✓ Zero-Latency Eco Mode (ACTIVE)' : '⚡ Zero-Latency Eco Mode (Fast)', action: () => onToggleLowLatency && onToggleLowLatency() },
        { label: animeEnabled ? '✓ 80s Slam Dunk Anime Loop (ON)' : '80s Slam Dunk Anime Loop (OFF)', action: () => onToggleAnime && onToggleAnime() },
        { label: crtEnabled ? '✓ CRT Scanlines (ON)' : 'CRT Scanlines (OFF)', action: onToggleCrt },
        { label: soundEnabled ? '✓ System Audio (ON)' : 'System Audio (OFF)', action: onToggleSound },
        { label: '✓ OLED Black Mode (ALWAYS ON)', action: () => {} },
      ],
    },
    {
      id: 'special',
      label: 'Special',
      items: [
        { label: bgmPlaying ? '✓ Pause 8-Bit "Stronger" (Kanye West)' : '▶ Play 8-Bit "Stronger" (Kanye West)', action: () => onToggleBgm && onToggleBgm() },
        { label: 'Clean Up Desktop', action: () => { window.location.hash = '#top'; } },
        { label: 'Restart HarisOS', action: () => window.location.reload() },
        { label: 'Empty Trash', action: () => onOpenWindow('trash') },
      ],
    },
  ];

  return (
    <div className="mac-safe-px absolute top-0 left-0 right-0 z-40 flex h-10 items-center justify-between gap-1 border-b-2 border-black bg-[#f0f0f0] sm:px-3.5 font-mono text-[12px] text-black shadow-sm select-none dark:border-[#27272a] dark:bg-black dark:text-[#f4f4f5]">
      <div className="flex min-w-0 flex-1 items-center gap-0.5 sm:gap-1.5 overflow-hidden">
        {menus.map((menu) => (
          <div key={menu.id} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setActiveMenu(activeMenu === menu.id ? null : menu.id);
              }}
              onMouseEnter={() => {
                if (activeMenu) setActiveMenu(menu.id);
              }}
              className={`px-1.5 sm:px-2 py-1 transition-colors cursor-pointer leading-none ${
                menu.id === 'apple' ? 'font-black tracking-tight text-[13px]' : 'font-semibold text-[11px] sm:text-[12px]'
              } ${
                activeMenu === menu.id
                  ? 'bg-black text-white dark:bg-[#d8ee57] dark:text-black'
                  : 'hover:bg-black hover:text-white dark:hover:bg-[#d8ee57] dark:hover:text-black'
              }`}
            >
              {menu.label}
            </button>
            {activeMenu === menu.id && (
              <div
                className="absolute left-0 top-full mt-0.5 z-50 min-w-[220px] sm:min-w-[240px] max-w-[90vw] max-h-[65dvh] overflow-y-auto mac-scrollbar border-2 border-black bg-[#f5f5f5] py-1 shadow-[4px_4px_0px_#000000] dark:border-[#3f3f46] dark:bg-[#09090b] dark:shadow-[4px_4px_0px_rgba(216,238,87,0.25)]"
                onMouseLeave={() => setActiveMenu(null)}
              >
                {menu.items.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      retroAudio.click();
                      item.action();
                      setActiveMenu(null);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-[11px] font-semibold text-black hover:bg-black hover:text-white cursor-pointer dark:text-[#f4f4f5] dark:hover:bg-[#d8ee57] dark:hover:text-black"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="hidden items-center gap-2 pl-3 text-[11px] font-semibold text-black/85 @[1120px]:flex whitespace-nowrap truncate dark:text-[#a1a1aa]">
          <span className="font-bold text-black dark:text-white">Haris Kumaar</span>
          <span>/</span>
          <span className="truncate">AI-Integrated UX &amp; Product Design</span>
        </div>
      </div>

      {/* Right controls - fully responsive & compact on mobile */}
      <div className="flex items-center gap-1 sm:gap-1.5 font-mono text-[10px] sm:text-[11px] whitespace-nowrap shrink-0">

        {onEnterRoom && (
          <button
            type="button"
            onClick={() => {
              retroAudio.windowClose();
              onEnterRoom();
            }}
            title="Step Back into 3D Anti-Design Room"
            className="hidden @[480px]:inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-sm border border-[#d8ee57] bg-[#d8ee57] px-2 text-[10px] font-bold leading-none text-black hover:bg-black hover:text-[#d8ee57] cursor-pointer"
          >
            <span>↩</span>
            <span className="hidden @[620px]:inline">3D Room</span>
          </button>
        )}

        {/* Low-Latency Eco Mode Toggle */}
        {onToggleLowLatency && (
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              onToggleLowLatency();
            }}
            title="Toggle Low-Latency Eco Mode (For Low-Spec Devices)"
            className={`hidden @[760px]:inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-sm border px-2 text-[10px] font-bold leading-none cursor-pointer ${
              lowLatency
                ? 'border-[#d8ee57] bg-[#d8ee57] text-black'
                : 'border-[#3f3f46] bg-[#09090b] text-[#f4f4f5] hover:border-[#d8ee57] hover:text-[#d8ee57]'
            }`}
          >
            <span>⚡ {lowLatency ? 'Eco ON' : 'Eco'}</span>
          </button>
        )}

        {onToggleAnime && (
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              onToggleAnime();
            }}
            title="Toggle 80s Retro Anime (Slam Dunk) Background Loop"
            className={`flex items-center gap-1 rounded-sm border border-black px-1.5 sm:px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
              animeEnabled ? 'bg-black text-[#d8ee57]' : 'bg-[#e0e0e0] text-black hover:bg-black hover:text-white'
            }`}
          >
            <span>🏀</span>
            <span className="hidden sm:inline">Slam Dunk</span>
          </button>
        )}

        {onToggleEightBit && animeEnabled && (
          <button
            type="button"
            onClick={() => {
              retroAudio.click();
              onToggleEightBit();
            }}
            title="Toggle 8-Bit Retro Pixelated Anime Shader"
            className={`flex items-center gap-1 rounded-sm border border-black px-1.5 sm:px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
              eightBit ? 'bg-black text-[#d8ee57]' : 'bg-[#e0e0e0] text-black hover:bg-black hover:text-white'
            }`}
          >
            <span>👾</span>
            <span className="hidden sm:inline">8-Bit</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            retroAudio.click();
            onToggleCrt();
          }}
          title="Toggle CRT Screen Tube Effect"
          className={`inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-sm border px-2 text-[10px] font-bold leading-none cursor-pointer ${
            crtEnabled
              ? 'border-[#d8ee57] bg-[#d8ee57] text-black'
              : 'border-[#3f3f46] bg-[#09090b] text-[#f4f4f5] hover:border-[#d8ee57] hover:text-[#d8ee57]'
          }`}
        >
          <Tv size={11} className="shrink-0" />
          <span className="hidden @[680px]:inline">CRT {crtEnabled ? 'ON' : 'OFF'}</span>
          <span className="@[680px]:hidden">CRT</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onToggleSound();
            retroAudio.click();
          }}
          title="Toggle Vintage Macintosh Audio"
          className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-sm border border-[#3f3f46] bg-[#09090b] px-2 text-[10px] font-bold leading-none text-[#f4f4f5] hover:bg-[#d8ee57] hover:text-black cursor-pointer"
        >
          {soundEnabled ? <Volume2 size={11} className="shrink-0" /> : <VolumeX size={11} className="shrink-0" />}
          <span className="hidden @[720px]:inline">{soundEnabled ? 'SFX ON' : 'SFX OFF'}</span>
        </button>

        <div className="inline-flex h-7 shrink-0 items-center justify-center font-bold text-[10px] @[640px]:text-[11px] leading-none text-[#f4f4f5] pl-0.5">
          <span className="@[640px]:hidden">{(time || '12:00 PM').replace(/\s*(AM|PM)$/i, '')}</span>
          <span className="hidden @[640px]:inline">{time || '12:00 PM'}</span>
        </div>
      </div>
    </div>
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
      className="group flex h-[82px] w-[104px] sm:h-[88px] sm:w-[132px] max-w-full flex-col items-center justify-center p-1 text-center select-none cursor-grab active:cursor-grabbing focus:outline-none"
    >
      <div className="relative mb-1 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded transition-transform group-hover:-translate-y-0.5 filter drop-shadow-[2px_2px_0px_rgba(0,0,0,0.7)]">
        {getIcon()}
      </div>
      <span
        className={`max-w-full truncate sm:max-w-none sm:overflow-visible px-1.5 sm:px-2 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap border-2 border-black dark:border-[#3f3f46] ${
          isSelected
            ? 'bg-black text-[#d8ee57] shadow-[2px_2px_0px_#000000] dark:border-[#d8ee57] dark:shadow-[2px_2px_0px_rgba(216,238,87,0.3)]'
            : 'bg-white text-black shadow-[2px_2px_0px_rgba(0,0,0,0.85)] group-hover:bg-black group-hover:text-white dark:bg-black dark:text-[#f4f4f5] dark:group-hover:bg-[#d8ee57] dark:group-hover:text-black'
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

  if (!isOpen) return null;

  const menuBarH = MAC_MENUBAR_HEIGHT;
  const isCompact = viewport.width < 640;
  const isShort = viewport.height < 520;
  const numDefaultWidth = typeof defaultSize.width === 'number' ? defaultSize.width : 720;
  const numDefaultHeight = typeof defaultSize.height === 'number' ? defaultSize.height : 520;

  const usableHeight = Math.max(160, viewport.height - menuBarH);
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
    ? menuBarH + 4
    : Math.max(menuBarH + 4, Math.min(defaultPos.y, viewport.height - responsiveHeight - 8));

  const isMaxActive = maximized;

  return (
    <motion.div
      ref={winRef}
      drag={!isCompact && !isShort && !isMaxActive}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={{
        left: -initialX + 4,
        right: Math.max(0, viewport.width - initialX - 120),
        top: -initialY + menuBarH,
        bottom: Math.max(menuBarH, viewport.height - initialY - 44),
      }}
      onMouseDown={onFocus}
      onTouchStart={onFocus}
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{
        type: 'spring',
        stiffness: 420,
        damping: 30,
      }}
      style={{
        zIndex,
        x: dragX,
        y: dragY,
        position: 'absolute',
        left: isMaxActive ? 0 : initialX,
        right: isMaxActive ? 0 : undefined,
        top: isMaxActive ? menuBarH : initialY,
        bottom: isMaxActive && !collapsed ? 0 : undefined,
        width: isMaxActive ? '100%' : responsiveWidth,
        height: collapsed ? 'auto' : isMaxActive ? `calc(100% - ${menuBarH}px)` : responsiveHeight,
        maxWidth: isMaxActive ? '100%' : isCompact ? 'calc(100% - 8px)' : 'calc(100% - 12px)',
        maxHeight: `calc(100% - ${menuBarH}px)`,
        touchAction: isCompact || isShort ? 'pan-y' : 'auto',
      }}
      className={`flex flex-col border-2 border-black bg-[#ededed] text-black mac-window-frame overflow-hidden select-text rounded-none dark:border-[#27272a] dark:bg-[#000000] dark:text-[#e4e4e7] ${
        isMaxActive ? 'border-x-0 border-b-0 border-t-0 shadow-none' : 'shadow-[4px_4px_0px_#000000] sm:shadow-[6px_6px_0px_#000000] dark:shadow-[6px_6px_0px_#141418]'
      }`}
    >
      {/* Macintosh Pinstripe Title Bar - ONLY dragging this handle moves the window */}
      <div
        className={`flex h-8 shrink-0 items-center justify-between gap-1.5 border-b-2 border-black bg-[#e2e2e2] px-2 select-none dark:border-[#27272a] dark:bg-[#0d0d10] ${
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
        {/* Close Button (Classic Square) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            retroAudio.windowClose();
            onClose();
          }}
          title="Close Window"
          aria-label={`Close ${title}`}
          className="flex h-4 w-4 shrink-0 items-center justify-center border-2 border-black bg-white shadow-[1px_1px_0px_#000000] hover:bg-black hover:text-white active:translate-y-px cursor-pointer dark:border-[#3f3f46] dark:bg-[#18181b] dark:text-[#e4e4e7] dark:shadow-none dark:hover:bg-[#d8ee57] dark:hover:text-black"
        >
          <X size={10} strokeWidth={3} />
        </button>

        {/* Pinstripe with Title Box */}
        <div className="relative flex flex-1 min-w-0 items-center justify-center h-full overflow-hidden pointer-events-none">
          <div className="absolute inset-x-0 h-3.5 mac-pinstripes" />
          <span className="relative z-10 max-w-full truncate bg-[#e2e2e2] px-2 sm:px-3 font-mono text-[11px] sm:text-[12px] font-bold leading-tight text-black border-x-2 border-black/50 dark:bg-[#0d0d10] dark:text-[#f4f4f5] dark:border-[#27272a]">
            {title}
          </span>
        </div>

        {/* Window controls: collapse and zoom */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              retroAudio.click();
              setCollapsed((c) => !c);
            }}
            title={collapsed ? 'Expand Window' : 'Collapse Window'}
            aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
            className="flex h-4 w-4 items-center justify-center border-2 border-black bg-white shadow-[1px_1px_0px_#000000] hover:bg-black hover:text-white active:translate-y-px cursor-pointer dark:border-[#3f3f46] dark:bg-[#18181b] dark:text-[#e4e4e7] dark:shadow-none dark:hover:bg-[#d8ee57] dark:hover:text-black"
          >
            <Minus size={10} strokeWidth={3} />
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
            title={isMaxActive ? 'Restore Window' : 'Zoom / Maximize'}
            aria-label={isMaxActive ? `Restore ${title}` : `Maximize ${title}`}
            className="flex h-4 w-4 items-center justify-center border-2 border-black bg-white shadow-[1px_1px_0px_#000000] hover:bg-black hover:text-white active:translate-y-px cursor-pointer dark:border-[#3f3f46] dark:bg-[#18181b] dark:text-[#e4e4e7] dark:shadow-none dark:hover:bg-[#d8ee57] dark:hover:text-black"
          >
            <Maximize2 size={10} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Window Body with Bouncy Spring Scroll - Pure Native Interaction, Never Drags Window */}
      {!collapsed && (
        <div
          className={`mac-window-body flex-1 min-h-0 overflow-y-auto overflow-x-hidden mac-scrollbar bg-[#ffffff] p-3.5 sm:p-6 ${
            isMaxActive && !isCompact && !isShort ? 'pb-16 sm:pb-16' : 'pb-6 sm:pb-8'
          } text-[#111111] overscroll-contain select-text cursor-auto dark:bg-[#000000] dark:text-[#d4d4d8]`}
        >
          {children}
        </div>
      )}
    </motion.div>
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
      className={`flex shrink-0 items-center gap-1 rounded-full border border-black bg-[#f4f4f0] px-1.5 py-0.5 select-none ${
        vibrating ? 'translate-x-[1px] -translate-y-[1px]' : ''
      } transition-transform`}
      title="Drag Knob, Scroll, or Click -/+ to Adjust Volume (Haptic Motor)"
    >
      <button
        type="button"
        onClick={() => triggerStep(value - 10)}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-black bg-white text-[10px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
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
        className={`relative flex items-center justify-center rounded-full border-2 border-black bg-[#222428] shadow-[1px_1px_0px_#000] cursor-ns-resize touch-none ${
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
        className="flex h-4 w-4 items-center justify-center rounded-full border border-black bg-white text-[10px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
        aria-label="Increase volume"
      >
        +
      </button>

      <span className="min-w-[26px] text-center font-mono text-[9px] font-bold text-black">
        {value}%
      </span>
    </div>
  );
}
