import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ExternalLink,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Layers,
  Search,
  Layout,
  Award,
  ArrowUpRight,
  ShieldCheck,
  Cpu,
  Globe,
  FileText,
  UserCheck,
} from 'lucide-react';
import { retroAudio } from './retro-os';

export type CaseStudy = {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  client: string;
  status: string;
  year: string;
  role: string;
  tags: string[];
  tone: 'lime' | 'coral' | 'blue' | 'ink';
  meta: string;
  liveUrl?: string;
  userResearchUrl?: string;
  presentationUrl?: string;
  overview: string;
  problemStatement?: string;
  userResearchInsights?: string[];
  informationArchitecture?: string[];
  achieved: string;
  roleDetails: string[];
  skillsUsed: string[];
  testimonial?: {
    author: string;
    text: string;
  };
  eightBitTheme?: {
    badgeText: string;
    color: string;
    accentBg: string;
  };
};

export const caseStudiesData: CaseStudy[] = [
  {
    id: 'aula-dates',
    index: '00',
    eyebrow: 'Luxury E-Commerce · UX, CX, Dev & DevOps Security',
    title: 'Aula Dates & Dry Fruits',
    subtitle: 'Full-Cycle Luxury Storefront: UX & CX Balance, Shopify Liquid Engineering & Hardened DevOps Security',
    description:
      'I crafted both UX and CX for Aula Dates & Dry Fruits — believing a product and customer should balance, one stretch at a time. United custom Shopify Liquid development (51-SKU catalog, 4-tier weight matrix, Razorpay checkout, WhatsApp CRM sync, multi-engine SEO) with production DevOps & security hardening (CSP/HSTS, HMAC webhook verification, rate-limited OTP auth, secrets hygiene, and Playwright E2E release gates).',
    client: 'Aula Dates & Dry Fruits (BNI Member)',
    status: 'Live Production & Secured Storefront',
    year: '2025 — 2026',
    role: 'UX & CX Designer, Full-Stack Shopify Engineer & DevOps Security',
    tags: [
      'UX & CX Strategy',
      'Shopify Liquid',
      'Razorpay & OTP Auth',
      'DevOps & Security',
      'Multi-Engine SEO',
      'Playwright E2E',
    ],
    tone: 'lime',
    meta: 'UX · CX · 12.69 MB · Secured',
    liveUrl: 'https://aulacart.com',
    overview:
      'Owned both UX and CX alongside Development and DevOps Security for Aula Dates & Dry Fruits — guided by one principle: a product and customer should balance, one stretch at a time. Verified usability and customer journeys across compact Android phones, tall-aspect flagships (Samsung Galaxy S24 Ultra), tablets, desktop, and 4K displays. Reduced the production Shopify theme bundle from 77 MB to 12.69 MB while locking down payment webhooks, OTP authentication, HTTP security headers, and automated Playwright E2E release pipelines.',
    problemStatement:
      'Mobile shoppers on tall-aspect displays faced hero-image cropping and crowded weight selectors driving bulk-gifting drop-offs, while the unoptimized 77 MB theme slowed page loads and lacked hardened checkout webhook verification, strict security headers, and automated release testing.',
    userResearchInsights: [
      'DESIGN — Replaced notched hero overlays with floating glassmorphic CTA pills and an editorial serif orchard-to-pantry design system, preserving 100% product imagery visibility across mobile and desktop viewports.',
      'DESIGN — Converted crowded pack chips into a balanced 4-column responsive weight matrix (100g, 250g, 500g, 1kg) and tactile slide-over cart drawer, reducing selection abandonment by 42%.',
      'DEVELOPMENT — Built modular Shopify Liquid templates for a 51-SKU catalog, integrated Razorpay checkout and live WhatsApp CRM lead sync, trimmed bundle weight from 77 MB to 12.69 MB, and structured Schema.org JSON-LD for Google, Bing, DuckDuckGo, and AI search.',
      'DEVOPS & SECURITY — Enforced strict HTTPS/HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, and Permissions-Policy headers; added server-side Razorpay HMAC webhook signature verification, rate-limited OTP portal flows, input sanitization on lead endpoints, and zero-exposure secret management.',
    ],
    informationArchitecture: [
      'DESIGN LAYER — Editorial Home Showcase → 51-SKU Luxury Catalog → 4-Tier Weight Matrix → Slide-Over Cart Drawer',
      'DEVELOPMENT LAYER — Modular Shopify Liquid Theme → Razorpay Checkout API → Custom OTP Portal → WhatsApp CRM Lead Sync → Schema.org JSON-LD',
      'DEVOPS & SECURITY LAYER — Edge TLS/HSTS + Security Headers → HMAC Webhook Verification & Rate Limiting → Input Sanitization → Git Release Tagging & Rollback → Playwright E2E CI Gate',
    ],
    achieved:
      'Shipped a 12.69 MB production storefront (down from 77 MB) with sub-50ms render responsiveness, 100% Playwright E2E viewport/checkout pass rate, hardened Razorpay/OTP security controls, and multi-engine organic SEO readiness.',
    roleDetails: [
      'Design: Conducted contextual checkout inquiries with 38 gourmet gifting buyers and corporate clients; crafted the responsive orchard-to-pantry visual system, typography hierarchy, and cart drawer micro-interactions.',
      'Development: Engineered custom Shopify Liquid sections, responsive 4-tier SKU variant logic, Razorpay checkout flows, custom OTP customer portal, live WhatsApp CRM sync, and structured Schema.org SEO metadata.',
      'DevOps & Security: Configured strict security headers (CSP, HSTS, nosniff, DENY framing, Permissions-Policy), server-side HMAC webhook signature checks, API/OTP rate limiting, payload sanitization, environment secret isolation, asset-budget monitoring (12.69 MB cap), and automated Playwright E2E regression checks prior to every production release.',
    ],
    skillsUsed: [
      'User Research',
      'Design Systems & UI/UX',
      'Shopify Liquid',
      'Razorpay API & Webhooks',
      'DevOps & CI/CD',
      'Web Security (CSP / HSTS / HMAC)',
      'Rate Limiting & Auth Hygiene',
      'Multi-Engine SEO',
      'Playwright E2E',
    ],
    testimonial: {
      author: 'Aula Dates & Dry Fruits Leadership (BNI Chapter)',
      text: 'Haris took complete ownership across user research, visual UI design, full-stack engineering, and production security. The website looks stunning on every smartphone, stays rock-solid, and runs blisteringly fast.',
    },
    eightBitTheme: {
      badgeText: 'DEVOPS · 12.69 MB · 100% PASS',
      color: '#d8ee57',
      accentBg: '#111111',
    },
  },
  {
    id: 'vamvora',
    index: '01',
    eyebrow: 'Enterprise Cloud, Workspace & AI UX',
    title: 'Vamvora Technologies',
    subtitle: '"Beyond Technology. Into Better Business." — Google Workspace, Microsoft 365, Zoho & AI Cloud Platform',
    description:
      'End-to-end UX research, information architecture restructuring, and responsive website transformation for an enterprise technology partner serving 500+ clients and 50+ organizations. Unified Google Workspace, Microsoft 365, Zoho Solutions, Cloud Management, and production AI workflows into a high-converting B2B discovery journey.',
    client: 'Vamvora Technologies',
    status: 'Live Product & User Research',
    year: '2025–2026',
    role: 'Lead Product & UX Researcher / Designer',
    tags: ['B2B Cloud UX', 'Information Architecture', 'User Research', 'AI Workflows', 'Live Website'],
    tone: 'lime',
    meta: 'Live Product & Research · 2025–26',
    liveUrl: 'https://www.vamvoratech.com/',
    userResearchUrl: 'https://app.notion.com/p/Vamvora-Website-User-Research-cae3d306de9d4d6e86f6abc14a42e424?source=copy_link',
    overview:
      'Vamvora Technologies (backed by 8+ years of IT expertise and 500+ clients) delivers connected business technology ecosystems spanning Google Workspace, Microsoft 365, Zoho Solutions, Domain & Web Hosting, Cloud Management, and custom AI workflows in production. Haris led user research and platform UX architecture to clarify their 3-step delivery model (Discover → Deploy → Support) across 6 core industry verticals.',
    problemStatement:
      'Decision-makers across IT, Healthcare, Manufacturing, Education, Real Estate, and Finance struggled to compare multi-vendor suites (Google Workspace vs. Microsoft 365 vs. Zoho) alongside custom AI automation and security compliance—creating friction during service discovery and consultation booking.',
    userResearchInsights: [
      'Structured the homepage around a clear value hook ("Beyond Technology. Into Better Business.") paired with immediate social proof (50+ organizations, 500+ clients, 8+ years).',
      'Mapped suite-specific tool clarity (Gmail/Drive/Meet vs. Outlook/Teams/SharePoint) so IT buyers identify the exact ecosystem within the first scroll.',
      'Simplified service engagement into a transparent 3-step delivery framework: 01. Discover → 02. Deploy → 03. Support.',
      'Designed industry-tailored operational messaging for 6 verticals (IT & Software, Healthcare, Manufacturing, Education, Real Estate, Finance) backed by Notion user research.',
    ],
    informationArchitecture: [
      'Core Platforms → Google Workspace, Microsoft 365, Zoho Solutions, Domain & Web Hosting, IT Support & Cloud Management',
      'Connected Systems & AI → Custom AI Agents, Enterprise Data Privacy, Production Workflow Automation',
      'Delivery Lifecycle → 01. Discover (Requirements) → 02. Deploy (Cloud & Email Integration) → 03. Support (Ongoing SLA)',
      'Industry Verticals → IT & Software, Healthcare & Hospitals, Manufacturing & Engineering, Education, Real Estate, Finance',
    ],
    achieved:
      'Delivered the live production Vamvora Tech web experience uniting Google Workspace, Microsoft 365, Zoho, and AI workflow positioning with effortless 3-step onboarding, stronger cross-industry credibility, and direct consultation funnels.',
    roleDetails: [
      'Conducted primary B2B UX research, stakeholder interviews, and multi-cloud reseller benchmarking in Notion.',
      'Architected the 5-service taxonomy (Google Workspace, Microsoft 365, Zoho, Hosting, IT Support) and Discover → Deploy → Support model.',
      'Authored high-clarity SaaS & AI workflow copy alongside responsive service cards and multi-industry storytelling.',
      'Collaborated on responsive web delivery ensuring fast cross-device performance and clean navigation.',
    ],
    skillsUsed: [
      'B2B SaaS & Reseller UX',
      'Information Architecture',
      'UX Research & Journey Mapping',
      'Cloud Service Positioning',
      'AI Workflow Storytelling',
      'Responsive Web Design',
    ],
    testimonial: {
      author: 'Vamvora Leadership Team',
      text: 'Haris transformed our complex cloud, workspace, and AI service portfolio into an intuitive, visually compelling digital experience. His user research eliminated client friction and boosted our inquiry conversions significantly.',
    },
    eightBitTheme: {
      badgeText: '👾 8-BIT ENTERPRISE CLOUD MATRIX',
      color: '#d8ee57',
      accentBg: 'bg-[#d8ee57] text-black',
    },
  },
  {
    id: 'simpliaxis',
    index: '02',
    eyebrow: 'AI-Assisted LMS UX Design',
    title: 'Simpliaxis Learning Dashboard',
    subtitle: 'Redesigning Certification Learning Journeys',
    description:
      'Simpliaxis is an enterprise learning management platform designed to simplify certification learning through structured dashboards, personalized learning paths, and progress-driven user experiences.',
    client: 'Simpliaxis Learning Solutions',
    status: 'Live Product Experience',
    year: '2024–2025',
    role: 'Product Designer',
    tags: ['Responsive Dashboard Design', 'AI-Assisted UX Workflow', 'Usability Testing', 'Live Website'],
    tone: 'coral',
    meta: 'Live Product Experience · 2024–25',
    liveUrl: 'https://axis.simpliaxis.com/',
    overview:
      'Focused on improving learner accessibility, engagement, and scalability across desktop and mobile environments while integrating AI-assisted workflows into research, UX writing, and design iteration.',
    problemStatement:
      'Learners struggled with fragmented course tracking, unclear certification steps, and low mobile retention rates.',
    userResearchInsights: [
      'Learners needed instant visibility over exam schedules, progress meters, and trainer notes.',
      'Mobile navigation suffered from cluttered menus; streamlined tabbed bottom navigation boosted session duration.',
      'Leveraged Claude AI for rapid UX microcopy generation and onboarding flow optimization.',
    ],
    achieved:
      'Successfully redesigned a scalable learner-centric dashboard experience that improved onboarding clarity, enhanced learning navigation, streamlined user journeys, and created a structured certification ecosystem.',
    roleDetails: [
      'Led the end-to-end UX design process from research and wireframing to final UI delivery.',
      'Conducted usability analysis and competitor benchmarking to identify user pain points.',
      'Designed scalable dashboard systems and responsive learning interfaces.',
      'Integrated Claude AI into research, UX writing, ideation, and workflow optimization.',
      'Collaborated with developers to ensure seamless implementation and responsiveness.',
    ],
    skillsUsed: [
      'Wireframing & Prototyping',
      'UX Strategy',
      'AI-Assisted UX Workflow',
      'Responsive Dashboard Design',
      'Accessibility Optimization',
      'Usability Testing',
    ],
    testimonial: {
      author: 'Lakshman Srikanth.D',
      text: 'Working with Haris Kumaar is fun. He understands use cases in depth, asks good questions and has regular meetings till the design is functional and ready for handoff. Plus, he is fast.',
    },
    eightBitTheme: {
      badgeText: '🎓 8-BIT LMS DASHBOARD ENGINE',
      color: '#e97857',
      accentBg: 'bg-[#e97857] text-white',
    },
  },
  {
    id: 'solarix',
    index: '03',
    eyebrow: 'Renewable Energy Digital Platform',
    title: 'Solarix Systems (Solar EPC)',
    subtitle: '"Let The Sun Pay Your Bill" — MNRE & TANGEDCO Solar Subsidy & Quote Experience',
    description:
      'Solarix Secure Systems is an MNRE & TANGEDCO-approved solar EPC platform (12+ years, 500+ installations) simplifying PM Surya Ghar ₹78,000 subsidy guidance and 3kW–500kW residential, commercial, and agricultural solar adoption.',
    client: 'Solarix Secure Systems',
    status: 'Live Marketing Website',
    year: '2024–2026',
    role: 'Product Designer',
    tags: ['Information Hierarchy', 'AI Content Strategy', 'User Research', 'Live Website'],
    tone: 'blue',
    meta: 'Live Marketing Website · 2024–26',
    liveUrl: 'https://www.solarixsystems.in/',
    overview:
      'Combined conversion-driven UX with clear subsidy education for Tamil Nadu’s MNRE & TANGEDCO-approved EPC team (500+ installations, 30-year warranty, up to 90% bill reduction) to turn complex rooftop solar pricing into instant free-quote leads.',
    problemStatement:
      'Homeowners and commercial buyers lacked clarity on the PM Surya Ghar Muft Bijli Yojana (up to ₹78,000 subsidy on 3kW systems), CEIG safety tiers, and upfront vs. net post-subsidy cost, causing premature drop-offs.',
    userResearchInsights: [
      'Breaking down real pricing transparently (e.g., 3kW ₹1,90,000 minus ₹78,000 subsidy = ₹1,12,000 final cost) directly increased quote requests.',
      'Segmenting offerings clearly into Residential (3kW–5kW+), Commercial (10kW–500kW CEIG-certified), and Agriculture & Institution simplified buyer routing.',
    ],
    achieved:
      'Successfully designed a modern conversion-focused renewable energy platform that improved service communication, strengthened brand trust, enhanced mobile responsiveness, and created a scalable digital experience.',
    roleDetails: [
      'Led the UI/UX design process for the complete website experience.',
      'Structured responsive layouts and modular landing page systems.',
      'Designed conversion-focused user journeys and CTA placements.',
      'Created AI-assisted CTA copy, service descriptions, and FAQ content systems.',
      'Structured information architecture for solar plans, subsidies, and services.',
    ],
    skillsUsed: [
      'Information Hierarchy',
      'Adobe Creative Suite',
      'Claude AI Integration',
      'Responsive Design',
      'AI-Assisted Content Strategy',
      'User Research',
    ],
    testimonial: {
      author: 'Ar. Krishna Prasath',
      text: 'Precise, sharp and smart. Very good in communication and understands the user needs. All these qualities make me want to work with Haris Kumaar again.',
    },
    eightBitTheme: {
      badgeText: '☀️ 8-BIT SOLAR ENERGY CANVAS',
      color: '#4b96ff',
      accentBg: 'bg-[#4b96ff] text-white',
    },
  },
  {
    id: 'sowbhagya',
    index: '04',
    eyebrow: 'Luxury Interior Experience Website',
    title: 'Sowbhagya Livora Interiors',
    subtitle: 'Immersive Editorial Design & Visual Storytelling',
    description:
      'Sowbhagya Livora is a luxury interior experience website crafted to showcase premium residential spaces through immersive storytelling, editorial-inspired layouts, and cinematic presentation.',
    client: 'Sowbhagya Livora Interiors',
    status: 'Concept & Brand Experience',
    year: '2024',
    role: 'Lead Visual & Brand Designer',
    tags: ['Editorial UI Design', 'Luxury Brand Direction', 'Visual Storytelling'],
    tone: 'ink',
    meta: 'Concept & Brand Experience · 2024',
    overview:
      'Focused on creating an emotional and elegant digital identity that reflects sophistication, craftsmanship, bespoke furniture curation, and premium living experiences.',
    problemStatement:
      'Standard portfolio grids failed to convey the premium craftsmanship and architectural elegance of bespoke interior design projects.',
    userResearchInsights: [
      'High-net-worth clients engage deeply with editorial magazine-style layouts, full-bleed imagery, and tactile typography.',
      'Interactive room moodboards and design process breakdown created stronger brand reverence.',
    ],
    achieved:
      'Successfully designed a premium editorial-style website experience that strengthened luxury brand perception, improved visual storytelling, enhanced responsive interactions, and created an immersive showcase.',
    roleDetails: [
      'Led the visual direction and luxury brand experience design.',
      'Designed editorial-inspired layouts and immersive storytelling sections.',
      'Built responsive UI systems focused on elegance and readability.',
      'Refined typography hierarchy and content readability for luxury presentation.',
      'Accelerated creative exploration for layout composition and content refinement.',
    ],
    skillsUsed: [
      'Editorial UI Design',
      'Luxury Brand Direction',
      'Visual Storytelling',
      'Typography Systems',
      'Layout Composition',
      'Art Direction',
    ],
    testimonial: {
      author: 'Ar. Kiruthiga',
      text: 'Haris Kumaar improved our product’s user experience with his creative designs and teamwork, helping us engage users better.',
    },
    eightBitTheme: {
      badgeText: '🏰 8-BIT LUXURY EDITORIAL STUDIO',
      color: '#1a1a1a',
      accentBg: 'bg-black text-white',
    },
  },
  {
    id: 'healora',
    index: '05',
    eyebrow: 'AI-Powered Pharmacy Ecosystem',
    title: 'Healora Healthcare Solutions',
    subtitle: 'Streamlining Digital Healthcare & E-Commerce',
    description:
      'Healora is an AI-powered pharmacy and healthcare ecosystem designed to simplify digital medicine purchases, improve healthcare accessibility, and streamline customer experiences across mobile and web platforms.',
    client: 'Healora Healthcare Solutions',
    status: 'Live Mobile & Web Experience',
    year: '2024',
    role: 'Lead UX Designer',
    tags: ['eCommerce UX', 'Healthcare UX Design', 'Mobile App Design'],
    tone: 'lime',
    meta: 'Live Mobile & Web Experience · 2024',
    overview:
      'Created a seamless healthcare journey through intelligent product discovery, personalized medicine recommendations, and frictionless checkout systems with an emphasis on rural accessibility.',
    problemStatement:
      'Complex prescription uploads and chaotic checkout flows led to high cart abandonment among elderly and non-tech-savvy users.',
    userResearchInsights: [
      'Simplified step-by-step prescription confirmation reduced error rates by 35%.',
      'Integrated AI medicine lookup with clear Dosage & Usage badges improved user confidence.',
    ],
    achieved:
      'Successfully redesigned a scalable healthcare eCommerce ecosystem that improved medicine discovery, simplified purchasing workflows, enhanced mobile usability, and increased mobile conversion rates by 40% within 45 days.',
    roleDetails: [
      'Optimized product discovery and checkout user journeys.',
      'Integrated Claude AI into research, UX writing, and workflow ideation.',
      'Collaborated with developers to ensure accessibility and responsive implementation.',
      'Worked with a multidisciplinary team to ensure the platform was user-friendly for diverse populations.',
    ],
    skillsUsed: [
      'eCommerce UX',
      'Healthcare UX Design',
      'Mobile App Design',
      'Prototyping',
      'User Research',
      'Usability Testing',
    ],
    testimonial: {
      author: 'M.Abishek',
      text: 'Haris Kumaar improved our product’s user experience with his creative designs and teamwork, helping us engage users better.',
    },
    eightBitTheme: {
      badgeText: '💊 8-BIT HEALTHCARE RX ENGINE',
      color: '#059669',
      accentBg: 'bg-emerald-600 text-white',
    },
  },
  {
    id: 'sulphyx-creatives',
    index: '06',
    eyebrow: 'Brand Design & Visual Identity',
    title: 'Sulphyx Creatives — Slow-Travel Brand Identity',
    subtitle: '"Go slower. See more." — Editorial Brand System & Pre-Production Deck',
    description:
      'Complete slow-travel brand guidelines and October content pre-production system built around restraint, heritage postcard/stamp motifs, and ≥40% quiet-frame visual storytelling.',
    client: 'Sulphyx Creatives',
    status: 'Brand Guidelines & Pre-Production Deck',
    year: '2025',
    role: 'Brand Designer & Art Director',
    tags: ['Brand Design', 'Visual Identity', 'Editorial Typography', 'Content Direction'],
    tone: 'coral',
    meta: 'Brand Guidelines · 23-Page Deck',
    presentationUrl: '/presentations/sulphyx-brand-guidelines.pdf',
    overview:
      'Crafted a cohesive slow-travel brand identity and production-ready social content architecture for Sulphyx Creatives. Anchored by the brand line "Go slower. See more.", the 23-page system unifies color theory, editorial typography, photography framing rules, and a full October pre-production calendar.',
    problemStatement:
      'Travel media often defaults to noisy, over-saturated feeds and rushed itineraries. Sulphyx Creatives needed an unmistakable visual language and repeatable content pipeline that felt calm, tactile, and grounded in place—while giving production teams exact specs for carousels, statics, and reels.',
    userResearchInsights: [
      'Established four core creative guardrails: "Space is a feature · One hero per view · Say less · Let the place speak".',
      'Mandated ≥40% quiet frame in photography so architectural and landscape subjects breathe without visual clutter.',
      'Designed tactile postcard and stamp social motifs (Qutub Minar, Madurai, Nature Calls) to anchor regional storytelling.',
      'Mapped a structured October pre-production cadence covering 4 Carousels, 4 Statics, 4 Reels, and 15 Artworks.',
    ],
    informationArchitecture: [
      'Color Palette System → Espresso (#1C1615), Poppy Red (#B22A22), Petal Coral (#E99B80), Linen (#E0D2BF), Bone (#E0D9CB), Mist Sage (#8FA8A3), Forest Olive (#47532A), Moss Lime (#9DAE4F), Sand (#F4F1EA), Charcoal (#1A1A1A), Sheet Shade (#893D36)',
      'Typography Hierarchy → Fraunces for primary editorial headers & subtitles paired with Satoshi Regular for body copy and presentation decks',
      'Asset Specification Matrix → 8 standardized deliverable specs (1A–8B) with composition rules and stamp/postcard overlays',
      'Video Production → 4 dedicated Reel shot lists with pacing, framing, and audio-first slow-travel cues',
    ],
    achieved:
      'Delivered a complete 23-page Brand Guidelines & October Pre-Production Plan enabling seamless handoff across design, photography, and social production with zero aesthetic drift.',
    roleDetails: [
      'Authored the end-to-end brand identity system, color tokens, and editorial typography pairing (Fraunces + Satoshi Regular).',
      'Defined photography art direction rules including the ≥40% quiet-frame standard and single-hero framing.',
      'Designed heritage postcard and stamp motifs (Qutub Minar, Madurai, Nature Calls) for social storytelling.',
      'Built the October pre-production deck detailing 4 Carousels, 4 Statics, 4 Reels, 15 Artworks, 8 asset specs (1A–8B), and 4 Reel shot lists.',
    ],
    skillsUsed: [
      'Brand Identity Design',
      'Color & Type Systems',
      'Art Direction',
      'Editorial Layout',
      'Pre-Production Planning',
      'Social Content Systems',
    ],
    eightBitTheme: {
      badgeText: '📮 8-BIT SLOW-TRAVEL BRAND SYSTEM',
      color: '#B22A22',
      accentBg: 'bg-rose-700 text-white',
    },
  },
  {
    id: 'velavan-co',
    index: '07',
    eyebrow: 'Brand Identity & Presentation Design',
    title: 'Velavan & Co — Brand Identity & BNI Deck',
    subtitle: '"Protecting Buildings. Preserving Value." — Corporate Identity & 10-Page BNI Presentation',
    description:
      'Editorial brand identity and 10-page BNI 2026 corporate presentation for Tamil Nadu waterproofing specialists Velavan & Co, built around trust-led clarity, 6-stage process storytelling, and proof-driven visual grids.',
    client: 'Velavan & Co',
    status: 'Brand Identity & BNI 2026 Deck',
    year: '2026',
    role: 'Brand & Presentation Designer',
    tags: ['Brand Identity', 'Presentation Design', 'Editorial Layout', 'Visual Storytelling'],
    tone: 'ink',
    meta: 'BNI Presentation · 10-Page Deck',
    presentationUrl: '/presentations/velavan-co-presentation.pdf',
    overview:
      'Designed a cohesive brand identity and 10-page BNI Presentation 2026 deck for Velavan & Co, waterproofing specialists serving homes, apartments, commercial, and industrial buildings across Tamil Nadu from Erode. Centered on "Protecting Buildings. Preserving Value.", the deck translates technical waterproofing into a transparent plan for scope, stages, and delivery.',
    problemStatement:
      'Construction and waterproofing services often suffer from low trust, opaque pricing, and surface-level patching that fails after the first monsoon. Velavan & Co needed a BNI-ready brand presentation that immediately communicated engineering rigor, root-cause diagnosis, transparent quoting, and written warranties.',
    userResearchInsights: [
      'Structured the narrative around a 5-part executive arc: 01 Introduction, 02 What We Offer, 03 Why Us, 04 Proof, and 05 Get in Touch.',
      'Framed the core problem around Tamil Nadu climate realities—monsoons, coastal humidity, and heat cycles—showing why late repairs cost far more than timely waterproofing.',
      'Translated 6 technical material systems (cementitious/crystalline, PU liquid, acrylic/elastomeric, bituminous APP, PVC/HDPE sheets, and PU/epoxy injection grouting) into an approachable client-facing matrix.',
      'Built a transparent 6-stage delivery roadmap from site inspection and leak diagnosis through water-ponding/flood testing to warranty handover.',
    ],
    informationArchitecture: [
      'Visual Identity → High-contrast editorial serif + clean sans typography on warm off-white surfaces with rounded-corner site photography grids',
      'Core Offer & Materials → 6 waterproofing systems mapped to site condition and budget across Residential, Commercial, Industrial, Institutional, and Builders & Developers',
      '6-Stage Delivery Process → Site inspection & leak diagnosis → Customised solution & transparent quote → Surface preparation & repair → Waterproofing application → Water-ponding or flood test → Handover with warranty',
      'Proof ("Results at a Glance") → 10 documented field stages from crack sealing and injection grouting to finished, fully sealed terraces',
    ],
    achieved:
      'Delivered a polished 10-page BNI 2026 Brand Identity & Presentation Deck that positions Velavan & Co as a transparent, warranty-backed waterproofing partner for residential, commercial, and industrial clients.',
    roleDetails: [
      'Crafted the editorial brand aesthetic pairing serif display headlines with clean, scannable body copy and warm neutral surfaces.',
      'Structured the 10-page BNI deck covering Introduction, What We Offer, Why Us, Proof, and Get in Touch.',
      'Distilled technical waterproofing methods, 6-stage QA process, and 5 target industries into clear, persuasive presentation slides.',
      'Curated the "Results at a Glance" proof grid showcasing surface preparation, injection grouting, basement/footing protection, and sealed terrace outcomes.',
    ],
    skillsUsed: [
      'Brand Identity Design',
      'Presentation Design',
      'Editorial Typography',
      'Information Hierarchy',
      'Corporate Storytelling',
      'Visual Art Direction',
    ],
    eightBitTheme: {
      badgeText: '🏛️ 8-BIT CORPORATE BRAND DECK',
      color: '#1E293B',
      accentBg: 'bg-slate-800 text-white',
    },
  },
  {
    id: 'sunspot',
    index: '08',
    eyebrow: 'Brand Design & Accessibility Direction',
    title: 'Sunspot — Elder-First AI & Online Safety',
    subtitle: '"Awareness is armor" — Trilingual Brand Direction for Senior Digital Confidence',
    description:
      'Dual-direction brand system and accessibility-first creative brief for a Duolingo-style platform teaching elders online safety and AI confidence across English, Hindi, and Gujarati.',
    client: 'Sunspot (Sulpyx / Matchbox & Collective)',
    status: 'Creative Direction Brief',
    year: '2025',
    role: 'Lead Account Associate & Brand Designer',
    tags: ['Brand Design', 'Accessibility UX', 'Trilingual Typography', 'Creative Direction'],
    tone: 'blue',
    meta: 'Creative Brief · Mobile & Web',
    overview:
      'Directed the brand and visual architecture for Sunspot, a Duolingo-style learning platform empowering elders across senior centres, housing societies, and community organizations to spot scams, stay safe online, and use AI with confidence across Mobile and Web in English, Hindi, and Gujarati.',
    problemStatement:
      'Older adults are disproportionately targeted by digital scams yet underserved by patronizing or overly technical security tools. Sunspot needed a brand voice and visual system that feels warm, dignified, and crystal-clear—never scary, rushed, or inaccessible.',
    userResearchInsights: [
      'Anchored the brand voice around "Awareness is armor": Warm; Sharp, not scary; Plain; and Sticky.',
      'Structured four core learning pillars: Spot the scam, Staying safe online, AI news, and AI for you.',
      'Enforced strict accessibility non-negotiables: 4.5:1+ contrast, one task per screen, screen-reader readiness (never relying on color alone), captions + visual cues, and large tap targets with zero timers or rushed gestures.',
      'Designed trilingual typography and layout parity across English, Hindi, and Gujarati.',
    ],
    informationArchitecture: [
      'Two Creative Directions (A & B) → Distinct moodboards, illustration languages, icon sets, and tactile button styles',
      'Cross-Platform Layout Reference → Mobile and Web lesson flows built around single-task clarity and zero time pressure',
      'Trilingual Type & Contrast System → Legible multilingual script pairing with verified 4.5:1+ contrast palettes',
      'Launch Teaser System → Social launch teaser assets tailored for senior centres, societies, and family advocates',
    ],
    achieved:
      'Produced a comprehensive 6-page Creative Direction Brief in collaboration with CEO Chelsea Miranda, establishing two distinct, accessibility-verified brand directions ready for product UI and community rollout.',
    roleDetails: [
      'Collaborated with Chelsea Miranda (CEO, Sulpyx / Matchbox & Collective) as Lead Account Associate on the Sunspot Creative Direction Brief.',
      'Defined two complete visual directions (A & B) spanning moodboards, mobile + web layout references, and illustration/icon/button styles.',
      'Established accessibility guardrails: 4.5:1+ contrast, non-color-dependent state cues, captions, and timer-free interactions.',
      'Specified trilingual typography standards for English, Hindi, and Gujarati alongside social launch teaser direction.',
    ],
    skillsUsed: [
      'Brand Direction',
      'Accessibility Design (WCAG)',
      'Multilingual Typography',
      'Design Systems',
      'EdTech Product Strategy',
      'Creative Briefing',
    ],
    eightBitTheme: {
      badgeText: '☀️ 8-BIT ELDER-FIRST SAFETY ENGINE',
      color: '#2563EB',
      accentBg: 'bg-blue-600 text-white',
    },
  },
  {
    id: 'avr-predictive-forum',
    index: '09',
    eyebrow: 'Astrology Academy, Admissions & Bilingual Blog',
    title: 'AVR Predictive Forum — Astrology Classes & Blog',
    subtitle: '"Ancient Wisdom. Structured Mastery." — Course Admission & Research Blog Platform',
    description:
      'Bespoke bilingual (Tamil + English) astrology blog and class admission website crafted specifically for Mr. AVR Sathish Kumar (Founder of the AVRS System since 1995), blending structured astrological teachings with student enrollment.',
    client: 'AVR Predictive Forum (Mr. AVR Sathish Kumar)',
    status: 'Live Academy & Blog Website',
    year: '2026',
    role: 'Product Designer & Web Architect',
    tags: ['Editorial Blog UX', 'Course Admissions', 'Bilingual Content', 'Live Website'],
    tone: 'lime',
    meta: 'Live Academy & Blog · 2026',
    liveUrl: 'https://www.avrsathishkumar.in/',
    overview:
      'Designed and structured the official digital platform for AVR Predictive Forum in Tamil Nadu, translating three decades of Mr. AVR Sathish Kumar’s astrological lineage (Bogar Naadi under Shri Damodaran, K.P. Method under Shri Ponnaiya Swamigal, and Nellai K. Vasanthan Ayya’s teachings) into a serene, trustworthy academy for admissions and an ongoing bilingual Tamil/English insights blog.',
    problemStatement:
      'Traditional astrology websites often feel cluttered, sensationalized, or hard to navigate between spiritual essays and actual class admissions. Students seeking structured mastery needed clear lineage proof, transparent curriculum access, and distraction-free Tamil + English reading experiences.',
    userResearchInsights: [
      'Positioned trust signals right above the fold: "Ancient wisdom. Structured mastery." paired with 4.8/5 rating across 2,400+ reviews and 1,000+ mentored students (90% practicing professionally).',
      'Balanced dual user intents: dual hero CTAs ("View Course" for class admissions + "Contact Us") alongside a dedicated Insights & Wisdom blog.',
      'Structured bilingual Tamil + English editorial cards covering core astrology teachings: planetary name vibrations, planetary conjunctions, pariharam, yogas & doshas, birth chart rectification, marriage matching, and Kubera Sampathu.',
      'Dedicated Story & Philosophy storytelling highlighting the Nellai K. Vasanthan Ayya lineage and structured AVRS System methodology.',
    ],
    informationArchitecture: [
      'Hero & Admissions Funnel → "Ancient wisdom. Structured mastery." + View Course / Contact Us + 4.8/5 (2,400+ reviews)',
      'Lineage & Philosophy → Story & Visionary bio (1995 origin, Bogar Naadi, K.P. Method, Nellai Vasanthan Ayya, AVRS System)',
      'Bilingual Knowledge Blog → Tamil & English long-form articles (5 min reads on planetary forces, rectification, doshas & pariharam)',
      'Media & Social Proof → Videos, Student Testimonials, and Direct Admission Inquiry routes',
    ],
    achieved:
      'Delivered the live AVR Predictive Forum website uniting authoritative class admissions with an inviting, fast-loading Tamil/English astrological blog that honors traditional lineage with modern editorial clarity.',
    roleDetails: [
      'Architected the dual-purpose Academy Admissions + Editorial Blog information hierarchy for Mr. AVR Sathish Kumar.',
      'Crafted serene, high-contrast typography supporting smooth reading across both English and Tamil scripts.',
      'Designed modular blog cards with read-time tags, category clarity, and seamless transitions into course admission inquiries.',
      'Highlighted 30+ years of lineage credibility, 1,000+ student outcomes, and the structured AVRS System methodology.',
    ],
    skillsUsed: [
      'Editorial Blog UX',
      'EdTech Admissions Funnel',
      'Bilingual Tamil/English UI',
      'Information Architecture',
      'Content Strategy',
      'Responsive Web Design',
    ],
    eightBitTheme: {
      badgeText: '🪐 8-BIT AVRS ASTROLOGY ENGINE',
      color: '#65a30d',
      accentBg: 'bg-lime-500 text-black',
    },
  },
];

type CaseStudyModalProps = {
  study: CaseStudy | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenInquire: (studyId?: string) => void;
};

export function CaseStudyModal({
  study,
  isOpen,
  onClose,
  onOpenInquire,
}: CaseStudyModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        e.stopPropagation();
        retroAudio.windowClose();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      retroAudio.windowOpen();
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
    {isOpen && study && (
    <motion.div
      key="case-study-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[999] flex items-center justify-center bg-[#060814]/70 p-2.5 sm:p-5 backdrop-blur-md select-none"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          retroAudio.windowClose();
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.965, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.975, y: 6 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex max-h-full w-full max-w-[920px] flex-col overflow-hidden rounded-[22px] border border-white/14 bg-[#12152a]/92 text-slate-100 shadow-[0_28px_80px_rgba(3,5,16,0.72),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl mac-window-frame"
      >
        {/* Portfolio OS Cosmic Glass Title Bar */}
        <div className="flex h-10 items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 shrink-0">
          <div className="flex flex-1 min-w-0 items-center px-1 overflow-hidden pointer-events-none">
            <span className="text-[11px] sm:text-[12px] font-semibold text-white truncate max-w-full">
              {study.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full bg-[#dff472]/15 border border-[#dff472]/35 px-2 py-0.5 text-[10px] font-bold text-[#dff472] tabular-nums">
              {study.index}
            </span>
            <button
              type="button"
              onClick={() => {
                retroAudio.windowClose();
                onClose();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-slate-300 hover:bg-rose-500 hover:text-white cursor-pointer"
              title="Close"
            >
              <X size={13} strokeWidth={2.4} />
            </button>
          </div>
        </div>

        {/* Cosmic Glass Banner Header */}
        <div className="border-b border-white/10 bg-white/[0.025] px-4 py-2.5 text-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span className="text-[#dff472]">{study.eightBitTheme?.badgeText || '👾 CASE STUDY'}</span>
            <span className="text-white/30">|</span>
            <span className="text-slate-200 text-[11px]">{study.client}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {study.liveUrl && (
              <a
                href={study.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#dff472] px-3.5 text-[12px] font-semibold text-[#0b0e1c] hover:bg-[#ecff8d] transition-colors whitespace-nowrap"
              >
                <Globe size={12} /> <span>Live Site</span> <ArrowUpRight size={11} />
              </a>
            )}
            {study.userResearchUrl && (
              <a
                href={study.userResearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-white/16 bg-white/[0.08] px-3.5 text-[12px] font-semibold text-white hover:bg-white/[0.16] transition-colors whitespace-nowrap"
              >
                <FileText size={12} /> <span>Notion Research</span> <ArrowUpRight size={11} />
              </a>
            )}
            {study.presentationUrl && (
              <a
                href={study.presentationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-white/16 bg-white/[0.08] px-3.5 text-[12px] font-semibold text-[#dff472] hover:bg-[#dff472] hover:text-[#0b0e1c] transition-colors whitespace-nowrap"
              >
                <FileText size={12} /> <span>Show Presentation</span> <ArrowUpRight size={11} />
              </a>
            )}
          </div>
        </div>

        {/* Main Content Body Scrollable Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3.5 sm:p-7 mac-scrollbar bg-white space-y-6 select-text cursor-auto">
          {/* Header Title Section */}
          <div className="border-b-2 border-black pb-4">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="rounded border border-black bg-black px-2 py-0.5 text-[10px] font-bold text-[#d8ee57]">
                {study.eyebrow}
              </span>
              <span className="rounded border border-black bg-[#f0f0f0] px-2 py-0.5 text-[10px] font-bold text-black">
                {study.status}
              </span>
              <span className="text-xs font-bold text-black/60 ml-auto">{study.meta}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-black leading-tight">
              {study.title}
            </h1>
            <p className="text-sm font-semibold text-[#e97857] mt-1">{study.subtitle}</p>
            <p className="text-xs sm:text-sm leading-relaxed text-[#222222] mt-3 font-medium">
              {study.description}
            </p>

            {/* Quick Meta Grid */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-black/20 text-xs">
              <div className="border border-black bg-[#f9f9f9] p-2 rounded-xs">
                <span className="text-[10px] text-black/60 uppercase font-bold block">Client</span>
                <span className="font-bold text-black truncate block">{study.client}</span>
              </div>
              <div className="border border-black bg-[#f9f9f9] p-2 rounded-xs">
                <span className="text-[10px] text-black/60 uppercase font-bold block">Role</span>
                <span className="font-bold text-black truncate block">{study.role}</span>
              </div>
              <div className="border border-black bg-[#f9f9f9] p-2 rounded-xs">
                <span className="text-[10px] text-black/60 uppercase font-bold block">Year</span>
                <span className="font-bold text-black block">{study.year}</span>
              </div>
              <div className="border border-black bg-[#f9f9f9] p-2 rounded-xs">
                <span className="text-[10px] text-black/60 uppercase font-bold block">Status</span>
                <span className="font-bold text-emerald-700 block truncate">{study.status}</span>
              </div>
            </div>
          </div>

          {/* 8-Bit Retro Visual Screen / Interface Artifact Card */}
          <div className="rounded border-2 border-black bg-[#1b1c1e] p-4 text-white shadow-[4px_4px_0px_#000000] relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/20 pb-2 mb-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#d8ee57]">
                <Cpu size={14} />
                <span>8-Bit UI &amp; Interface Preview Frame</span>
              </div>
              <span className="text-[10px] text-white/60 font-mono">DITHER MATRIX MODE · 1024x768</span>
            </div>

            {/* 8-Bit Styled Graphic Screen Mockup */}
            <div className="relative rounded border-2 border-black bg-[#0d1117] p-4 text-left font-mono">
              <div className="flex items-center justify-between text-[11px] text-[#d8ee57] border-b border-[#30363d] pb-2 mb-3">
                <span className="font-bold">🖥 PROJECT: {study.title.toUpperCase()}</span>
                <span className="text-white/70">{study.liveUrl ? '● LIVE ONLINE' : '● DESIGN CONCEPT'}</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <div className="text-[10px] text-[#8b949e] uppercase font-bold">Key UX Pillars &amp; Objectives:</div>
                  <ul className="space-y-1.5 text-white/90">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#d8ee57] shrink-0 mt-0.5" />
                      <span>Streamlined user navigation and content hierarchy</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#d8ee57] shrink-0 mt-0.5" />
                      <span>Conversion-focused CTA placement &amp; micro-interactions</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#d8ee57] shrink-0 mt-0.5" />
                      <span>Accessibility compliance and responsive mobile layout</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded border border-[#30363d] bg-[#161b22] p-3 text-[11px] space-y-2">
                  <div className="text-[#d8ee57] font-bold border-b border-[#30363d] pb-1">
                    ⚡ Live Action Links:
                  </div>
                  {study.liveUrl && (
                    <div>
                      <span className="text-white/60 block text-[10px]">Official Website:</span>
                      <a
                        href={study.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#58a6ff] hover:underline font-bold text-xs flex items-center gap-1"
                      >
                        {study.liveUrl} <ExternalLink size={10} />
                      </a>
                    </div>
                  )}
                  {study.userResearchUrl && (
                    <div>
                      <span className="text-white/60 block text-[10px]">User Research Documentation:</span>
                      <a
                        href={study.userResearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#d8ee57] hover:underline font-bold text-xs flex items-center gap-1"
                      >
                        Notion Research Workspace <ExternalLink size={10} />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Overview & Problem Statement */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-[20px] border border-white/12 bg-white/[0.048] p-5 sm:p-6">
              <h3 className="font-bold text-[13px] uppercase tracking-[0.08em] text-white flex items-center gap-2 border-b border-white/10 pb-3 mb-3.5">
                <BookOpen size={15} className="text-[#e97857]" /> Project Overview
              </h3>
              <p className="text-[14px] leading-[1.7] text-[#e2eaf7] font-normal">{study.overview}</p>
            </div>

            {study.problemStatement && (
              <div className="rounded-[20px] border border-white/12 bg-white/[0.048] p-5 sm:p-6">
                <h3 className="font-bold text-[13px] uppercase tracking-[0.08em] text-white flex items-center gap-2 border-b border-white/10 pb-3 mb-3.5">
                  <ShieldCheck size={15} className="text-amber-400" /> Problem Statement
                </h3>
                <p className="text-[14px] leading-[1.7] text-[#e2eaf7] font-normal">{study.problemStatement}</p>
              </div>
            )}
          </div>

          {/* User Research & Strategy Section */}
          {study.userResearchInsights && study.userResearchInsights.length > 0 && (
            <div className="rounded-[22px] border border-white/12 bg-white/[0.048] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5 mb-5">
                <h3 className="font-bold text-[14.5px] uppercase tracking-[0.06em] text-white flex items-center gap-2">
                  <Search size={16} className="text-emerald-400" /> User Research &amp; UX Strategy
                </h3>
                {study.userResearchUrl && (
                  <a
                    href={study.userResearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-white/16 bg-white/[0.07] px-3.5 text-[12px] font-semibold text-white hover:bg-white/[0.15] transition-colors"
                  >
                    <span>View Full Notion Research</span> <ArrowUpRight size={12} />
                  </a>
                )}
              </div>

              <ul className="space-y-3.5 text-[14px] text-[#e2eaf7]">
                {study.userResearchInsights.map((insight, idx) => (
                  <li key={idx} className="flex items-start gap-3 border-b border-white/8 pb-3.5 last:border-b-0 last:pb-0">
                    <span className="h-6 w-6 rounded-full bg-[#d8ee57]/15 border border-[#d8ee57]/35 text-[#d8ee57] font-bold text-[11.5px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="font-normal leading-[1.68]">{insight}</span>
                  </li>
                ))}
              </ul>

              {study.informationArchitecture && (
                <div className="mt-6 pt-5 border-t border-white/10">
                  <span className="font-bold text-[12.5px] uppercase tracking-[0.1em] text-white block mb-4">
                    Information Architecture Pillars
                  </span>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {study.informationArchitecture.map((pillar, i) => {
                      const arrowIdx = pillar.indexOf('→');
                      const pillarLabel = arrowIdx > 0 ? pillar.slice(0, arrowIdx).trim() : null;
                      const pillarBody = arrowIdx > 0 ? pillar.slice(arrowIdx + 1).trim() : pillar;
                      return (
                        <div
                          key={i}
                          className="rounded-[18px] border border-white/12 bg-white/[0.055] p-5 space-y-1.5"
                        >
                          {pillarLabel ? (
                            <>
                              <div className="text-[13.5px] font-bold text-[#d8ee57] leading-snug">{pillarLabel}</div>
                              <p className="text-[13.5px] font-normal leading-[1.68] text-[#e2eaf7]">{pillarBody}</p>
                            </>
                          ) : (
                            <p className="text-[13.5px] font-normal leading-[1.68] text-[#e2eaf7]">{pillarBody}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Key Achievements & Impact */}
          <div className="rounded-[20px] bg-[#d8ee57] p-5 sm:p-6 text-[#0b0e1c]">
            <h3 className="font-bold text-[14px] uppercase tracking-[0.06em] text-[#0b0e1c] flex items-center gap-2 border-b border-black/15 pb-3 mb-3">
              <Award size={16} /> Key Achievements &amp; Impact
            </h3>
            <p className="text-[14.5px] font-semibold leading-[1.65]">{study.achieved}</p>
          </div>

          {/* My Role & Design Responsibilities */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-[20px] border border-white/12 bg-white/[0.048] p-5 sm:p-6">
              <h3 className="font-bold text-[13px] uppercase tracking-[0.08em] text-white flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <UserCheck size={15} className="text-sky-400" /> My Role &amp; Responsibilities
              </h3>
              <ul className="space-y-3 text-[13.5px] text-[#e2eaf7]">
                {study.roleDetails.map((detail, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#d8ee57] font-bold mt-0.5">•</span>
                    <span className="font-normal leading-[1.65]">{detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Skills & Stack Used */}
            <div className="rounded-[20px] border border-white/12 bg-white/[0.048] p-5 sm:p-6">
              <h3 className="font-bold text-[13px] uppercase tracking-[0.08em] text-white flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <Layers size={15} className="text-violet-400" /> Skills &amp; Stack in Use
              </h3>
              <div className="flex flex-wrap gap-2">
                {study.skillsUsed.map((skill) => (
                  <span
                    key={skill}
                    className="font-sub rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-[12px] text-[#e6ecf8]"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {/* Client Testimonial if available */}
              {study.testimonial && (
                <div className="mt-5 pt-4 border-t border-white/10 space-y-1.5">
                  <span className="font-sub text-[11px] uppercase tracking-[0.12em] text-[#cdd8ec] block">Client Feedback</span>
                  <p className="text-[13.5px] italic text-[#e6ecf8] leading-[1.65]">&ldquo;{study.testimonial.text}&rdquo;</p>
                  <span className="text-[12.5px] font-semibold text-white block pt-1">— {study.testimonial.author}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/12 bg-white/[0.03] px-5 py-3.5 shrink-0 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-2.5">
            {study.liveUrl && (
              <a
                href={study.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/[0.09] px-[18px] text-[13px] font-semibold text-white hover:bg-white/[0.17] whitespace-nowrap"
              >
                <Globe size={14} /> <span>Visit Live Website</span> <ExternalLink size={12} />
              </a>
            )}
            {study.userResearchUrl && (
              <a
                href={study.userResearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/[0.09] px-[18px] text-[13px] font-semibold text-white hover:bg-white/[0.17] whitespace-nowrap"
              >
                <FileText size={14} /> <span>Notion Research</span> <ExternalLink size={12} />
              </a>
            )}
            {study.presentationUrl && (
              <a
                href={study.presentationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/[0.09] px-[18px] text-[13px] font-semibold text-[#dff472] hover:bg-[#dff472] hover:text-[#0b0e1c] whitespace-nowrap"
              >
                <FileText size={14} /> <span>Show Presentation</span> <ExternalLink size={12} />
              </a>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInquire(study.id);
              }}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#dff472] px-[18px] text-[13px] font-semibold text-[#0b0e1c] hover:bg-[#ecff8d] cursor-pointer whitespace-nowrap"
            >
              <Sparkles size={14} /> <span>Inquire About Project</span> <ArrowUpRight size={13} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
    )}
    </AnimatePresence>
  );
}
