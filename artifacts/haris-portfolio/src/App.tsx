import React, { type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { toolRegistry, type ToolItem } from '@/components/tool-icons';
import { ProjectDiscussionModal } from '@/components/project-modal';
import { CaseStudyModal, caseStudiesData, type CaseStudy } from '@/components/case-study-modal';
import { RetroGamesArcade } from '@/components/retro-games';
import {
  MacintoshRoom3D,
  TV_CHANNELS,
  type CrtScreenBounds,
  type RoomAction,
} from '@/components/macintosh-room-3d';
import {
  MacMenuBar,
  MacWindow,
  CrtOverlay,
  SlamDunkBackground,
  MacintoshBezelFrame,
  VolumeKnob,
  retroAudio,
} from '@/components/retro-os';
import { kanyeStrongerPlayer } from '@/lib/kanye-stronger-8bit';
import { trackPortfolioActivity } from '@/lib/activity-tracker';
import {
  checkBackendHealthReadOnly,
  subscribeSiblingAgents,
  sweepOsWindowOverlaps,
  type SiblingTelemetry,
} from '@/lib/sibling-agents';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Github,
  HardDrive,
  Layers3,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  Minus,
  Moon,
  MousePointer2,
  Phone,
  ScanLine,
  Send,
  Sparkles,
  Sun,
  Tv,
  Volume2,
  VolumeX,
  Wrench,
  X,
  FileCode,
  Folder,
  Trash2,
  Info,
} from 'lucide-react';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

type Project = {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  tone: 'lime' | 'coral' | 'blue' | 'ink';
  meta: string;
  liveUrl?: string;
  userResearchUrl?: string;
  presentationUrl?: string;
};

const projects: Project[] = [
  {
    id: 'aula-dates',
    index: '00',
    eyebrow: 'Luxury E-Commerce · Full-Stack & DevOps Security',
    title: 'Aula Dates & Dry Fruits — Flagship Storefront',
    description:
      'End-to-end luxury e-commerce design, Shopify Liquid development (51-SKU catalog, 77 MB → 12.69 MB), and hardened DevOps security: CSP/HSTS headers, Razorpay HMAC webhook verification, rate-limited OTP portal, WhatsApp CRM sync, multi-engine SEO, and Playwright E2E CI checks.',
    tags: [
      'Design Systems & UI/UX',
      'Shopify Liquid',
      'Razorpay & OTP',
      'DevOps & Security',
      'Playwright E2E',
    ],
    tone: 'lime',
    meta: 'Design · Dev · DevOps · 12.69 MB',
    liveUrl: 'https://aulacart.com',
  },
  {
    id: 'vamvora',
    index: '01',
    eyebrow: 'Enterprise Cloud, Workspace & AI UX',
    title: 'Vamvora Technologies — Cloud & Workspace Platform',
    description:
      'Complete UX research, information architecture, and B2B website redesign ("Beyond Technology. Into Better Business.") unifying Google Workspace, Microsoft 365, Zoho Solutions, Cloud Management, and AI workflows for 500+ clients.',
    tags: ['B2B Cloud UX', 'Information Architecture', 'User Research', 'AI Workflows', 'Live Website'],
    tone: 'lime',
    meta: 'Live Product & Research · 2025–26',
    liveUrl: 'https://www.vamvoratech.com/',
    userResearchUrl: 'https://app.notion.com/p/Vamvora-Website-User-Research-cae3d306de9d4d6e86f6abc14a42e424?source=copy_link',
  },
  {
    id: 'simpliaxis',
    index: '02',
    eyebrow: 'AI-Assisted LMS UX Design',
    title: 'Simpliaxis Learning Dashboard',
    description:
      'Enterprise learning management platform designed to simplify certification learning through structured dashboards, personalized learning paths, and progress-driven UX.',
    tags: ['Responsive Dashboard Design', 'AI-Assisted UX Workflow', 'Usability Testing', 'Live Website'],
    tone: 'coral',
    meta: 'Live Product Experience · 2024–25',
    liveUrl: 'https://axis.simpliaxis.com/',
  },
  {
    id: 'solarix',
    index: '03',
    eyebrow: 'Renewable Energy Digital Platform',
    title: 'Solarix Systems — Solar EPC Platform',
    description:
      'MNRE & TANGEDCO-approved solar EPC platform ("Let The Sun Pay Your Bill") simplifying PM Surya Ghar ₹78,000 subsidy calculators, 3kW–500kW residential/commercial quotes, and solar adoption.',
    tags: ['Information Hierarchy', 'AI Content Strategy', 'User Research', 'Live Website'],
    tone: 'blue',
    meta: 'Live Marketing Website · 2024–26',
    liveUrl: 'https://www.solarixsystems.in/',
  },
  {
    id: 'sowbhagya',
    index: '04',
    eyebrow: 'Luxury Interior Experience Website',
    title: 'Sowbhagya Livora Interiors',
    description:
      'A luxury interior experience website crafted to showcase premium residential spaces through immersive storytelling, editorial-inspired layouts, and cinematic presentation.',
    tags: ['Editorial UI Design', 'Luxury Brand Direction', 'Visual Storytelling'],
    tone: 'ink',
    meta: 'Concept & Brand Experience · 2024',
  },
  {
    id: 'healora',
    index: '05',
    eyebrow: 'AI-Powered Pharmacy Ecosystem',
    title: 'Healora Healthcare Solutions',
    description:
      'AI-powered pharmacy and healthcare ecosystem designed to simplify digital medicine purchases, improve accessibility, and increase mobile conversion rates by 40%.',
    tags: ['eCommerce UX', 'Healthcare UX Design', 'Mobile App Design'],
    tone: 'lime',
    meta: 'Live Mobile & Web Experience · 2024',
  },
  {
    id: 'sulphyx-creatives',
    index: '06',
    eyebrow: 'Brand Design & Visual Identity',
    title: 'Sulphyx Creatives — Slow-Travel Brand Identity',
    description:
      'Complete slow-travel brand guidelines and October content pre-production deck ("Go slower. See more."), featuring Fraunces + Satoshi typography, ≥40% quiet-frame photography rules, and postcard/stamp motifs.',
    tags: ['Brand Design', 'Visual Identity', 'Editorial Typography', 'Content Direction'],
    tone: 'coral',
    meta: 'Brand Guidelines · 23-Page Deck',
    presentationUrl: '/presentations/sulphyx-brand-guidelines.pdf',
  },
  {
    id: 'velavan-co',
    index: '07',
    eyebrow: 'Brand Identity & Presentation Design',
    title: 'Velavan & Co — Brand Identity & BNI Deck',
    description:
      'Editorial brand identity and 10-page BNI 2026 presentation ("Protecting Buildings. Preserving Value.") for Tamil Nadu waterproofing specialists, featuring a 6-stage delivery roadmap and proof-led visual grids.',
    tags: ['Brand Identity', 'Presentation Design', 'Editorial Layout', 'Visual Storytelling'],
    tone: 'ink',
    meta: 'BNI Presentation · 10-Page Deck',
    presentationUrl: '/presentations/velavan-co-presentation.pdf',
  },
  {
    id: 'sunspot',
    index: '08',
    eyebrow: 'Brand Design & Accessibility Direction',
    title: 'Sunspot — Elder-First AI & Online Safety',
    description:
      'Dual-direction brand system and accessibility-first creative brief ("Awareness is armor") for a trilingual (EN/HI/GU) Duolingo-style platform teaching elders scam awareness and AI confidence.',
    tags: ['Brand Design', 'Accessibility UX', 'Trilingual Typography', 'Creative Direction'],
    tone: 'blue',
    meta: 'Creative Brief · Mobile & Web',
  },
  {
    id: 'avr-predictive-forum',
    index: '09',
    eyebrow: 'Astrology Academy, Admissions & Bilingual Blog',
    title: 'AVR Predictive Forum — Astrology Classes & Blog',
    description:
      'Tailored editorial blog and astrology class admission platform for Mr. AVR Sathish Kumar (AVRS System · 30+ years, 1,000+ students), unifying Tamil/English astrological articles with course enrollment.',
    tags: ['Editorial Blog UX', 'Course Admissions', 'Bilingual Content', 'Live Website'],
    tone: 'lime',
    meta: 'Live Academy & Blog · 2026',
    liveUrl: 'https://www.avrsathishkumar.in/',
  },
];

const capabilities = [
  { number: '01', title: 'Human-centred design', detail: 'A bias for the person using the thing, not the person presenting it.' },
  { number: '02', title: 'Research & sense-making', detail: 'Finding the useful signal in messy conversations, journeys, and data.' },
  { number: '03', title: 'Interaction & motion', detail: 'Making interfaces feel clear, responsive, and quietly alive.' },
];

const experience = [
  {
    period: 'July 2023 — Present',
    role: 'AI-Integrated UX Specialist',
    company: 'Freelance',
    place: 'Remote',
    detail: 'Designing websites, brand systems, and digital experiences for startups. Building UX flows, responsive interfaces, and prototypes with AI tools and Adobe Creative Suite.',
    mark: '01',
  },
  {
    period: 'December 2024 — June 2025',
    role: 'Product Designer',
    company: 'Simpliaxis Solutions Private Limited',
    place: 'Bengaluru, KA',
    detail: 'Reworked learning journeys through research, wireframes, and interactive Figma prototypes — improving platform engagement by 30%.',
    mark: '02',
  },
  {
    period: 'July 2023 — August 2024',
    role: 'Product Designer',
    company: 'Kanavulabs Private Limited',
    place: 'Erode, TN',
    detail: 'Made IoT and industrial product workflows more usable through systems thinking, Figma, and ProtoPie — reducing user errors by 25%.',
    mark: '03',
  },
];

function Home() {
  const dark = false;
  const [crtEnabled, setCrtEnabled] = useState(false);
  const [animeEnabled, setAnimeEnabled] = useState(false);
  const [lowLatency, setLowLatency] = useState(false);
  const [eightBit, setEightBit] = useState(true);
  const [bezelEnabled, setBezelEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'ai' | 'design' | 'research'>('all');
  const [copied, setCopied] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [selectedStudy, setSelectedStudy] = useState<CaseStudy | null>(null);
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);

  // Unified 3D Room + Macintosh Hardware State
  const [viewMode, setViewMode] = useState<'room' | 'os'>('room');
  const [loadProgress, setLoadProgress] = useState(0);
  const [isRoomLoaded, setIsRoomLoaded] = useState(false);

  useEffect(() => {
    if (loadProgress < 100) return undefined;
    const t = window.setTimeout(() => setIsRoomLoaded(true), 750);
    return () => window.clearTimeout(t);
  }, [loadProgress]);

  useEffect(() => {
    if (viewMode !== 'os') return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[role="dialog"]')) return;
        retroAudio.click();
        setViewMode('room');
      }
    };
    const onRightClick = (e: globalThis.MouseEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      retroAudio.click();
      setViewMode('room');
    };
    window.addEventListener('keydown', onEsc);
    window.addEventListener('contextmenu', onRightClick);
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('contextmenu', onRightClick);
    };
  }, [viewMode]);
  const [powerOn, setPowerOn] = useState(true);
  const [floppyInserted, setFloppyInserted] = useState(false);
  const [tvChannel, setTvChannel] = useState(0);
  const [tvMuted, setTvMuted] = useState(true);
  const [tvPaused, setTvPaused] = useState(false);
  const tvPausedRef = useRef(false);
  const tvMutedRef = useRef(true);
  const tvClickTimerRef = useRef<number | null>(null);
  useEffect(() => {
    tvPausedRef.current = tvPaused;
  }, [tvPaused]);
  useEffect(() => {
    tvMutedRef.current = tvMuted;
  }, [tvMuted]);
  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('haris-volume');
      return saved !== null ? Number(saved) : 80;
    } catch {
      return 80;
    }
  });
  const [crtBounds, setCrtBounds] = useState<CrtScreenBounds | null>(null);
  const [osReady, setOsReady] = useState(false);
  const [isFullscreenOs, setIsFullscreenOs] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 || window.innerHeight < 580 : false
  );
  // Level 10 Security: 5-minute guest session timeout (bypassed automatically for Owner via signed cookie)
  const [isOwnerSession, setIsOwnerSession] = useState(false);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(() =>
    typeof window !== 'undefined' ? Date.now() + 5 * 60 * 1000 : null
  );
  const [sessionExpired, setSessionExpired] = useState(false);
  const [sessionRemainingSec, setSessionRemainingSec] = useState<number>(300);
  const [reenteringSession, setReenteringSession] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const initSession = async () => {
      try {
        const res = await fetch('/api/session', { credentials: 'same-origin' });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data?.owner) {
          setIsOwnerSession(true);
          setSessionExpiresAt(null);
          setSessionExpired(false);
          setSessionRemainingSec(300);
        } else if (typeof data?.expiresAt === 'number') {
          setIsOwnerSession(false);
          setSessionExpiresAt(data.expiresAt);
          setSessionRemainingSec(Math.max(0, Math.ceil((data.expiresAt - Date.now()) / 1000)));
        }
      } catch {
        // Local dev fallback: keep 5-minute guest timer running client-side
      }
    };
    void initSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isOwnerSession || sessionExpired || sessionExpiresAt === null) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((sessionExpiresAt - Date.now()) / 1000));
      setSessionRemainingSec(rem);
      if (rem <= 0) {
        setSessionExpired(true);
        setViewMode('room');
        setIsModalOpen(false);
        setIsStudyModalOpen(false);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [isOwnerSession, sessionExpired, sessionExpiresAt]);

  const handleReenterSession = async () => {
    setReenteringSession(true);
    try {
      const res = await fetch('/api/session/refresh', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.owner) {
          setIsOwnerSession(true);
          setSessionExpiresAt(null);
        } else {
          const nextExp = typeof data?.expiresAt === 'number' ? data.expiresAt : Date.now() + 5 * 60 * 1000;
          setSessionExpiresAt(nextExp);
          setSessionRemainingSec(Math.max(0, Math.ceil((nextExp - Date.now()) / 1000)));
        }
      } else {
        const nextExp = Date.now() + 5 * 60 * 1000;
        setSessionExpiresAt(nextExp);
        setSessionRemainingSec(300);
      }
    } catch {
      const nextExp = Date.now() + 5 * 60 * 1000;
      setSessionExpiresAt(nextExp);
      setSessionRemainingSec(300);
    } finally {
      setSessionExpired(false);
      setViewMode('room');
      setReenteringSession(false);
    }
  };
  useEffect(() => {
    const updateViewportMode = () => {
      setIsFullscreenOs(window.innerWidth < 640 || window.innerHeight < 580);
    };
    updateViewportMode();
    window.addEventListener('resize', updateViewportMode);
    window.addEventListener('orientationchange', updateViewportMode);
    return () => {
      window.removeEventListener('resize', updateViewportMode);
      window.removeEventListener('orientationchange', updateViewportMode);
    };
  }, []);
  const tvOverlayRef = useRef<HTMLDivElement | null>(null);
  const tvIframeRef = useRef<HTMLIFrameElement | null>(null);

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    try {
      window.localStorage.setItem('haris-volume', String(nextVol));
    } catch {}
    if (nextVol === 0) {
      setTvMuted(true);
    } else if (tvMuted) {
      setTvMuted(false);
    }
    tvIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func: 'setVolume', args: [nextVol] }),
      '*'
    );
    showHardwareToast(`🎛 VOLUME: ${nextVol}% (HAPTIC MOTOR)`);
  };
  const [roomMenuOpen, setRoomMenuOpen] = useState(false);
  const [hardwareToast, setHardwareToast] = useState<string | null>(null);

  const showHardwareToast = (msg: string) => {
    setHardwareToast(msg);
    window.setTimeout(() => {
      setHardwareToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleTogglePower = () => {
    setPowerOn((prev) => {
      const next = !prev;
      showHardwareToast(next ? '⏻ MACINTOSH POWER ON — CRT WARMING UP' : '⏻ MACINTOSH POWER OFF');
      return next;
    });
  };

  const handleToggleFloppy = () => {
    setFloppyInserted((prev) => {
      const next = !prev;
      showHardwareToast(
        next ? '💾 FLOPPY MOUNTED: Haris_Works_1.44MB.dsk' : '⏏ FLOPPY EJECTED'
      );
      if (next) {
        setWindows((w) => ({ ...w, work: true }));
        bringToFront('work');
      }
      return next;
    });
  };

  const handlePrevChannel = () => {
    setTvMuted(false);
    setTvPaused(false);
    setTvChannel((prev) => {
      const next = (prev - 1 + TV_CHANNELS.length) % TV_CHANNELS.length;
      const ch = TV_CHANNELS[next];
      showHardwareToast(`📺 ${ch.code} · ${ch.title} (PREV)`);
      return next;
    });
  };

  const handleNextChannel = () => {
    setTvMuted(false);
    setTvPaused(false);
    setTvChannel((prev) => {
      const next = (prev + 1) % TV_CHANNELS.length;
      const ch = TV_CHANNELS[next];
      showHardwareToast(`📺 ${ch.code} · ${ch.title} (AUDIO ON)`);
      return next;
    });
  };

  // Auto-advance to the next TV music video when the current YouTube video ends (or errors)
  const lastAutoAdvanceRef = useRef<number>(0);
  useEffect(() => {
    const advanceToNextTrack = (reason: 'ended' | 'error') => {
      const now = Date.now();
      if (now - lastAutoAdvanceRef.current < 1500) return;
      lastAutoAdvanceRef.current = now;
      setTvPaused(false);
      setTvChannel((prev) => {
        const next = (prev + 1) % TV_CHANNELS.length;
        const ch = TV_CHANNELS[next];
        showHardwareToast(reason === 'error' ? `⏭ SKIPPING TO: ${ch.code}` : `⏭ NEXT TRACK: ${ch.code}`);
        return next;
      });
    };

    const onMessage = (e: MessageEvent) => {
      if (
        typeof e.data !== 'string' ||
        (!e.origin.includes('youtube.com') && !e.origin.includes('youtube-nocookie.com'))
      ) {
        return;
      }
      try {
        const parsed = JSON.parse(e.data);
        const stateCode =
          parsed?.event === 'onStateChange'
            ? parsed?.info
            : parsed?.event === 'infoDelivery' && typeof parsed?.info?.playerState === 'number'
            ? parsed.info.playerState
            : undefined;

        if (parsed?.event === 'onReady') {
          const win = tvIframeRef.current?.contentWindow;
          if (win) {
            win.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*');
            if (!tvPausedRef.current) {
              win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
            }
            if (!tvMutedRef.current) {
              win.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
            }
          }
        } else if (parsed?.event === 'onError') {
          advanceToNextTrack('error');
        } else if (stateCode === 0) {
          advanceToNextTrack('ended');
        } else if (stateCode === 2 && !tvPausedRef.current) {
          // Keep live TV rolling cleanly if YouTube momentarily stalls/pauses on load or channel switch
          tvIframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
            '*'
          );
        } else if (
          parsed?.event === 'infoDelivery' &&
          typeof parsed?.info?.duration === 'number' &&
          typeof parsed?.info?.currentTime === 'number' &&
          parsed.info.duration > 10 &&
          parsed.info.currentTime >= parsed.info.duration - 0.5 &&
          !tvPausedRef.current
        ) {
          advanceToNextTrack('ended');
        }
      } catch {}
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    const win = tvIframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({ event: 'command', func: tvMuted ? 'mute' : 'unMute', args: [] }),
      '*'
    );
  }, [tvMuted]);

  const handleToggleTvPlay = () => {
    setTvPaused((prev) => {
      const nextPaused = !prev;
      tvIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: nextPaused ? 'pauseVideo' : 'playVideo', args: [] }),
        '*'
      );
      showHardwareToast(nextPaused ? '⏸ TV & MUSIC PAUSED' : '▶ TV & MUSIC PLAYING');
      return nextPaused;
    });
  };

  const handleRoomAction = (action: RoomAction) => {
    if (action.type === 'toggle-power') {
      handleTogglePower();
    } else if (action.type === 'toggle-floppy') {
      handleToggleFloppy();
    } else if (action.type === 'next-channel') {
      handleNextChannel();
    } else if (action.type === 'prev-channel') {
      handlePrevChannel();
    } else if (action.type === 'toggle-tv-play') {
      handleToggleTvPlay();
    } else if (action.type === 'toggle-bgm') {
      setTvMuted((prev) => {
        const nextMuted = !prev;
        showHardwareToast(!nextMuted ? '🔊 9.1.6 DOLBY ATMOS: ON (16 CHANNELS)' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
        return nextMuted;
      });
    } else if (action.type === 'mouse-click') {
      showHardwareToast('🖱 MACINTOSH MOUSE CLICK // SYSTEM READY');
    } else if (action.type === 'enter-os') {
      setPowerOn(true);
      setViewMode('os');
      if (action.windowId) {
        openWindow(action.windowId);
      } else if (!Object.values(windows).some(Boolean)) {
        openWindow('work');
      }
    } else if (action.type === 'exit-os') {
      setViewMode('room');
    }
  };

  const openCaseStudy = (studyId: string) => {
    const found = caseStudiesData.find((s) => s.id === studyId);
    if (found) {
      setSelectedStudy(found);
      setIsStudyModalOpen(true);
    }
  };

  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setViewMode('os');
      setPowerOn(true);
      setWindows((prev) => ({ ...prev, games: true }));
      bringToFront('games');
      showHardwareToast('📡 OFFLINE — DINO RUNNER LAUNCHED!');
    };
    const handleOnline = () => {
      setIsOffline(false);
      showHardwareToast('🌐 CONNECTION RESTORED');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    const unsub = kanyeStrongerPlayer.subscribe((playing) => {
      setBgmPlaying(playing);
    });
    return () => unsub();
  }, []);

  type WindowState = {
    sysinfo: boolean;
    about: boolean;
    work: boolean;
    experience: boolean;
    skills: boolean;
    contact: boolean;
    trash: boolean;
    games: boolean;
    disclaimer: boolean;
  };

  // Sibling Sentinel telemetry + OS Sentinel live overlap sweep & read-only backend monitor
  const osRootRef = useRef<HTMLDivElement | null>(null);
  const [sentinelStatus, setSentinelStatus] = useState<SiblingTelemetry>({
    roomOk: true,
    osOk: true,
    backendOk: true,
    roomFixes: 0,
    osFixes: 0,
    blockedAttempts: 0,
    lastRoomCheck: 0,
    lastOsCheck: 0,
    lastBackendCheck: 0,
  });

  useEffect(() => {
    const unsub = subscribeSiblingAgents(setSentinelStatus);
    void checkBackendHealthReadOnly();
    const healthTimer = window.setInterval(() => {
      void checkBackendHealthReadOnly();
    }, 60_000);
    return () => {
      unsub();
      window.clearInterval(healthTimer);
    };
  }, []);

  useEffect(() => {
    if (viewMode !== 'os') return undefined;
    const runSweep = () => sweepOsWindowOverlaps(osRootRef.current);
    const t0 = window.setTimeout(runSweep, 220);
    const iv = window.setInterval(runSweep, 1600);
    window.addEventListener('resize', runSweep);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(iv);
      window.removeEventListener('resize', runSweep);
    };
  }, [viewMode]);

  // Clean landing state: visitors always start on the Portfolio OS Desktop ("Work, in focus." + Launcher)
  const [windows, setWindows] = useState<WindowState>({
    sysinfo: false,
    about: false,
    work: false,
    experience: false,
    skills: false,
    contact: false,
    trash: false,
    games: false,
    disclaimer: false,
  });

  const [topZ, setTopZ] = useState(12);
  const [zIndices, setZIndices] = useState<Record<string, number>>({
    sysinfo: 11,
    about: 12,
    work: 10,
    experience: 10,
    skills: 10,
    contact: 10,
    trash: 10,
    games: 13,
    disclaimer: 14,
  });

  const bringToFront = (id: string) => {
    setTopZ((prev) => {
      const next = prev + 1;
      setZIndices((z) => ({ ...z, [id]: next }));
      return next;
    });
  };

  const openWindow = (id: string) => {
    if (id === 'project-modal') {
      setIsModalOpen(true);
      return;
    }
    const windowLabels: Record<string, string> = {
      work: '01_Selected_Work.fldr',
      experience: '02_Experience.log',
      skills: '03_Skills.sys',
      about: '04_About_Me.txt',
      contact: '05_Mail_Haris.msg',
      games: '06_Arcade.app',
    };
    trackPortfolioActivity('Opened Window', windowLabels[id] || id);
    retroAudio.windowOpen();
    setWindows((prev) => ({ ...prev, [id]: true }));
    bringToFront(id);
  };

  useEffect(() => {
    trackPortfolioActivity('Switched View', viewMode === 'os' ? 'Macintosh OS' : '3D Room');
  }, [viewMode]);

  useEffect(() => {
    if (selectedStudy) {
      trackPortfolioActivity('Case Study', selectedStudy.title);
    }
  }, [selectedStudy]);

  useEffect(() => {
    if (isModalOpen) {
      trackPortfolioActivity('Opened AI Agent', 'Haris Studio AI Agent');
    }
  }, [isModalOpen]);

  const closeWindow = (id: string) => {
    setWindows((prev) => ({ ...prev, [id]: false }));
  };

  // Contact Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [formFeedback, setFormFeedback] = useState('');
  const [visitStats, setVisitStats] = useState<{
    totalVisits: number;
    periodVisits: number;
    uniquePeriodVisitors: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    window.localStorage.setItem('haris-theme', 'light');
  }, []);

  useEffect(() => {
    let cancelled = false;
    const getClientHints = async (): Promise<{ deviceModel?: string; platform?: string }> => {
      try {
        const uaData = (
          navigator as Navigator & {
            userAgentData?: {
              platform?: string;
              getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platform?: string }>;
            };
          }
        ).userAgentData;
        if (uaData?.getHighEntropyValues) {
          const vals = await uaData.getHighEntropyValues(['model', 'platform']);
          return {
            deviceModel: vals.model || undefined,
            platform: vals.platform || uaData.platform || undefined,
          };
        }
        return { platform: uaData?.platform || undefined };
      } catch {
        return {};
      }
    };

    const trackVisit = async () => {
      try {
        const alreadyTracked = window.sessionStorage.getItem('haris_visit_tracked') === '1';
        const storedName = window.localStorage.getItem('haris_visitor_name') || '';
        const hints = alreadyTracked ? {} : await getClientHints();

        const res = await fetch(alreadyTracked ? '/api/visits' : '/api/visit', {
          method: alreadyTracked ? 'GET' : 'POST',
          headers: alreadyTracked ? undefined : { 'content-type': 'application/json' },
          body: alreadyTracked
            ? undefined
            : JSON.stringify({
                visitorName: storedName || undefined,
                ...hints,
              }),
          keepalive: true,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!alreadyTracked) {
          window.sessionStorage.setItem('haris_visit_tracked', '1');
        }
        if (!cancelled && data && typeof data.totalVisits === 'number') {
          setVisitStats(data);
        }
      } catch {
        // Ignore network errors in local dev without Wrangler worker
      }
    };
    trackVisit();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    window.localStorage.setItem('haris-theme', 'light');
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    retroAudio.setEnabled(next);
  };

  const copyEmail = async () => {
    retroAudio.click();
    await navigator.clipboard?.writeText('hariskuma_ar@zohomail.in');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setFormStatus('error');
      setFormFeedback('Please fill out all required fields.');
      return;
    }

    setFormStatus('sending');
    setFormFeedback('');

    try {
      const templateParams = {
        name: formData.name,
        from_name: formData.name,
        user_name: formData.name,
        email: formData.email,
        from_email: formData.email,
        reply_to: formData.email,
        user_email: formData.email,
        title: formData.subject || 'New Portfolio Inquiry (HarisOS)',
        time: new Date().toLocaleString(),
        subject: formData.subject || 'New Portfolio Inquiry (HarisOS)',
        project_type: formData.subject || 'General Inquiry',
        message: formData.message,
        content: formData.message,
      };

      await emailjs.send('service_c2c20mq', 'template_641zzl2', templateParams, {
        publicKey: 'gl9mcutgAu3O3asZA',
      });

      const visitorName = formData.name.trim();
      if (visitorName) {
        window.localStorage.setItem('haris_visitor_name', visitorName);
        fetch('/api/visit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ visitorName, identifyOnly: true }),
          keepalive: true,
        }).catch(() => {});
      }

      setFormStatus('success');
      setFormFeedback('Message delivered directly to Gmail! Haris will respond shortly.');
      setFormData({ name: '', email: '', subject: '', message: '' });
      retroAudio.windowOpen();
    } catch (err: unknown) {
      const errorMsg = err && typeof err === 'object' && 'text' in err ? String((err as { text: string }).text) : '';
      setFormStatus('error');
      setFormFeedback(errorMsg || 'Failed to dispatch via EmailJS. Please write directly to hariskuma_ar@zohomail.in.');
    }
  };

  const filteredTools =
    selectedCategory === 'all' ? toolRegistry : toolRegistry.filter((t) => t.category === selectedCategory);

  if (sessionExpired) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#060912',
          padding: '20px',
          boxSizing: 'border-box',
          fontFamily: "'Satoshi', 'Inter', sans-serif",
          color: '#ffffff',
        }}
      >
        <div
          style={{
            display: 'block',
            width: '100%',
            maxWidth: '390px',
            borderRadius: '18px',
            border: '1px solid rgba(255,255,255,0.16)',
            background: '#0d111a',
            boxShadow: '0 24px 64px rgba(0,0,0,0.75)',
            boxSizing: 'border-box',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderBottom: '1px solid rgba(255,255,255,0.10)',
              background: 'rgba(255,255,255,0.04)',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#d8ee57',
            }}
          >
            <span>Haris.Room — Security Gate</span>
            <span
              style={{
                borderRadius: '999px',
                background: 'rgba(216,238,87,0.16)',
                padding: '2px 8px',
                fontSize: '10px',
              }}
            >
              LVL 10
            </span>
          </div>
          <div style={{ display: 'block', padding: '24px', textAlign: 'left', boxSizing: 'border-box' }}>
            <h1 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: 700, color: '#ff5f56', lineHeight: 1.25 }}>
              Session Expired (5:00 Limit)
            </h1>
            <p style={{ margin: '0 0 18px 0', fontSize: '13px', lineHeight: 1.55, color: 'rgba(255,255,255,0.78)' }}>
              For security, guest sessions automatically expire after 5 minutes. Tap below to start a fresh session and re-enter{' '}
              <strong style={{ color: '#ffffff' }}>Haris.Room</strong>.
            </p>
            <button
              type="button"
              disabled={reenteringSession}
              onClick={() => void handleReenterSession()}
              style={{
                display: 'block',
                width: '100%',
                border: 'none',
                borderRadius: '12px',
                background: '#d8ee57',
                color: '#000000',
                padding: '12px 16px',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                opacity: reenteringSession ? 0.6 : 1,
              }}
            >
              {reenteringSession ? 'Starting Fresh Session...' : '↻ Re-Enter Haris.Room'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden select-none font-mono ${dark ? 'dark' : ''}`}>
      {/* Subtle Final-30-Second Guest Session Warning */}
      {!isOwnerSession && sessionRemainingSec <= 30 && sessionRemainingSec > 0 && (
        <div className="pointer-events-none fixed right-3 top-14 sm:right-5 sm:top-16 z-[120] rounded border-2 border-black bg-[#ff5f56] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white shadow-[3px_3px_0px_#000000]">
          Session ends in 0:{String(sessionRemainingSec).padStart(2, '0')}
        </div>
      )}
      {/* =====================================================================
          3D ANTI-DESIGN INTERIOR ROOM + APPLE MACINTOSH (Always visible — System Inside System!)
          ===================================================================== */}
      <div className="fixed inset-0 h-full w-full z-20">
        <MacintoshRoom3D
          active={true}
          focusedOnMac={viewMode === 'os'}
          powerOn={powerOn}
          floppyInserted={floppyInserted}
          tvChannel={tvChannel}
          bgmPlaying={!tvMuted && !tvPaused}
          crtEnabled={crtEnabled}
          onAction={handleRoomAction}
          onCrtBoundsChange={setCrtBounds}
          onCrtReadyChange={setOsReady}
          onLoadProgress={setLoadProgress}
          tvOverlayRef={tvOverlayRef}
          activeWindowTitle={
            windows.work
              ? '01_Selected_Work.fldr'
              : windows.about
              ? '04_About_Haris.txt'
              : 'Workspace'
          }
        />

        {/* Live YouTube TV Overlay (Stays mounted in background even when using Macintosh OS!) */}
        <div
          ref={tvOverlayRef}
          onClick={() => {
            if (tvClickTimerRef.current !== null) {
              window.clearTimeout(tvClickTimerRef.current);
            }
            tvClickTimerRef.current = window.setTimeout(() => {
              tvClickTimerRef.current = null;
              retroAudio.click();
              setTvMuted((prev) => {
                const nextMuted = !prev;
                showHardwareToast(!nextMuted ? '🔊 9.1.6 DOLBY ATMOS: ON' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
                return nextMuted;
              });
            }, 240);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (tvClickTimerRef.current !== null) {
              window.clearTimeout(tvClickTimerRef.current);
              tvClickTimerRef.current = null;
            }
            retroAudio.windowOpen();
            window.dispatchEvent(new CustomEvent('haris-focus-tv'));
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            retroAudio.click();
            window.dispatchEvent(new CustomEvent('haris-exit-tv'));
          }}
          title="Click TV screen to Mute/Unmute · Double-click to Zoom"
          style={{
            left: 0,
            top: 0,
            width: '640px',
            height: '336px',
            transformOrigin: '0 0',
            clipPath: 'inset(0px)',
            WebkitClipPath: 'inset(0px)',
            contain: 'strict',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            opacity: 0,
            visibility: 'hidden',
          }}
          className="pointer-events-none absolute z-[5] overflow-hidden bg-black will-change-transform cursor-pointer"
        >
          <iframe
            ref={tvIframeRef}
            key={TV_CHANNELS[tvChannel].videoId}
            src={`https://www.youtube.com/embed/${TV_CHANNELS[tvChannel].videoId}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&modestbranding=1&iv_load_policy=3&cc_load_policy=1&rel=0&playsinline=1&enablejsapi=1${typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : ''}`}
            onLoad={() => {
              const sendPlay = () => {
                const win = tvIframeRef.current?.contentWindow;
                if (!win) return;
                win.postMessage(JSON.stringify({ event: 'listening', id: 'room-tv', channel: 'widget' }), '*');
                win.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*');
                win.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }), '*');
                if (!tvPausedRef.current) {
                  win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
                }
                if (!tvMutedRef.current) {
                  win.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
                }
              };
              sendPlay();
              window.setTimeout(sendPlay, 700);
            }}
            title={TV_CHANNELS[tvChannel].title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media"
            className="pointer-events-none absolute inset-0 h-full w-full border-0"
          />
        </div>

        <AnimatePresence>
        {!isRoomLoaded && (
          <motion.div
            key="room-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0a0a0c] px-6 py-8 text-[#f5f3ef] select-none sm:px-14 sm:py-12"
          >
            {/* Minimal editorial single-line top bar */}
            <div className="flex items-center justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400 whitespace-nowrap">
              <span>Haris.Room</span>
              <span>
                <span className="sm:hidden">v19</span>
                <span className="hidden sm:inline">3D Studio Experience · v19</span>
              </span>
            </div>

            {/* Centerpiece oversized kinetic percentage counter with generous spacing */}
            <div className="flex flex-col items-start gap-7 sm:gap-9 py-4">
              <div className="flex items-baseline gap-3 sm:gap-4 leading-none">
                <span className="text-[76px] font-bold tracking-tight text-[#f5f3ef] sm:text-[136px] tabular-nums">
                  {String(loadProgress).padStart(2, '0')}
                </span>
                <span className="text-2xl font-medium text-[#ff940c] sm:text-4xl tracking-normal">%</span>
              </div>

              {/* Crisp full-width sweeping hairline progress rail */}
              <div className="relative h-[2px] w-full overflow-hidden bg-white/10">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-[#f5f3ef]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${Math.max(2, loadProgress)}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>
            </div>

            {/* Minimal single-line footer caption */}
            <div className="flex items-center justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500 whitespace-nowrap">
              <span>
                <span className="sm:hidden">Loading Scene</span>
                <span className="hidden sm:inline">Loading Interactive Scene</span>
              </span>
              <span className="text-[#ffd7a4]">
                {loadProgress < 100 ? (
                  <>
                    <span className="sm:hidden">Syncing</span>
                    <span className="hidden sm:inline">Syncing Assets</span>
                  </>
                ) : (
                  'Ready'
                )}
              </span>
            </div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Room Mode HUD */}
        {viewMode === 'room' && (
          <>
            {/* Top-Left Studio Brand Badge (Fluid Light Frosted Glass) */}
            <div className="pointer-events-none absolute left-3 top-3 sm:left-5 sm:top-5 z-40 flex items-center gap-2">
              <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3.5 py-2 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/85">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
                <span className="text-[11px] sm:text-xs font-bold tracking-tight text-slate-900">
                  Haris.Room
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-600">
                  v19
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleRoomAction({ type: 'enter-os', windowId: 'disclaimer' })}
                title="Dark Comedy, Parody & Fair-Use Legal Notice"
                className="pointer-events-auto hidden sm:flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/90 hover:text-slate-900 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                <span>⚖ Parody &amp; Dark Comedy</span>
              </button>
            </div>

            {/* Top-Right Fluid Light Glass MENU + Laptop OS Trigger */}
            <div className="absolute right-3 top-3 sm:right-5 sm:top-5 z-40 flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setRoomMenuOpen((v) => !v);
              }}
              className="flex h-9 sm:h-10 items-center gap-2 rounded-full border border-white/80 bg-white/70 px-4 text-[11px] sm:text-xs font-semibold tracking-wide text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/90 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
            >
              <span>Menu</span>
            </button>

            {roomMenuOpen && (
              <div className="absolute right-0 top-11 sm:top-12 z-40 w-52 overflow-hidden rounded-2xl border border-white/80 bg-white/78 p-1.5 text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl">
                {[
                  { label: 'Works', id: 'work' },
                  { label: 'Experience', id: 'experience' },
                  { label: 'Toolkit & Skills', id: 'skills' },
                  { label: 'About Haris', id: 'about' },
                  { label: 'Connect Me', id: 'contact' },
                  { label: '✦ Discuss Project Brief', id: 'project-modal' },
                  { label: '⚖ Dark Comedy & Parody Notice', id: 'disclaimer' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRoomMenuOpen(false);
                      handleRoomAction({ type: 'enter-os', windowId: item.id });
                    }}
                    className="block w-full rounded-xl px-3 py-2 text-left text-[11px] font-semibold text-slate-800 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/85 hover:text-slate-950 cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              retroAudio.windowOpen();
              setRoomMenuOpen(false);
              handleRoomAction({ type: 'enter-os' });
            }}
            title="Enter Laptop"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/80 bg-white/75 text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-500 hover:text-white hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Tv size={16} strokeWidth={2.2} />
          </button>
        </div>

        {/* Bottom Fluid Light Glass Floating Room Dock (Single-Line Horizontal Scroll on Mobile!) */}
        <div className="mac-room-dock pointer-events-none absolute bottom-3 sm:bottom-5 left-1/2 z-30 flex w-full max-w-[calc(100vw-20px)] sm:w-fit sm:max-w-[96vw] -translate-x-1/2 items-center justify-center">
          <div className="no-scrollbar pointer-events-auto flex flex-nowrap items-center justify-start sm:justify-center gap-1.5 overflow-x-auto rounded-full border border-white/80 bg-white/70 px-2.5 py-1.5 text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl max-w-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
            <button
              type="button"
              onClick={() => {
                retroAudio.windowOpen();
                handleRoomAction({ type: 'enter-os' });
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-600 hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Tv size={12} />
              <span className="sm:hidden">Laptop</span>
              <span className="hidden sm:inline">Enter Laptop</span>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                handleTogglePower();
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap ${
                powerOn
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25'
                  : 'border-rose-500/30 bg-rose-500/15 text-rose-700 hover:bg-rose-500/25'
              }`}
            >
              <span>⏻ {powerOn ? 'ON' : 'OFF'}</span>
            </button>

            <div className="flex shrink-0 items-center rounded-full border border-slate-900/8 bg-white/70 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  retroAudio.click();
                  handlePrevChannel();
                }}
                title="Previous Channel"
                className="px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold text-slate-700 transition-colors hover:bg-white border-r border-slate-900/8 cursor-pointer"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.click();
                  handleNextChannel();
                }}
                title="Next Channel"
                className="px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold text-slate-700 transition-colors hover:bg-white cursor-pointer"
              >
                ▶
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setTvMuted((m) => !m);
                showHardwareToast(tvMuted ? '🔊 9.1.6 DOLBY ATMOS: ON' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
              }}
              title="Toggle 9.1.6 Dolby Atmos Audio"
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap ${
                !tvMuted
                  ? 'border-blue-500/30 bg-blue-500/15 text-blue-700 hover:bg-blue-500/25'
                  : 'border-slate-900/8 bg-white/70 text-slate-700 hover:bg-white'
              }`}
            >
              <span>{tvMuted ? '🔇 Atmos' : '🔊 Atmos'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                retroAudio.windowOpen();
                setIsModalOpen(true);
              }}
              title="Open Haris AI Studio Agent"
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/12 px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-indigo-700 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-indigo-500/22 hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Sparkles size={11} />
              <span>AI Agent</span>
            </button>

            <VolumeKnob value={volume} onChange={handleVolumeChange} compact />
          </div>
        </div>
          </>
        )}
      </div>

      {/* Pop-up AI Studio Agent / Project Discussion Modal (Room Mode only — inside CRT when OS is focused) */}
      {viewMode === 'room' && (
        <ProjectDiscussionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      )}

      {/* Hardware Feedback Toast (Visible in both Room & OS modes) */}
      <AnimatePresence>
        {hardwareToast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="pointer-events-none fixed left-1/2 top-14 sm:top-16 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#0c0f16]/90 px-4 py-1.5 text-[11px] font-semibold text-[#d8ee57] shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-xl whitespace-nowrap"
          >
            {hardwareToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          SYSTEM-INSIDE-SYSTEM: LIVE HARISOS INSIDE THE 3D MACINTOSH CRT SCREEN
          ===================================================================== */}
      <AnimatePresence>
      {viewMode === 'os' && (
        <React.Fragment key="laptop-os-layer">
          {/* Desktop Floating Fluid Light Frosted-Glass Pill Bar */}
          {!isFullscreenOs && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-5 bottom-4 z-40 flex items-center gap-1.5 rounded-full border border-white/80 bg-white/72 px-2 py-1.5 text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/85"
          >
            <button
              type="button"
              onClick={() => {
                retroAudio.windowClose();
                setViewMode('room');
              }}
              className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-600 hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <span>↩ Room</span>
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                setTvMuted((m) => !m);
                showHardwareToast(tvMuted ? '🔊 9.1.6 DOLBY ATMOS: ON' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
              }}
              className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-95 cursor-pointer ${
                !tvMuted
                  ? 'border-blue-500/30 bg-blue-500/15 text-blue-700 hover:bg-blue-500/25'
                  : 'border-slate-900/8 bg-white/75 text-slate-700 hover:bg-white'
              }`}
            >
              <span>{tvMuted ? '🔇 9.1.6' : '🔊 9.1.6'}</span>
            </button>
            <div className="flex items-center">
              <VolumeKnob value={volume} onChange={handleVolumeChange} compact />
            </div>
            <button
              type="button"
              onClick={() => {
                retroAudio.click();
                handleTogglePower();
              }}
              className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-95 cursor-pointer ${
                powerOn
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25'
                  : 'border-rose-500/30 bg-rose-500/15 text-rose-700 hover:bg-rose-500/25'
              }`}
            >
              <span>⏻ {powerOn ? 'ON' : 'OFF'}</span>
            </button>
          </motion.div>
          )}

          {(isFullscreenOs || osReady) && (
          <motion.div
            key="laptop-os-screen"
            initial={{ opacity: 0, scale: 0.965 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            style={
              crtBounds && !isFullscreenOs
                ? {
                    left: `${crtBounds.left}px`,
                    top: `${crtBounds.top}px`,
                    width: `${crtBounds.width}px`,
                    height: `${crtBounds.height}px`,
                  }
                : undefined
            }
            className={
              crtBounds && !isFullscreenOs
                ? 'fixed z-30 flex flex-col overflow-hidden rounded-[3px] bg-black will-change-transform'
                : 'fixed inset-0 z-30 flex flex-col overflow-hidden bg-black will-change-transform'
            }
          >
            <motion.div
              ref={osRootRef}
              animate={
                powerOn
                  ? { scaleY: 1, scaleX: 1, opacity: 1, filter: 'none' }
                  : { scaleY: 0.008, scaleX: 0.12, opacity: 0, filter: 'brightness(2.5)' }
              }
              transition={{ duration: powerOn ? 0.35 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mac-os-root @container relative flex-1 min-h-0 w-full overflow-hidden origin-center"
            >
              {/* Retro Macintosh Top Menu Bar - INSIDE CRT SCREEN */}
              <MacMenuBar
                onOpenWindow={openWindow}
                crtEnabled={crtEnabled}
                onToggleCrt={() => setCrtEnabled(!crtEnabled)}
                soundEnabled={soundEnabled}
                onToggleSound={toggleSound}
                dark={dark}
                onToggleTheme={() => {}}
                lowLatency={lowLatency}
                onToggleLowLatency={() => setLowLatency(!lowLatency)}
                eightBit={eightBit}
                onToggleEightBit={() => setEightBit(!eightBit)}
                bgmPlaying={bgmPlaying}
                onToggleBgm={() => kanyeStrongerPlayer.toggle()}
                onEnterRoom={() => setViewMode('room')}
                tvChannelCode={TV_CHANNELS[tvChannel].code}
                tvPlaying={!tvPaused}
                tvMuted={tvMuted}
                onToggleTvPlay={handleToggleTvPlay}
                onPrevTvChannel={handlePrevChannel}
                onNextTvChannel={handleNextChannel}
                onToggleTvMute={() => {
                  setTvMuted((m) => !m);
                  showHardwareToast(tvMuted ? '🔊 9.1.6 DOLBY ATMOS: ON' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
                }}
              />

              {/* CRT Scanline & Vignette Effect */}
              <CrtOverlay enabled={crtEnabled} />

              {/* Pop-up Conversation & Project Discussion Modal - INSIDE CRT SCREEN */}
              <ProjectDiscussionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} underMenuBar={true} />

              {/* Case Study Detailed View Modal */}
              <CaseStudyModal
                study={selectedStudy}
                isOpen={isStudyModalOpen}
                onClose={() => setIsStudyModalOpen(false)}
                onOpenInquire={() => {
                  setIsStudyModalOpen(false);
                  setIsModalOpen(true);
                }}
              />

              {/* Portfolio OS — Deep Cosmic Indigo Wallpaper with Subtle Concentric Wireframe Arcs */}
              <div className="win12-wallpaper relative h-full w-full overflow-hidden">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1200 760"
                  preserveAspectRatio="xMidYMid slice"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]"
                >
                  <defs>
                    <linearGradient id="osArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.6" />
                      <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.08" />
                    </linearGradient>
                  </defs>
                  {Array.from({ length: 14 }, (_, i) => (
                    <circle
                      key={i}
                      cx={620 + i * 28}
                      cy={420 + (i % 3) * 14}
                      r={190 + i * 32}
                      fill="none"
                      stroke="url(#osArcGrad)"
                      strokeWidth="1"
                    />
                  ))}
                </svg>

                <main className={`relative z-10 h-full w-full overflow-hidden pt-12 px-4 sm:px-7 ${isFullscreenOs ? 'pb-16' : 'pb-16 sm:pb-20'}`}>
                  {/* Desktop Hero + Embedded Launcher Card (exact match to target Portfolio OS Desktop screen!) */}
                  <div className="relative z-0 flex h-full w-full items-center justify-between gap-6 @[760px]:gap-10 px-1 sm:px-4">
                    {/* Left Editorial Hero */}
                    <div className="flex max-w-[380px] flex-col items-start gap-3 @[760px]:gap-4">
                      <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#dff472]" />
                        <span>Portfolio OS / Desktop</span>
                      </div>
                      <h1 className="text-[40px] @[520px]:text-[54px] @[900px]:text-[68px] font-medium leading-[0.96] tracking-[-0.04em] text-white">
                        Work, in
                        <br />
                        focus.
                      </h1>
                      <p className="max-w-[300px] text-[12px] @[760px]:text-[13px] leading-relaxed text-slate-300/80">
                        A desktop for exploring selected projects, experience, and the thinking behind the work.
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openWindow('work')}
                          className="inline-flex items-center gap-2 rounded-full bg-[#dff472] px-4 py-2 text-[11px] @[760px]:text-[12px] font-semibold text-[#0b0e1c] shadow-[0_8px_24px_rgba(216,238,87,0.3)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:bg-[#ecff8d] active:scale-95 cursor-pointer"
                        >
                          <span>→ Explore work</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openWindow('about')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.06] px-4 py-2 text-[11px] @[760px]:text-[12px] font-medium text-slate-100 backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/[0.14] hover:scale-[1.03] active:scale-95 cursor-pointer"
                        >
                          <span>About me</span>
                        </button>
                      </div>
                    </div>

                    {/* Right Embedded Launcher Panel (visible on wide laptop/desktop screens) */}
                    <div className="hidden @[700px]:flex w-full max-w-[440px] flex-col rounded-[24px] border border-white/12 bg-[#14172d]/76 p-4 @[900px]:p-5 text-slate-100 shadow-[0_28px_72px_rgba(3,5,16,0.58),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">Launcher / 01</div>
                          <div className="text-[18px] font-semibold tracking-tight text-white">All apps</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openWindow('work')}
                          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-[10px] text-slate-400 hover:bg-white/[0.12] hover:text-white cursor-pointer"
                        >
                          <span>⌕</span>
                          <span>Search apps</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-[1.15fr_0.9fr] gap-3">
                        <div className="flex flex-col gap-1">
                          {[
                            { id: 'work', title: 'Works', sub: 'Projects & case studies', icon: '📁', tint: 'border-amber-300/25 bg-amber-400/12 text-amber-300' },
                            { id: 'experience', title: 'Experience', sub: 'Roles & collaborations', icon: '💼', tint: 'border-emerald-300/25 bg-emerald-400/12 text-emerald-300' },
                            { id: 'skills', title: 'Skills', sub: 'Tools & disciplines', icon: '✦', tint: 'border-sky-300/25 bg-sky-400/12 text-sky-300' },
                            { id: 'about', title: 'About', sub: 'The person behind the work', icon: '👤', tint: 'border-violet-300/25 bg-violet-400/12 text-violet-300' },
                            { id: 'contact', title: 'Connect', sub: 'Start a conversation', icon: '✉', tint: 'border-cyan-300/25 bg-cyan-400/12 text-cyan-300' },
                          ].map((app) => (
                            <button
                              key={app.id}
                              type="button"
                              onClick={() => openWindow(app.id)}
                              className="group flex items-center justify-between gap-2 rounded-2xl border border-transparent px-2.5 py-2 text-left transition-all duration-200 hover:border-white/12 hover:bg-white/[0.07] cursor-pointer"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${app.tint} text-[12px]`}>
                                  {app.icon}
                                </span>
                                <div className="min-w-0 leading-tight">
                                  <div className="truncate text-[11px] font-semibold text-white">{app.title}</div>
                                  <div className="truncate text-[9px] text-slate-400">{app.sub}</div>
                                </div>
                              </div>
                              <span className="text-[11px] text-slate-500 group-hover:text-[#dff472]">›</span>
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-col gap-2">
                          <div className="flex flex-col justify-between rounded-2xl border border-indigo-300/20 bg-gradient-to-br from-[#3a4a82]/75 via-[#2a3465]/78 to-[#1c2348]/88 p-3 text-white">
                            <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.14em] text-indigo-200/80">
                              <span>Chennai</span>
                              <span>☼</span>
                            </div>
                            <div className="my-1.5 text-[28px] font-semibold leading-none tracking-tight tabular-nums">80°</div>
                            <div className="text-[9px] text-indigo-200/75">72°/86° · Sunny</div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openWindow('contact')}
                            className="flex flex-col gap-0.5 rounded-2xl border border-white/10 bg-white/[0.045] p-2.5 text-left transition-all hover:border-white/20 hover:bg-white/[0.08] cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                              <span>Mail</span>
                              <span className="text-[#dff472]">✉</span>
                            </div>
                            <span className="text-[9px] text-slate-400">Start a conversation</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setViewMode('room')}
                            className="flex flex-col gap-0.5 rounded-2xl border border-white/10 bg-white/[0.045] p-2.5 text-left transition-all hover:border-white/20 hover:bg-white/[0.08] cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                              <span>Room</span>
                              <span className="text-sky-300">⌂</span>
                            </div>
                            <span className="text-[9px] text-slate-400">Back to 3D studio</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sentinelStatus.roomOk && sentinelStatus.osOk && sentinelStatus.backendOk
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                            }`}
                          />
                          <span>
                            {sentinelStatus.roomOk && sentinelStatus.osOk ? '2/2 Guardians OK' : 'Guarding'}
                          </span>
                        </span>
                        <span>{sentinelStatus.backendOk ? 'Edge OK' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>

        {/* Clean minimal desktop canvas — all apps live inside the Start Menu */}

        {/* =========================================================================
            WINDOW: System Info Widget (Top Right)
            ========================================================================= */}
        <MacWindow
          id="sysinfo"
          title="System Info"
          isOpen={windows.sysinfo}
          onClose={() => closeWindow('sysinfo')}
          zIndex={zIndices.sysinfo}
          onFocus={() => bringToFront('sysinfo')}
          defaultPos={{ x: 740, y: 55 }}
          defaultSize={{ width: 360, height: 350 }}
        >
          <div className="space-y-3 font-mono text-xs text-[#111111]">
            <div className="flex items-center gap-3 border-b-2 border-black pb-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border-2 border-black bg-black text-[#d8ee57] shadow-[2px_2px_0px_#000]">
                <HardDrive size={20} />
              </div>
              <div className="leading-tight">
                <h3 className="font-bold text-black text-sm uppercase">YourOS 7.5.3</h3>
                <p className="text-[10px] text-black/75 font-semibold">Macintosh System Software · 16MHz</p>
              </div>
            </div>

            <div className="rounded border-2 border-black bg-[#f4f4f4] p-2.5 text-[11px] leading-relaxed shadow-[2px_2px_0px_#000]">
              <p className="font-bold text-black">Welcome to Haris Kumaar's Studio.</p>
              <p className="mt-1 text-black/85 font-medium">
                AI-Integrated UX &amp; Product Designer based in Erode, TN, India.
              </p>
            </div>

            {/* System Memory & Hardware Stats */}
            <div className="space-y-1.5 border-t border-black/25 pt-2 text-[11px]">
              <div className="flex justify-between items-center">
                <span className="font-bold text-black/70">Built-in Memory:</span>
                <span className="font-bold text-black">Memory: 128 MB RAM</span>
              </div>
              <div className="w-full bg-[#e0e0e0] border border-black h-3 rounded-xs overflow-hidden">
                <div className="bg-black h-full w-[38%]" title="In Use: 48 MB" />
              </div>
              <div className="flex justify-between text-[10px] text-black/70 font-semibold">
                <span>In Use: 48 MB</span>
                <span>Free: 80 MB</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1.5 text-[10px]">
                <div className="border border-black bg-white p-1.5 rounded-xs">
                  <span className="text-black/60 block">Processor:</span>
                  <span className="font-bold text-black">Motorola 68040</span>
                </div>
                <div className="border border-black bg-white p-1.5 rounded-xs">
                  <span className="text-black/60 block">Location:</span>
                  <span className="font-bold text-black">Erode, TN (638004)</span>
                </div>
                <div className="border border-black bg-white p-1.5 rounded-xs">
                  <span className="text-black/60 block">Screen Mode:</span>
                  <span className="font-bold text-black">8-Bit Pixel Dither</span>
                </div>
                <div className="border border-black bg-white p-1.5 rounded-xs">
                  <span className="text-black/60 block">Status:</span>
                  <span className="font-bold text-emerald-700">● Online &amp; Ready</span>
                </div>
                {visitStats && (
                  <div className="col-span-2 border border-black bg-white p-1.5 rounded-xs flex items-center justify-between">
                    <span className="text-black/60">Portfolio Views (3d / Total):</span>
                    <span className="font-bold text-black">
                      {visitStats.uniquePeriodVisitors} unique · {visitStats.totalVisits} total
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 1: 01_Selected_Work.fldr
            ========================================================================= */}
        <MacWindow
          id="work"
          title="01_Selected_Work.fldr — 10 items"
          isOpen={windows.work}
          onClose={() => closeWindow('work')}
          zIndex={zIndices.work}
          onFocus={() => bringToFront('work')}
          defaultPos={{ x: 90, y: 50 }}
          defaultSize={{ width: 920, height: 630 }}
        >
          <div className="space-y-6 text-[#111111]">
            <div className="border-b-2 border-black pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-mono text-xl font-bold uppercase tracking-tight text-black">Selected Projects &amp; Studies</h2>
                  <p className="font-mono text-xs font-medium text-[#222222]">
                    Useful systems, beautifully considered. Click "Case Study" on any card for dedicated research &amp; live UI details.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openWindow('project-modal')}
                  className="mac-button flex items-center gap-1.5 rounded border border-black bg-[#d8ee57] px-3 py-1.5 font-mono text-xs font-bold text-black hover:bg-[#cbe348] cursor-pointer"
                >
                  <Sparkles size={13} /> Discuss a Project
                </button>
              </div>
            </div>

            {/* Projects Grid with robust dimensions & spacious placement */}
            <div className="grid gap-4 @[680px]:grid-cols-2">
              {projects.map((project) => (
                <motion.div
                  key={project.id}
                  whileHover={{ y: -3, scale: 1.01 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  className="flex flex-col justify-between rounded border-2 border-black bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#000000]"
                >
                  <div>
                    {/* Impeccably aligned header preventing any isolated text wraps */}
                    <div className="border-b-2 border-black/20 pb-2.5">
                      <div className="flex flex-col items-start gap-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-block rounded bg-black px-2 py-0.5 font-mono text-[10px] font-bold text-[#d8ee57] shrink-0">
                            {project.index}
                          </span>
                          <span className="inline-block rounded border border-black bg-[#f0f0f0] px-2 py-0.5 font-mono text-[10px] font-bold text-black">
                            {project.eyebrow}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-black/75">
                          {project.meta}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-3.5 font-mono text-base font-bold text-black leading-snug">{project.title}</h3>
                    <p className="mt-2 font-mono text-xs font-medium leading-relaxed text-[#222222]">{project.description}</p>

                    {/* Quick Direct Links if present (e.g. Live Website, Notion Research, Show Presentation) */}
                    {(project.liveUrl || project.userResearchUrl || project.presentationUrl) && (
                      <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-dashed border-black/20">
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-black underline hover:text-emerald-700"
                          >
                            <Globe size={11} /> Live Website <ExternalLink size={9} />
                          </a>
                        )}
                        {project.userResearchUrl && (
                          <a
                            href={project.userResearchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-black underline hover:text-blue-700"
                          >
                            <FileText size={11} /> Notion Research <ExternalLink size={9} />
                          </a>
                        )}
                        {project.presentationUrl && (
                          <a
                            href={project.presentationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-black bg-[#d8ee57] px-2 py-0.5 text-[10px] font-bold text-black hover:bg-black hover:text-[#d8ee57] transition-colors"
                          >
                            <FileText size={11} /> Show Presentation <ExternalLink size={9} />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-black/20 flex flex-col items-start gap-3">
                    <div className="flex flex-wrap gap-1.5 items-center w-full">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-black/40 bg-[#f4f4f4] px-2 py-0.5 font-mono text-[10px] font-semibold text-black whitespace-nowrap"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          openCaseStudy(project.id);
                        }}
                        className="mac-button inline-flex items-center gap-1 rounded-lg bg-[#d8ee57] px-3 py-1.5 text-[10px] font-bold text-black hover:bg-white cursor-pointer"
                      >
                        <BookOpen size={11} /> Case Study <ArrowUpRight size={10} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openWindow('project-modal')}
                        className="mac-button inline-flex items-center gap-1 rounded border border-black bg-[#ececec] px-2.5 py-1 font-mono text-[10px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
                      >
                        Inquire <ArrowUpRight size={10} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 2: 02_Experience.log
            ========================================================================= */}
        <MacWindow
          id="experience"
          title="02_Experience.log — Terminal History"
          isOpen={windows.experience}
          onClose={() => closeWindow('experience')}
          zIndex={zIndices.experience}
          onFocus={() => bringToFront('experience')}
          defaultPos={{ x: 180, y: 90 }}
          defaultSize={{ width: 720, height: 500 }}
        >
          <div className="space-y-6 text-[#111111]">
            <div className="border-b-2 border-black pb-3">
              <span className="inline-block rounded border border-black bg-black px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#d8ee57]">
                LOG: SYSTEM_EXPERIENCE
              </span>
              <h2 className="mt-2 font-mono text-xl font-bold uppercase tracking-tight text-black">Different Rooms. Same Question.</h2>
              <p className="font-mono text-xs font-medium text-[#222222]">
                How do we make complex interfaces easier to understand, faster to navigate, and worth returning to?
              </p>
            </div>

            <div className="space-y-4">
              {experience.map((item) => (
                <motion.div
                  key={item.mark}
                  whileHover={{ x: 4 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                  className="rounded border-2 border-black bg-white p-4 shadow-[4px_4px_0px_#000000]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/25 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-black px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                        {item.mark}
                      </span>
                      <h3 className="font-mono text-sm font-bold text-black">{item.role}</h3>
                      <span className="font-mono text-xs font-bold text-black/75">/ {item.company}</span>
                    </div>
                    <div className="text-right">
                      <span className="rounded border border-black bg-[#f4f4f4] px-2.5 py-0.5 font-mono text-[10px] font-bold text-black">
                        {item.period}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 font-mono text-xs font-medium leading-relaxed text-[#1a1a1a]">{item.detail}</p>

                  <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-black/80">
                    <MapPin size={12} />
                    <span>{item.place}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 3: 03_Skills.sys
            ========================================================================= */}
        <MacWindow
          id="skills"
          title="03_Skills &amp; Toolkit.sys — System Capabilities"
          isOpen={windows.skills}
          onClose={() => closeWindow('skills')}
          zIndex={zIndices.skills}
          onFocus={() => bringToFront('skills')}
          defaultPos={{ x: 230, y: 120 }}
          defaultSize={{ width: 750, height: 530 }}
        >
          <div className="space-y-6 text-[#111111]">
            <div className="border-b-2 border-black pb-3">
              <h2 className="font-mono text-xl font-bold uppercase tracking-tight text-black">Toolkit &amp; Core Capabilities</h2>
              <p className="font-mono text-xs font-medium text-[#222222]">
                Working at the intersection of human behaviour, emerging AI technologies, and interaction rhythm.
              </p>
            </div>

            {/* Core Capabilities */}
            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-black mb-3">
                Core Philosophies
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {capabilities.map((cap) => (
                  <div
                    key={cap.number}
                    className="rounded border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]"
                  >
                    <span className="font-mono text-xs font-bold text-emerald-800">{cap.number}</span>
                    <h4 className="mt-1 font-mono text-sm font-bold text-black">{cap.title}</h4>
                    <p className="mt-1.5 font-mono text-xs font-medium leading-relaxed text-[#222222]">{cap.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Filterable Tool Registry */}
            <div className="pt-3 border-t border-black/20">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-black">
                  Software Stack &amp; Workflow Tools
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'design', 'ai', 'research'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        retroAudio.click();
                        setSelectedCategory(cat);
                      }}
                      className={`mac-button rounded border-2 border-black px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                        selectedCategory === cat ? 'bg-black text-white' : 'bg-[#f0f0f0] text-black hover:bg-black/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 @[600px]:grid-cols-4">
                {filteredTools.map((tool) => (
                  <div
                    key={tool.name}
                    className="flex items-center gap-2 rounded border-2 border-black bg-white p-2.5 text-xs shadow-[2px_2px_0px_#000000]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#d8ee57] border border-black" />
                    <span className="font-mono font-bold text-black truncate">{tool.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 4: 04_About.txt
            ========================================================================= */}
        <MacWindow
          id="about"
          title="04_About.txt — TextEdit"
          isOpen={windows.about}
          onClose={() => closeWindow('about')}
          zIndex={zIndices.about}
          onFocus={() => bringToFront('about')}
          defaultPos={{ x: 120, y: 65 }}
          defaultSize={{ width: 680, height: 530 }}
        >
          <div className="space-y-6 text-[#111111]">
            <div className="border-b-2 border-black pb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-black">
                <FileCode size={14} />
                <span>TextEdit Document · UTF-8 Plain Text</span>
              </div>
              <h2 className="mt-2 font-mono text-2xl font-bold leading-tight text-black">
                "I like the part where <span className="underline decoration-[#e97857] decoration-2">it clicks.</span>"
              </h2>
              <p className="mt-2 font-mono text-xs font-medium leading-relaxed text-[#1a1a1a]">
                The moment a product stops asking to be understood and starts making sense. That is the bit I am always chasing — through research, prototypes, odd sketches, and healthy curiosity.
              </p>
            </div>

            {/* Current Position & Background */}
            <div className="grid gap-4 rounded border-2 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] @[620px]:grid-cols-2">
              <div className="space-y-2.5 text-xs">
                <div>
                  <span className="rounded bg-black px-2 py-0.5 text-[10px] font-bold text-white mr-2">NOW</span>
                  <span className="font-bold text-black">Freelance product design &amp; UX</span>
                </div>
                <div>
                  <span className="rounded bg-black px-2 py-0.5 text-[10px] font-bold text-white mr-2">BEFORE</span>
                  <span className="font-semibold text-black">Simpliaxis · Kanavulabs</span>
                </div>
                <div>
                  <span className="rounded bg-black px-2 py-0.5 text-[10px] font-bold text-white mr-2">BASE</span>
                  <span className="font-semibold text-black">Erode — 638004, Tamil Nadu, India</span>
                </div>
                <div>
                  <span className="rounded bg-black px-2 py-0.5 text-[10px] font-bold text-white mr-2">CALL</span>
                  <a href="tel:+919360430764" className="font-bold underline text-black hover:text-[#e97857]">
                    +91 9360430764
                  </a>
                </div>
              </div>

              <div className="border-t border-black/25 pt-3 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0 text-xs space-y-3">
                <div>
                  <span className="font-bold uppercase tracking-wider text-[11px] text-black block">Education</span>
                  <p className="font-bold text-black mt-0.5">Sri Shakthi Institute of Engineering &amp; Technology</p>
                  <p className="text-black/80 font-medium text-[11px]">B.E. Mechanical Engineering · 2017 — 2022</p>
                  <p className="font-bold text-black mt-2">Teachnook · IIT Bhubaneswar Regime</p>
                  <p className="text-black/80 font-medium text-[11px]">UI/UX, Graphic &amp; Motion Design · 2023</p>
                </div>
                <div>
                  <span className="font-bold uppercase tracking-wider text-[11px] text-black block">Languages</span>
                  <p className="text-sm font-bold text-black">English / Tamil</p>
                </div>
              </div>
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => openWindow('contact')}
                className="mac-button flex items-center gap-1.5 rounded border-2 border-black bg-black px-4 py-2 text-xs font-bold text-white hover:bg-[#222222] cursor-pointer"
              >
                <Mail size={13} /> Open Contact Desk
              </button>
              <button
                type="button"
                onClick={() => openWindow('project-modal')}
                className="mac-button flex items-center gap-1.5 rounded border-2 border-black bg-[#d8ee57] px-4 py-2 text-xs font-bold text-black hover:bg-[#cbe348] cursor-pointer"
              >
                <Sparkles size={13} /> Open Project Discussion
              </button>
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 5: 05_Contact_Desk.app (Vintage Macintosh Mail Dispatcher)
            ========================================================================= */}
        <MacWindow
          id="contact"
          title="05_Mail_Dispatch.app — Macintosh System 7.5 Mail Gateway"
          isOpen={windows.contact}
          onClose={() => closeWindow('contact')}
          zIndex={zIndices.contact}
          onFocus={() => bringToFront('contact')}
          defaultPos={{ x: 180, y: 70 }}
          defaultSize={{ width: 840, height: 620 }}
        >
          <div className="space-y-4 text-[#111111] font-mono">
            {/* Vintage Macintosh Mail App Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black bg-[#ececec] p-2 text-xs rounded-sm">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => retroAudio.click()}
                  className="mac-button flex items-center gap-1 rounded border border-black bg-white px-2.5 py-1 text-[11px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
                >
                  <Mail size={12} /> New Message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.click();
                    openWindow('about');
                  }}
                  className="mac-button flex items-center gap-1 rounded border border-black bg-white px-2.5 py-1 text-[11px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
                >
                  <MapPin size={12} /> Haris vCard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.click();
                    openWindow('project-modal');
                  }}
                  className="mac-button flex items-center gap-1 rounded border border-black bg-[#d8ee57] px-2.5 py-1 text-[11px] font-bold text-black hover:bg-[#cbe348] cursor-pointer"
                >
                  <Sparkles size={12} /> Full Project Brief
                </button>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-bold text-black/70">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>SMTP PORT 587 · ONLINE</span>
              </div>
            </div>

            {/* Macintosh Envelope Header with Vintage Airmail Postal Stamp */}
            <div className="relative rounded border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
              {/* Retro Airmail Postage Stamp */}
              <div className="absolute right-3 top-3 hidden rounded border-2 border-dashed border-black/60 bg-[#fbfbf8] p-2 text-center text-[9px] font-bold leading-tight text-black/80 sm:block">
                <div className="tracking-widest uppercase text-[8px] text-[#e97857]">PAR AVION // 1993</div>
                <div className="mt-0.5 border-t border-black/40 pt-0.5">ERODE · INDIA</div>
                <div className="text-[8px] text-black/50">AIR DISPATCH</div>
              </div>

              {/* Envelope Routing Details */}
              <div className="space-y-2 pr-0 sm:pr-32 text-xs">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="w-16 font-bold uppercase tracking-wider text-[10px] text-black/60">TO:</span>
                  <span className="font-bold text-black">Haris Kumaar</span>
                  <span className="rounded border border-black bg-black px-1.5 py-0.5 text-[10px] font-bold text-[#d8ee57]">
                    hariskumaar.9@gmail.com
                  </span>
                  <span className="rounded border border-black/40 bg-[#f0f0f0] px-1.5 py-0.5 text-[9px] font-bold text-black/70">
                    [PRIMARY TARGET]
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="w-16 font-bold uppercase tracking-wider text-[10px] text-black/60">CHANNELS:</span>
                  <a
                    href="mailto:hariskuma_ar@zohomail.in"
                    className="font-bold underline text-black hover:text-[#e97857]"
                  >
                    hariskuma_ar@zohomail.in
                  </a>
                  <span className="text-black/40">·</span>
                  <a
                    href="tel:+919360430764"
                    className="font-bold underline text-black hover:text-[#e97857]"
                  >
                    +91 9360430764
                  </a>
                  <span className="text-black/40">·</span>
                  <span className="text-black/75">Erode, TN, India</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="mac-button inline-flex items-center gap-1 rounded border border-black bg-[#f0f0f0] px-2 py-0.5 text-[10px] font-bold text-black hover:bg-black hover:text-white cursor-pointer"
                  >
                    {copied ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copied ? 'Copied to Clipboard!' : 'Copy Direct Email'}</span>
                  </button>
                  <a
                    href="tel:+919360430764"
                    className="mac-button inline-flex items-center gap-1 rounded border border-black bg-[#f0f0f0] px-2 py-0.5 text-[10px] font-bold text-black hover:bg-black hover:text-white"
                  >
                    <Phone size={11} /> Call +91 9360430764
                  </a>
                </div>
              </div>
            </div>

            {/* Interactive Transmission Form */}
            <form onSubmit={handleContactSubmit} className="space-y-3.5">
              <div className="grid gap-3 @[620px]:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block font-mono text-[11px] font-bold uppercase text-black mb-1">
                    FROM: (Your Name / Entity) *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Maya Lin / Product Lead"
                    className="w-full rounded border-2 border-black bg-white px-3 py-2 font-mono text-xs text-black font-medium placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block font-mono text-[11px] font-bold uppercase text-black mb-1">
                    REPLY-TO: (Your Email Address) *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. maya@studio.design"
                    className="w-full rounded border-2 border-black bg-white px-3 py-2 font-mono text-xs text-black font-medium placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="contact-subject" className="block font-mono text-[11px] font-bold uppercase text-black">
                    SUBJECT: (Project Thread / Scope)
                  </label>
                  <span className="font-mono text-[10px] text-black/60 hidden sm:inline">Click tag to append:</span>
                </div>

                {/* Quick Subject Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {[
                    'AI-Integrated UX',
                    'Product Redesign',
                    'Design Systems',
                    'Design Consultation',
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        retroAudio.click();
                        setFormData((prev) => ({
                          ...prev,
                          subject: prev.subject ? `${prev.subject} · ${tag}` : tag,
                        }));
                      }}
                      className="mac-button rounded border border-black bg-[#f0f0f0] px-2 py-0.5 font-mono text-[10px] font-semibold text-black hover:bg-black hover:text-white cursor-pointer"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>

                <input
                  id="contact-subject"
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="e.g. AI-Integrated SaaS Platform UX Redesign"
                  className="w-full rounded border-2 border-black bg-white px-3 py-2 font-mono text-xs text-black font-medium placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                />
              </div>

              {/* Message Memo Pad */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="contact-message" className="block font-mono text-[11px] font-bold uppercase text-black">
                    MEMORANDUM / MESSAGE BODY *
                  </label>
                  <span className="font-mono text-[10px] font-semibold text-black/60">
                    {formData.message.length} characters
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Type your transmission here. Share project objectives, timelines, team context, or questions..."
                  className="w-full rounded border-2 border-black bg-[#ffffff] p-3 font-mono text-xs text-black font-medium leading-relaxed placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                />
              </div>

              {formFeedback && (
                <div
                  className={`flex items-start gap-2.5 rounded border-2 border-black p-3 text-xs font-mono font-medium ${
                    formStatus === 'success' ? 'bg-[#d8ee57] text-black shadow-[3px_3px_0px_#000000]' : 'bg-[#ffc8c8] text-black shadow-[3px_3px_0px_#000000]'
                  }`}
                >
                  {formStatus === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{formFeedback}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-black/75">
                  <Sparkles size={12} className="text-black" />
                  <span>Verified EmailJS Dispatch direct to Haris's Gmail</span>
                </div>

                <button
                  type="submit"
                  disabled={formStatus === 'sending'}
                  className="mac-button flex items-center justify-center gap-2 rounded border-2 border-black bg-black px-6 py-2.5 font-mono text-xs font-bold text-white hover:bg-[#222222] disabled:opacity-50 cursor-pointer shadow-[3px_3px_0px_#000000]"
                >
                  {formStatus === 'sending' ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Transmitting to Gmail...
                    </>
                  ) : formStatus === 'success' ? (
                    <>
                      <Check size={14} /> Transmission Delivered!
                    </>
                  ) : (
                    <>
                      <Send size={14} /> DISPATCH MESSAGE (↵ Return)
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Vintage Macintosh Footer Status */}
            <div className="flex flex-wrap items-center justify-between border-t-2 border-black/20 pt-2.5 text-[10px] font-bold text-black/60">
              <span>Encoding: MacRoman / UTF-8</span>
              <span>Encryption: TLS 1.3 · Verified Service ID service_c2c20mq</span>
              <span>Host: Studio Workstation</span>
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW 6: Trash (Easter Egg)
            ========================================================================= */}
        <MacWindow
          id="trash"
          title="Trash — 3 discarded drafts"
          isOpen={windows.trash}
          onClose={() => closeWindow('trash')}
          zIndex={zIndices.trash}
          onFocus={() => bringToFront('trash')}
          defaultPos={{ x: 200, y: 150 }}
          defaultSize={{ width: 480, height: 320 }}
        >
          <div className="space-y-4">
            <div className="border-b border-black/20 pb-2">
              <h3 className="font-mono text-sm font-bold">Trash Directory (System Waste)</h3>
              <p className="font-mono text-xs text-black/60">Items discarded during the creative design journey.</p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 rounded border border-black/30 bg-white p-2">
                <Trash2 size={14} className="text-black/50" />
                <span>Over-complicated_3D_Hero_Concept_v3.fig</span>
              </div>
              <div className="flex items-center gap-2 rounded border border-black/30 bg-white p-2">
                <Trash2 size={14} className="text-black/50" />
                <span>Unusable_Cryptic_Interface_v1.proto</span>
              </div>
              <div className="flex items-center gap-2 rounded border border-black/30 bg-white p-2">
                <Trash2 size={14} className="text-black/50" />
                <span>Endless_Critique_Coffee_Cup_empty.png</span>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.click();
                  closeWindow('trash');
                }}
                className="mac-button rounded border border-black bg-white px-3 py-1 font-mono text-xs font-bold hover:bg-black hover:text-white cursor-pointer"
              >
                Empty Trash &amp; Close
              </button>
            </div>
          </div>
        </MacWindow>

        {/* =========================================================================
            WINDOW: Games.app (Chrome Dino Runner & Snakes & Ladders)
            ========================================================================= */}
        <MacWindow
          id="games"
          title="Games.app — Dino & Snakes Arcade"
          isOpen={windows.games}
          onClose={() => closeWindow('games')}
          zIndex={zIndices.games}
          onFocus={() => bringToFront('games')}
          defaultPos={{ x: 160, y: 55 }}
          defaultSize={{ width: 580, height: 540 }}
        >
          <RetroGamesArcade isOffline={isOffline} />
        </MacWindow>

        {/* =========================================================================
            WINDOW: Disclaimer.fldr (Parody & YouTube Fair-Use Notice)
            ========================================================================= */}
        <MacWindow
          id="disclaimer"
          title="Disclaimer.fldr — Dark Comedy, Parody & Fair-Use"
          isOpen={windows.disclaimer}
          onClose={() => closeWindow('disclaimer')}
          zIndex={zIndices.disclaimer}
          onFocus={() => bringToFront('disclaimer')}
          defaultPos={{ x: 140, y: 50 }}
          defaultSize={{ width: 600, height: 470 }}
        >
          <div className="space-y-3.5 font-mono text-xs text-[#111111] dark:text-zinc-100">
            <div className="rounded border-2 border-black bg-[#e03a3e] p-3 text-white shadow-[3px_3px_0px_#000]">
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Dark Comedy, Parody &amp; Fair-Use Legal Disclaimer
              </h2>
              <p className="mt-1 text-[11px] font-medium text-white/90">
                100% Satirical Dark-Comedy Studio · Non-Commercial Parody · Zero Piracy
              </p>
            </div>

            <div className="rounded border-2 border-black bg-[#d8ee57] p-3.5 shadow-[3px_3px_0px_#000]">
              <h3 className="font-bold uppercase text-black">1. &quot;Haris-Tosh 7.5&quot; Hardware &amp; OS Parody</h3>
              <p className="mt-1 leading-relaxed text-black/85">
                This 3D retro workstation and desktop interface is an original creative parody inspired by vintage
                personal computers. It is <strong>not</strong> an official Apple Inc. product and is not affiliated with,
                endorsed by, or sponsored by Apple Inc.
              </p>
            </div>

            <div className="rounded border-2 border-black bg-white dark:bg-[#111318] p-3.5 shadow-[3px_3px_0px_#000]">
              <h3 className="font-bold uppercase text-black dark:text-[#d8ee57]">
                2. 3D Scale Models &amp; Virtual Pet Parody
              </h3>
              <p className="mt-1 leading-relaxed text-black/80 dark:text-zinc-300">
                All 3D shelf collectibles (including the 1:18 Ferrari F40 scale model and retro electronics props) and
                the Virtual Felix screenmate cat are original, non-commercial <strong>fan-art parody sculptures</strong>{' '}
                created solely as personal studio decor. No official trademarks, commercial merchandise, or downloadable
                IP assets are sold or claimed.
              </p>
            </div>

            <div className="rounded border-2 border-black bg-white dark:bg-[#111318] p-3.5 shadow-[3px_3px_0px_#000]">
              <h3 className="font-bold uppercase text-black dark:text-[#d8ee57]">
                3. Books &amp; Framed Wall Posters (Parody &amp; Mood-Board Tribute)
              </h3>
              <p className="mt-1 leading-relaxed text-black/80 dark:text-zinc-300">
                All miniature 3D books on the shelf and framed wall posters inside the 3D room are{' '}
                <strong>transformative visual parodies and artistic homage</strong> representing creative influences.
                No full books, printable artwork, or commercial reproductions are hosted, distributed, or monetized.
              </p>
            </div>

            <div className="rounded border-2 border-black bg-white dark:bg-[#111318] p-3.5 shadow-[3px_3px_0px_#000]">
              <h3 className="font-bold uppercase text-black dark:text-[#d8ee57]">
                4. Music, 8-Bit Synth &amp; YouTube TV Streams (Fair Use)
              </h3>
              <p className="mt-1 leading-relaxed text-black/80 dark:text-zinc-300">
                Background 8-bit chiptune audio is a synthesized WebAudio parody tribute, and all videos on the room&apos;s
                wall-mounted TV stream directly via the official <strong>YouTube Embed Player</strong>. No copyrighted
                MP3, audio, or video files are downloaded, re-hosted, or monetized.
              </p>
            </div>

            <div className="space-y-2 rounded border-2 border-black bg-[#f4f4f0] dark:bg-[#18181f] p-3.5 text-[11px] leading-relaxed font-medium text-black/85 dark:text-zinc-300">
              <p>
                This website is a personal portfolio created for non-commercial purposes. Some content is presented as
                parody, satire, and dark comedy, and should not be taken literally or as professional, legal, or
                personal advice.
              </p>
              <p>
                All trademarks, logos, brand names, and other references belong to their respective owners. Their use
                here is for commentary, parody, and illustration, and does not imply any affiliation with, endorsement
                by, or sponsorship from those owners. No copyright infringement is intended.
              </p>
              <p>
                My professional work, experience, and results described on this site are accurate to the best of my
                knowledge. The humorous content is separate and is not meant to offend or mislead any person or
                organization.
              </p>
            </div>
          </div>
        </MacWindow>
      </main>
    </div>
            </motion.div>

            {!powerOn && (
              <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#06080a] p-4 text-center font-mono">
                <p className="text-xs font-bold uppercase tracking-widest text-white/60">
                  Macintosh Power OFF
                </p>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.windowOpen();
                    handleTogglePower();
                  }}
                  className="mt-3 rounded border-2 border-[#d8ee57] bg-[#d8ee57] px-3.5 py-1.5 text-xs font-bold text-black shadow-[3px_3px_0px_#000] hover:bg-white cursor-pointer"
                >
                  ⏻ Power ON Macintosh
                </button>
              </div>
            )}

            {/* Dedicated Bottom Cosmic Indigo Glass Bar for Mobile, Landscape Mobile & Car Dashboards */}
            {isFullscreenOs && (
            <div className="mac-safe-bottom flex min-h-[48px] items-center justify-between gap-1.5 border-t border-white/10 bg-[#0d1022]/90 px-2.5 py-2 backdrop-blur-2xl shrink-0 z-40">
              <button
                type="button"
                onClick={() => {
                  retroAudio.windowClose();
                  setViewMode('room');
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full bg-[#dff472] px-3 text-[10px] font-semibold leading-none text-[#0b0e1c] shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#ecff8d] active:scale-95 cursor-pointer"
              >
                <span>↩ Room</span>
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.click();
                    setTvMuted((m) => !m);
                    showHardwareToast(tvMuted ? '🔊 9.1.6 DOLBY ATMOS: ON' : '🔇 9.1.6 DOLBY ATMOS: MUTED');
                  }}
                  className={`inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 text-[10px] font-semibold leading-none backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer ${
                    !tvMuted
                      ? 'border-[#dff472]/40 bg-[#dff472]/15 text-[#dff472]'
                      : 'border-white/12 bg-white/[0.06] text-slate-200'
                  }`}
                >
                  <span>{tvMuted ? '🔇 9.1.6' : '🔊 9.1.6'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.click();
                    handleTogglePower();
                  }}
                  className={`inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 text-[10px] font-semibold leading-none backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer ${
                    powerOn
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-400/35 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  <span>⏻ {powerOn ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>
            )}
          </motion.div>
          )}
        </React.Fragment>
      )}
      </AnimatePresence>
    </div>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;