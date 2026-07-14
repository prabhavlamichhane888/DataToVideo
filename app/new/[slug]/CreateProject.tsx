'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Player, PlayerRef } from '@remotion/player'
import {
  StatsCards,
  calcStatsCardsDuration,
  calcNaturalDurationSecs,
  calcCardEnterFrames,
  DEFAULT_TYPOGRAPHY,
  DEFAULT_ANIMATION,
  sampleRows,
} from '@/app/remotion/templates/StatsCards'
import type { CardShape, FontFamily, FontWeight, TypographyConfig, SlideDirection, BouncePreset, ShapeAnimation, AnimationConfig, ShapeShadow, PageTransition, TitlePosition, IntroOutroConfig, IntroOutroMode, IntroOutroTemplate, IntroOutroAnimation } from '@/app/remotion/templates/StatsCards'
import type { Template } from '@/app/lib/templates'
import type { Project as ProjectRecord } from '@prisma/client'
import { useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useJobQueue } from '@/app/context/JobQueueContext'
// Draft persistence is a manual "Save Draft" button (see handleSaveDraft below), not
// autosave — useAutosave.ts is kept unused for reference in case debounced autosave
// comes back.
// import { useAutosave } from './useAutosave'
import { applyProjectToForm, hydrateRows } from './hydrate-project'

// ─── Image library data ───────────────────────────────────────────────────────

const TWEMOJI = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg'

const LIB_FLAGS = [
  { label: 'US', code: '1f1fa-1f1f8' }, { label: 'GB', code: '1f1ec-1f1e7' },
  { label: 'EU', code: '1f1ea-1f1fa' }, { label: 'CN', code: '1f1e8-1f1f3' },
  { label: 'JP', code: '1f1ef-1f1f5' }, { label: 'DE', code: '1f1e9-1f1ea' },
  { label: 'FR', code: '1f1eb-1f1f7' }, { label: 'IN', code: '1f1ee-1f1f3' },
  { label: 'BR', code: '1f1e7-1f1f7' }, { label: 'AU', code: '1f1e6-1f1fa' },
  { label: 'CA', code: '1f1e8-1f1e6' }, { label: 'KR', code: '1f1f0-1f1f7' },
  { label: 'RU', code: '1f1f7-1f1fa' }, { label: 'IT', code: '1f1ee-1f1f9' },
  { label: 'ES', code: '1f1ea-1f1f8' }, { label: 'MX', code: '1f1f2-1f1fd' },
  { label: 'AR', code: '1f1e6-1f1f7' }, { label: 'NG', code: '1f1f3-1f1ec' },
  { label: 'ZA', code: '1f1ff-1f1e6' }, { label: 'SA', code: '1f1f8-1f1e6' },
  { label: 'ID', code: '1f1ee-1f1e9' }, { label: 'TR', code: '1f1f9-1f1f7' },
  { label: 'NL', code: '1f1f3-1f1f1' }, { label: 'PL', code: '1f1f5-1f1f1' },
  { label: 'SE', code: '1f1f8-1f1ea' }, { label: 'UA', code: '1f1fa-1f1e6' },
  { label: 'PK', code: '1f1f5-1f1f0' }, { label: 'PH', code: '1f1f5-1f1ed' },
  { label: 'EG', code: '1f1ea-1f1ec' }, { label: 'CO', code: '1f1e8-1f1f4' },
]

const LIB_EMOJIS = [
  { label: 'Fire',      code: '1f525' }, { label: 'Lightning', code: '26a1'  },
  { label: 'Money',     code: '1f4b0' }, { label: 'Chart Up',  code: '1f4c8' },
  { label: 'Rocket',    code: '1f680' }, { label: 'Trophy',    code: '1f3c6' },
  { label: 'Sparkles',  code: '2728'  }, { label: 'Gem',       code: '1f48e' },
  { label: 'Target',    code: '1f3af' }, { label: 'Globe',     code: '1f30d' },
  { label: 'Crown',     code: '1f451' }, { label: 'Muscle',    code: '1f4aa' },
  { label: 'Bar Chart', code: '1f4ca' }, { label: 'Star',      code: '2b50'  },
  { label: 'Bulb',      code: '1f4a1' }, { label: 'Party',     code: '1f389' },
  { label: 'Key',       code: '1f511' }, { label: 'Network',   code: '1f310' },
  { label: 'Handshake', code: '1f91d' }, { label: 'Medal',     code: '1f3c5' },
  { label: 'Phone',     code: '1f4f1' }, { label: 'Laptop',    code: '1f4bb' },
  { label: 'Plant',     code: '1f331' }, { label: 'Heart',     code: '2764'  },
  { label: 'Brain',     code: '1f9e0' }, { label: 'Rainbow',   code: '1f308' },
  { label: 'City',      code: '1f3d9' }, { label: 'Atom',      code: '269b'  },
  { label: 'DNA',       code: '1f9ec' }, { label: 'Currency',  code: '1f4b1' },
]

// Reads an audio file/URL's duration client-side (no server round-trip) via a throwaway
// <audio> element's loadedmetadata event — works the same whether given a just-picked
// File (via an object URL) or an already-uploaded remote URL.
function readAudioDuration(source: File | string): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source)
    const audio = new Audio()
    const cleanup = () => { if (objectUrl) URL.revokeObjectURL(objectUrl) }
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => { const d = audio.duration; cleanup(); resolve(d) }
    audio.onerror = () => { cleanup(); reject(new Error('Could not read audio duration')) }
    audio.src = objectUrl ?? source as string
  })
}

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function _svgUri(inner: string): string {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${inner}</svg>`)}`
}

const LIB_SHAPES = [
  { label: 'Circle',    url: _svgUri('<circle cx="50" cy="50" r="44" fill="#fff"/>') },
  { label: 'Ring',      url: _svgUri('<circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-width="10"/>') },
  { label: 'Square',    url: _svgUri('<rect x="8" y="8" width="84" height="84" rx="10" fill="#fff"/>') },
  { label: 'Triangle',  url: _svgUri('<polygon points="50,8 92,88 8,88" fill="#fff"/>') },
  { label: 'Diamond',   url: _svgUri('<polygon points="50,6 94,50 50,94 6,50" fill="#fff"/>') },
  { label: 'Star',      url: _svgUri('<polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35" fill="#fff"/>') },
  { label: 'Hexagon',   url: _svgUri('<polygon points="50,6 90,28 90,72 50,94 10,72 10,28" fill="#fff"/>') },
  { label: 'Plus',      url: _svgUri('<rect x="42" y="8" width="16" height="84" rx="6" fill="#fff"/><rect x="8" y="42" width="84" height="16" rx="6" fill="#fff"/>') },
  { label: 'Lightning', url: _svgUri('<path d="M58 8 L26 54 L48 54 L42 92 L74 46 L52 46 Z" fill="#fff"/>') },
  { label: 'Heart',     url: _svgUri('<path d="M50 85 C35 72 8 58 8 36 C8 22 18 12 30 12 C38 12 45 17 50 23 C55 17 62 12 70 12 C82 12 92 22 92 36 C92 58 65 72 50 85Z" fill="#fff"/>') },
  { label: 'Arrow Up',  url: _svgUri('<path d="M50 8 L88 55 L65 55 L65 92 L35 92 L35 55 L12 55 Z" fill="#fff"/>') },
  { label: 'Pentagon',  url: _svgUri('<polygon points="50,6 94,34 77,88 23,88 6,34" fill="#fff"/>') },
]

// Flat 2D vector icon set — thick black outlines, bright flat colors, light-gray bg,
// hand-authored to match a single fixed style prompt (see product brief) rather than
// pulled from an icon font, so every icon in the tab reads as one consistent set.
function _lifeIcon(inner: string): string {
  return _svgUri(inner)
}

const LIB_LIFE = [
  { label: 'Heart Beats', url: _lifeIcon('<path d="M50 85 C35 72 8 58 8 36 C8 22 18 12 30 12 C38 12 45 17 50 23 C55 17 62 12 70 12 C82 12 92 22 92 36 C92 58 65 72 50 85Z" fill="#e63946" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M15 50 L35 50 L42 35 L50 65 L58 45 L65 50 L85 50" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>') },
  { label: 'Breaths', url: _lifeIcon('<line x1="50" y1="15" x2="50" y2="40" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><path d="M50 40 C38 40 25 45 22 60 C19 75 28 82 38 78 C46 75 48 65 48 55 L48 40 Z" fill="#f4a6c1" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M50 40 C62 40 75 45 78 60 C81 75 72 82 62 78 C54 75 52 65 52 55 L52 40 Z" fill="#f4a6c1" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 55 C16 55 20 58 22 62" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/><path d="M88 55 C84 55 80 58 78 62" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>') },
  { label: 'Blinks', url: _lifeIcon('<path d="M15 52 Q50 30 85 52" fill="none" stroke="#141414" stroke-width="4.5" stroke-linecap="round"/><path d="M25 54 L20 62 M38 57 L35 66 M50 58 L50 68 M62 57 L65 66 M75 54 L80 62" stroke="#141414" stroke-width="3" stroke-linecap="round"/><path d="M30 20 L34 25 M50 15 L50 21 M70 20 L66 25" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>') },
  { label: 'Words', url: _lifeIcon('<path d="M15 20 h60 a10 10 0 0 1 10 10 v30 a10 10 0 0 1 -10 10 h-35 l-15 15 v-15 h-10 a10 10 0 0 1 -10 -10 v-30 a10 10 0 0 1 10 -10 Z" fill="#ffd23f" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><circle cx="35" cy="45" r="4.5" fill="#141414"/><circle cx="50" cy="45" r="4.5" fill="#141414"/><circle cx="65" cy="45" r="4.5" fill="#141414"/>') },
  { label: 'Steps', url: _lifeIcon('<g fill="#4ea8de" stroke="#141414" stroke-width="2.5" stroke-linejoin="round"><ellipse cx="25" cy="80" rx="7" ry="11" transform="rotate(-10 25 80)"/><ellipse cx="40" cy="62" rx="7" ry="11" transform="rotate(15 40 62)"/><ellipse cx="60" cy="45" rx="7" ry="11" transform="rotate(-10 60 45)"/><ellipse cx="75" cy="25" rx="7" ry="11" transform="rotate(15 75 25)"/></g>') },
  { label: 'Meals', url: _lifeIcon('<circle cx="50" cy="52" r="34" fill="#ffffff" stroke="#141414" stroke-width="3.5"/><circle cx="50" cy="52" r="24" fill="none" stroke="#141414" stroke-width="2"/><path d="M30 25 L30 45 M34 25 L34 45 M38 25 L38 45 M30 45 L34 70 M38 45 L34 70" stroke="#6c757d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 25 C64 30 64 40 70 45 L70 80" stroke="#6c757d" stroke-width="4" stroke-linecap="round" fill="none"/>') },
  { label: 'Work Hours', url: _lifeIcon('<rect x="18" y="35" width="45" height="30" rx="3" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><rect x="12" y="65" width="57" height="6" rx="2" fill="#141414"/><circle cx="78" cy="30" r="16" fill="#ffd23f" stroke="#141414" stroke-width="3.5"/><path d="M78 22 v9 l7 5" stroke="#141414" stroke-width="3" stroke-linecap="round" fill="none"/>') },
  { label: 'Sleep', url: _lifeIcon('<rect x="12" y="55" width="76" height="20" rx="4" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><rect x="12" y="45" width="20" height="14" rx="4" fill="#ffffff" stroke="#141414" stroke-width="3.5"/><rect x="12" y="75" width="8" height="12" fill="#141414"/><rect x="80" y="75" width="8" height="12" fill="#141414"/><path d="M70 20 A14 14 0 1 0 70 34 A10 10 0 0 1 70 20 Z" fill="#ffd23f" stroke="#141414" stroke-width="2.5" stroke-linejoin="round"/>') },
  { label: 'Laughs', url: _lifeIcon('<path d="M20 45 Q50 90 80 45 Q50 60 20 45 Z" fill="#e63946" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M25 45 Q50 55 75 45" fill="#ffffff" stroke="#141414" stroke-width="2.5"/><path d="M20 45 Q50 25 80 45" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/>') },
  { label: 'Days Alive', url: _lifeIcon('<path d="M25 15 h50 v10 h-50 Z" fill="#e63946" stroke="#141414" stroke-width="3"/><rect x="20" y="25" width="60" height="55" rx="4" fill="#ffffff" stroke="#141414" stroke-width="3.5"/><path d="M20 55 q30 -12 60 0" fill="none" stroke="#141414" stroke-width="2"/>') },
  { label: 'Weekends', url: _lifeIcon('<rect x="15" y="20" width="70" height="60" rx="5" fill="#ffffff" stroke="#141414" stroke-width="3.5"/><rect x="15" y="20" width="70" height="15" rx="5" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><g stroke="#141414" stroke-width="1.5"><line x1="15" y1="50" x2="85" y2="50"/><line x1="15" y1="65" x2="85" y2="65"/><line x1="35" y1="35" x2="35" y2="80"/><line x1="55" y1="35" x2="55" y2="80"/><line x1="70" y1="35" x2="70" y2="80"/></g><circle cx="70" cy="57" r="9" fill="none" stroke="#ff8c42" stroke-width="3.5"/><circle cx="70" cy="72" r="9" fill="none" stroke="#ff8c42" stroke-width="3.5"/>') },
  { label: 'Full Moons', url: _lifeIcon('<circle cx="50" cy="50" r="30" fill="#ffe066" stroke="#141414" stroke-width="3.5"/><path d="M40 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffffff" stroke="#141414" stroke-width="1.5"/><path d="M75 65l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffffff" stroke="#141414" stroke-width="1.5"/>') },
  { label: 'Summers', url: _lifeIcon('<circle cx="35" cy="35" r="18" fill="#ffd23f" stroke="#141414" stroke-width="3.5"/><g stroke="#141414" stroke-width="3" stroke-linecap="round"><line x1="35" y1="8" x2="35" y2="2"/><line x1="35" y1="62" x2="35" y2="68"/><line x1="8" y1="35" x2="2" y2="35"/><line x1="62" y1="35" x2="68" y2="35"/><line x1="16" y1="16" x2="12" y2="12"/><line x1="54" y1="54" x2="58" y2="58"/><line x1="54" y1="16" x2="58" y2="12"/><line x1="16" y1="54" x2="12" y2="58"/></g><path d="M65 40 C65 30 85 30 85 40 Z" fill="#e63946" stroke="#141414" stroke-width="3"/><line x1="75" y1="40" x2="75" y2="85" stroke="#141414" stroke-width="3"/><path d="M65 85 h20" stroke="#141414" stroke-width="3" stroke-linecap="round"/>') },
  { label: 'Trips Around The Sun', url: _lifeIcon('<ellipse cx="50" cy="50" rx="35" ry="16" fill="none" stroke="#141414" stroke-width="2" stroke-dasharray="4 4"/><circle cx="50" cy="50" r="14" fill="#ffd23f" stroke="#141414" stroke-width="3"/><circle cx="85" cy="50" r="7" fill="#4ea8de" stroke="#141414" stroke-width="2.5"/>') },
  { label: 'Colds', url: _lifeIcon('<rect x="20" y="45" width="60" height="35" rx="4" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><ellipse cx="50" cy="45" rx="18" ry="7" fill="#ffffff" stroke="#141414" stroke-width="3"/><path d="M42 45 q8 -25 16 0" fill="#ffffff" stroke="#141414" stroke-width="2.5"/>') },
  { label: 'Move Home', url: _lifeIcon('<path d="M20 35 L10 20 H45 L50 35" fill="#e8a45c" stroke="#141414" stroke-width="3"/><path d="M80 35 L90 20 H55 L50 35" fill="#e8a45c" stroke="#141414" stroke-width="3"/><rect x="20" y="35" width="60" height="45" fill="#e8a45c" stroke="#141414" stroke-width="3.5"/><line x1="50" y1="35" x2="50" y2="80" stroke="#141414" stroke-width="2.5"/>') },
  { label: 'Change Jobs', url: _lifeIcon('<path d="M38 38 v-8 a6 6 0 0 1 6 -6 h12 a6 6 0 0 1 6 6 v8" fill="none" stroke="#141414" stroke-width="3.5"/><rect x="15" y="38" width="70" height="42" rx="5" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><line x1="15" y1="58" x2="85" y2="58" stroke="#141414" stroke-width="2.5"/><rect x="44" y="52" width="12" height="10" rx="2" fill="#ffd23f" stroke="#141414" stroke-width="2"/>') },
  { label: 'Fall In Love', url: _lifeIcon('<path d="M40 75 C25 62 8 48 8 30 C8 18 17 10 27 10 C34 10 39 14 40 19 C41 14 46 10 53 10 C63 10 72 18 72 30 C72 48 55 62 40 75Z" fill="#e63946" stroke="#141414" stroke-width="3"/><path d="M60 75 C45 62 28 48 28 30 C28 18 37 10 47 10 C54 10 59 14 60 19 C61 14 66 10 73 10 C83 10 92 18 92 30 C92 48 75 62 60 75Z" fill="#ff8fa3" stroke="#141414" stroke-width="3" opacity="0.9"/>') },
  { label: 'Reinvent Yourself', url: _lifeIcon('<path d="M35 55 q0 -35 15 -35 q15 0 15 35 q0 20 -15 25 q-15 -5 -15 -25 Z" fill="#c9a27e" stroke="#141414" stroke-width="3"/><path d="M50 30 C35 15 15 20 15 40 C15 55 35 50 50 45" fill="#4ea8de" stroke="#141414" stroke-width="3" stroke-linejoin="round"/><path d="M50 30 C65 15 85 20 85 40 C85 55 65 50 50 45" fill="#ffd23f" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>') },
  { label: 'Books', url: _lifeIcon('<rect x="15" y="60" width="70" height="12" rx="2" fill="#e63946" stroke="#141414" stroke-width="3"/><rect x="20" y="48" width="60" height="12" rx="2" fill="#4ea8de" stroke="#141414" stroke-width="3"/><rect x="25" y="36" width="50" height="12" rx="2" fill="#ffd23f" stroke="#141414" stroke-width="3"/>') },
  { label: 'Say Goodbye', url: _lifeIcon('<path d="M35 85 V45 a8 8 0 0 1 16 0 v-8 a7 7 0 0 1 14 0 v6 a7 7 0 0 1 14 0 v6 a7 7 0 0 1 12 4 v18 a24 24 0 0 1 -24 24 H50 a15 15 0 0 1 -15 -15 Z" fill="#f4a688" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>') },
  { label: 'Holidays With Family', url: _lifeIcon('<rect x="22" y="45" width="56" height="38" fill="#e63946" stroke="#141414" stroke-width="3.5"/><line x1="50" y1="45" x2="50" y2="83" stroke="#ffd23f" stroke-width="8"/><rect x="22" y="45" width="56" height="12" fill="#ffd23f" stroke="#141414" stroke-width="3"/><path d="M50 45 C35 30 25 35 30 45 C40 50 50 45 50 45 C50 45 60 50 70 45 C75 35 65 30 50 45 Z" fill="#ffd23f" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>') },
  { label: 'Snow Fall', url: _lifeIcon('<g stroke="#4ea8de" stroke-width="4" stroke-linecap="round"><line x1="50" y1="15" x2="50" y2="85"/><line x1="15" y1="50" x2="85" y2="50"/><line x1="26" y1="26" x2="74" y2="74"/><line x1="74" y1="26" x2="26" y2="74"/></g><g stroke="#4ea8de" stroke-width="3" stroke-linecap="round"><line x1="50" y1="15" x2="42" y2="25"/><line x1="50" y1="15" x2="58" y2="25"/><line x1="50" y1="85" x2="42" y2="75"/><line x1="50" y1="85" x2="58" y2="75"/></g>') },
  { label: 'Move Rooms/Cities', url: _lifeIcon('<path d="M20 55 L50 25 L80 55" fill="none" stroke="#141414" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><rect x="28" y="55" width="44" height="30" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><path d="M50 5 a12 12 0 0 1 12 12 c0 9 -12 22 -12 22 s-12 -13 -12 -22 a12 12 0 0 1 12 -12 Z" fill="#e63946" stroke="#141414" stroke-width="3"/><circle cx="50" cy="17" r="4" fill="#ffffff"/>') },
  { label: '93% Time With Parents', url: _lifeIcon('<circle cx="30" cy="30" r="8" fill="#4ea8de" stroke="#141414" stroke-width="2.5"/><line x1="30" y1="38" x2="30" y2="60" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="30" y1="45" x2="48" y2="52" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="30" y1="60" x2="18" y2="80" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="30" y1="60" x2="40" y2="80" stroke="#141414" stroke-width="4" stroke-linecap="round"/><circle cx="55" cy="42" r="5" fill="#ffd23f" stroke="#141414" stroke-width="2"/><line x1="55" y1="47" x2="55" y2="62" stroke="#141414" stroke-width="3" stroke-linecap="round"/><line x1="55" y1="52" x2="48" y2="55" stroke="#141414" stroke-width="3" stroke-linecap="round"/><line x1="55" y1="62" x2="48" y2="75" stroke="#141414" stroke-width="3" stroke-linecap="round"/><line x1="55" y1="62" x2="62" y2="75" stroke="#141414" stroke-width="3" stroke-linecap="round"/><rect x="75" y="30" width="10" height="20" fill="#e0e0e0" stroke="#141414" stroke-width="2"/><rect x="75" y="55" width="10" height="30" fill="#e63946" stroke="#141414" stroke-width="2.5"/>') },
  { label: 'See Parents Twice A Year', url: _lifeIcon('<circle cx="20" cy="30" r="8" fill="#4ea8de" stroke="#141414" stroke-width="2.5"/><line x1="20" y1="38" x2="20" y2="65" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="45" x2="10" y2="55" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="45" x2="30" y2="55" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="65" x2="12" y2="85" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="65" x2="28" y2="85" stroke="#141414" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="30" r="8" fill="#ffd23f" stroke="#141414" stroke-width="2.5"/><line x1="80" y1="38" x2="80" y2="65" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="45" x2="70" y2="55" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="45" x2="90" y2="55" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="65" x2="72" y2="85" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="65" x2="88" y2="85" stroke="#141414" stroke-width="4" stroke-linecap="round"/><line x1="32" y1="55" x2="68" y2="55" stroke="#141414" stroke-width="2" stroke-dasharray="4 4"/>') },
  { label: 'See Your Dad', url: _lifeIcon('<circle cx="50" cy="30" r="14" fill="#e8a45c" stroke="#141414" stroke-width="3"/><rect x="35" y="44" width="30" height="35" rx="8" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><path d="M65 48 C75 40 82 45 78 55 C74 62 65 58 65 58" fill="#e8a45c" stroke="#141414" stroke-width="3" stroke-linejoin="round"/><line x1="35" y1="58" x2="22" y2="70" stroke="#e8a45c" stroke-width="7" stroke-linecap="round"/>') },
  { label: 'See Your Mom', url: _lifeIcon('<circle cx="50" cy="28" r="13" fill="#f4a688" stroke="#141414" stroke-width="3"/><path d="M37 22 q13 -14 26 0" fill="none" stroke="#7a4a2b" stroke-width="4"/><path d="M32 45 L50 40 L68 45 L74 82 H26 Z" fill="#e63946" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M68 45 C78 38 85 43 81 53 C77 60 68 56 68 56" fill="#f4a688" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>') },
  { label: 'Time With Best Friend', url: _lifeIcon('<circle cx="30" cy="32" r="10" fill="#4ea8de" stroke="#141414" stroke-width="3"/><rect x="18" y="44" width="24" height="34" rx="8" fill="#4ea8de" stroke="#141414" stroke-width="3"/><circle cx="70" cy="32" r="10" fill="#ffd23f" stroke="#141414" stroke-width="3"/><rect x="58" y="44" width="24" height="34" rx="8" fill="#ffd23f" stroke="#141414" stroke-width="3"/><path d="M50 55 C46 50 38 52 38 58 C38 64 50 70 50 70 C50 70 62 64 62 58 C62 52 54 50 50 55Z" fill="#e63946" stroke="#141414" stroke-width="2.5"/>') },
  { label: 'Watch The Sunset', url: _lifeIcon('<rect x="0" y="60" width="100" height="25" fill="#4ea8de" opacity="0.25"/><path d="M30 60 A20 20 0 0 1 70 60 Z" fill="#ff8c42" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M15 60 h70" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><g stroke="#ff8c42" stroke-width="3" stroke-linecap="round"><line x1="50" y1="18" x2="50" y2="26"/><line x1="20" y1="40" x2="27" y2="44"/><line x1="80" y1="40" x2="73" y2="44"/></g>') },
  { label: 'A Perfect Day', url: _lifeIcon('<g stroke="#ffd23f" stroke-width="3" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="18"/><line x1="50" y1="82" x2="50" y2="90"/><line x1="10" y1="50" x2="18" y2="50"/><line x1="82" y1="50" x2="90" y2="50"/></g><circle cx="50" cy="50" r="22" fill="#ffd23f" stroke="#141414" stroke-width="3.5"/><circle cx="42" cy="46" r="2.5" fill="#141414"/><circle cx="58" cy="46" r="2.5" fill="#141414"/><path d="M40 56 q10 8 20 0" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/><path d="M20 20 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#ffffff" stroke="#141414" stroke-width="1.5"/>') },
  { label: 'Watch Parents Grow Old', url: _lifeIcon('<circle cx="32" cy="28" r="10" fill="#e0e0e0" stroke="#141414" stroke-width="3"/><path d="M20 30 q12 -10 24 0" fill="none" stroke="#ffffff" stroke-width="2.5"/><rect x="20" y="40" width="24" height="34" rx="8" fill="#4ea8de" stroke="#141414" stroke-width="3"/><circle cx="68" cy="28" r="10" fill="#e0e0e0" stroke="#141414" stroke-width="3"/><rect x="56" y="40" width="24" height="34" rx="8" fill="#e8a45c" stroke="#141414" stroke-width="3"/><line x1="44" y1="57" x2="56" y2="57" stroke="#141414" stroke-width="3" stroke-linecap="round"/>') },
  { label: 'Last Heartbeat', url: _lifeIcon('<path d="M50 82 C35 69 10 55 10 33 C10 20 20 12 31 12 C39 12 45 17 50 23 C55 17 61 12 69 12 C80 12 90 20 90 33 C90 55 65 69 50 82Z" fill="#e63946" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M15 47 L32 47 L38 32 L46 60 L52 47 L60 47 L88 47" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>') },
  { label: 'First Breath', url: _lifeIcon('<path d="M50 15 q-14 0 -14 14 q0 6 4 10" fill="none" stroke="#7a4a2b" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="45" r="24" fill="#f4d9c6" stroke="#141414" stroke-width="3.5"/><circle cx="42" cy="42" r="2" fill="#141414"/><circle cx="58" cy="42" r="2" fill="#141414"/><path d="M44 52 q6 4 12 0" fill="none" stroke="#141414" stroke-width="2" stroke-linecap="round"/><path d="M30 70 q20 18 40 0 v10 q-20 14 -40 0 Z" fill="#a7d8f0" stroke="#141414" stroke-width="3"/>') },
  { label: 'Live Today', url: _lifeIcon('<line x1="10" y1="65" x2="90" y2="65" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><path d="M28 65 A22 22 0 0 1 72 65 Z" fill="#ffd23f" stroke="#141414" stroke-width="3.5"/><path d="M50 40 v-20 M43 27 l7 -7 7 7" fill="none" stroke="#e63946" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>') },
  { label: 'One Life, No Save File', url: _lifeIcon('<circle cx="50" cy="18" r="10" fill="#ffd23f" opacity="0.5"/><rect x="42" y="45" width="16" height="35" fill="#f4e3c1" stroke="#141414" stroke-width="3"/><path d="M50 45 q-6 -10 0 -18 q6 8 0 18Z" fill="#ff8c42" stroke="#141414" stroke-width="2.5" stroke-linejoin="round"/><line x1="30" y1="80" x2="70" y2="80" stroke="#141414" stroke-width="3" stroke-linecap="round"/>') },
  { label: 'Alive Right Now', url: _lifeIcon('<circle cx="50" cy="50" r="34" fill="#ffd23f" opacity="0.22"/><circle cx="50" cy="30" r="10" fill="#4ea8de" stroke="#141414" stroke-width="3"/><path d="M35 75 v-15 a15 15 0 0 1 30 0 v15" fill="#4ea8de" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>') },
  { label: '8 Billion People', url: _lifeIcon('<circle cx="50" cy="50" r="32" fill="#4ea8de" stroke="#141414" stroke-width="3.5"/><path d="M25 35 q15 -10 30 0 q15 10 20 -2" fill="none" stroke="#2d8a4e" stroke-width="6" stroke-linecap="round"/><path d="M20 60 q20 10 35 2 q15 -8 25 5" fill="none" stroke="#2d8a4e" stroke-width="6" stroke-linecap="round"/><g fill="#141414"><circle cx="30" cy="30" r="1.5"/><circle cx="60" cy="25" r="1.5"/><circle cx="70" cy="45" r="1.5"/><circle cx="35" cy="65" r="1.5"/><circle cx="55" cy="70" r="1.5"/><circle cx="70" cy="65" r="1.5"/><circle cx="45" cy="45" r="1.5"/></g>') },
  { label: 'No Do-Over', url: _lifeIcon('<path d="M25 15 h50 v10 l-20 25 l20 25 v10 h-50 v-10 l20 -25 l-20 -25 Z" fill="#f4e3c1" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 22 h36 l-18 20 Z" fill="#e8a45c"/><path d="M32 78 h36 l-18 -20 Z" fill="#e8a45c"/><line x1="50" y1="46" x2="50" y2="54" stroke="#e8a45c" stroke-width="2"/>') },
  { label: 'Subscribe Finale', url: _lifeIcon('<path d="M50 15 a20 20 0 0 1 20 20 v10 c0 8 4 12 8 15 H22 c4 -3 8 -7 8 -15 v-10 a20 20 0 0 1 20 -20Z" fill="#e63946" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M42 65 a8 8 0 0 0 16 0" fill="none" stroke="#141414" stroke-width="3" stroke-linecap="round"/><path d="M78 70 C74 65 66 68 66 74 C66 80 78 86 78 86 C78 86 90 80 90 74 C90 68 82 65 78 70Z" fill="#ff8fa3" stroke="#141414" stroke-width="2.5"/>') },
]

interface Props { template: Template; renderCredits?: number; initialProject?: ProjectRecord }
export type Quality = '720p' | '1080p' | '1440p' | '4K'
type Panel = 'data' | 'style' | 'layout' | 'audio' | 'typography' | 'animation' | 'introOutro' | 'thumbnail'

export interface FormState {
  title: string
  theme: string
  aspectRatio: '16:9' | '9:16'
  quality: Quality
  file: File | null
  parsedRows: Record<string, unknown>[] | null
  errors: Record<string, string> | null
  musicEnabled: boolean
  musicUrl: string | null
  musicVolume: number
  voiceoverEnabled: boolean
  voiceoverUrl: string | null
  voiceoverVolume: number
  musicStartSec: number | null
  musicEndSec: number | null
  voiceoverStartSec: number | null
  voiceoverEndSec: number | null
  cardShape: CardShape
  cardSize: number
  shapeAreaScale: number
  shapeScale: number
  durationSecs: number | null
  typoFontFamily: FontFamily
  typoCustomFontName: string
  typoStatColor: string
  typoSublabelColor: string
  typoTitleColor: string
  typoDescColor: string
  typoStatScale: number
  typoSublabelScale: number
  typoTitleScale: number
  typoDescScale: number
  typoStatWeight: number
  typoSublabelWeight: number
  typoTitleWeight: number
  typoDescWeight: number
  backgroundColor: string
  cardStatBg: string
  cardInfoBg: string
  backgroundImage: string | null
  slideDirection: SlideDirection
  countUp: boolean
  bouncePreset: BouncePreset
  shapeAnim: ShapeAnimation
  staggerFrames: number
  animSpeed: number
  showIntro: boolean
  sequential: boolean
  countUpDurationSecs: number | null
  scrollSpeed: number
  pageTransition: PageTransition
  sizeByRecency: boolean
  recencyShrinkAmount: number
  shapeShadow: ShapeShadow
  shadowSize: number
  shape3d: boolean
  cardPaddingTop: number
  cardPaddingRight: number
  cardPaddingBottom: number
  cardPaddingLeft: number
  styleTarget: 'all' | number
  imageMode: 'inline' | 'fill'
  showStat: boolean
  showSublabel: boolean
  showTitle: boolean
  showDescription: boolean
  titlePosition: TitlePosition
  infoPaddingScale: number
  minInfoHeight: number
  descPaddingScale: number
  minDescHeight: number
  titleSectionBg: string
  descSectionBg: string
  titleTextBg: string
  descTextBg: string
  titleTextBgPaddingV: number
  titleTextBgPaddingH: number
  descTextBgPaddingV: number
  descTextBgPaddingH: number
  layoutMode: 'default' | 'vertical-stack' | 'portrait-stack'
  introEnabled: boolean
  introMode: IntroOutroMode
  introTemplate: IntroOutroTemplate
  introTitleText: string
  introSubtitleText: string
  introBackgroundColor: string
  introDurationSecs: number
  introMediaUrl: string | null
  introLogoUrl: string | null
  introAnimation: IntroOutroAnimation
  introTitleColor: string
  introSubtitleColor: string
  introTitleSize: number
  introSubtitleSize: number
  introSpeedIndependent: boolean
  introSpeedScale: number
  outroEnabled: boolean
  outroMode: IntroOutroMode
  outroTemplate: IntroOutroTemplate
  outroTitleText: string
  outroSubtitleText: string
  outroBackgroundColor: string
  outroDurationSecs: number
  outroMediaUrl: string | null
  outroLogoUrl: string | null
  outroAnimation: IntroOutroAnimation
  outroTitleColor: string
  outroSubtitleColor: string
  outroTitleSize: number
  outroSubtitleSize: number
  outroCardCount: number
  // Standalone thumbnail styling — a per-card background glow color, independent of and
  // never affecting the real video's own colors.
  thumbnailCardColors: string[]
  thumbnailGlowIntensity: number
}
 
export type EditableRow = {
  stat: string; sublabel: string; title: string; description: string
  imageUrl?: string; imagePreview?: string; imageUploading?: boolean; imageScale?: number
  // per-card style overrides
  shadow?: ShapeShadow
  shadowSize?: number
  shape?: CardShape
  accentColor?: string
  statBg?: string
  infoBg?: string
  showStat?: boolean
  showSublabel?: boolean
  showTitle?: boolean
  showDescription?: boolean
  cardSize?: number
  shapeAreaScale?: number
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
  shapeScale?: number
  titleSectionBg?: string
  infoPaddingScale?: number
  minInfoHeight?: number
  descSectionBg?: string
  descPaddingScale?: number
  minDescHeight?: number
  titleTextBg?: string
  titleTextBgPaddingV?: number
  titleTextBgPaddingH?: number
  descTextBg?: string
  descTextBgPaddingV?: number
  descTextBgPaddingH?: number
  // Manually marks this row for inclusion in the Fast Preview intro/outro. If any row has
  // this set, Fast Preview shows exactly the marked rows instead of auto-sampling.
  introFeatured?: boolean
}

const CARD_COLORS = [
  { hex: '#8b2020', label: 'Burgundy' },
  { hex: '#c0392b', label: 'Crimson' },
  { hex: '#1a3a6b', label: 'Navy' },
  { hex: '#1a4a2a', label: 'Forest' },
  { hex: '#4a1a6b', label: 'Violet' },
  { hex: '#5a4000', label: 'Gold' },
]

const THEMES = [
  { id: 'default' as const, label: 'Default', bg: 'var(--dtv-bg)', accent: 'var(--dtv-cyan)' },
  { id: 'light' as const, label: 'Light', bg: '#f4f6fa', accent: '#0066cc' },
  { id: 'neon' as const, label: 'Neon', bg: '#030508', accent: '#00ff88' },
]

// 'highlights' isn't offered here — it's kept alive only so already-saved drafts that
// picked it don't break (see INTRO_OUTRO_TEMPLATES in StatsCards.tsx); both it and
// 'shuffle' render the same fast-preview template now.
const INTRO_OUTRO_TEMPLATE_OPTIONS: { id: IntroOutroTemplate; label: string }[] = [
  { id: 'shuffle', label: 'Fast Preview' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'logo', label: 'Logo Badge' },
  { id: 'split', label: 'Split Panel' },
  { id: 'gradient', label: 'Gradient Glow' },
]

// Intro picker only shows these two — Split Panel/Gradient Glow/Minimal are still valid
// outro options, just not offered for intro.
const INTRO_TEMPLATE_OPTIONS: { id: IntroOutroTemplate; label: string }[] = [
  { id: 'shuffle', label: 'Fast Preview' },
  { id: 'logo', label: 'Logo Badge' },
]

const INTRO_OUTRO_ANIMATION_OPTIONS: { id: IntroOutroAnimation; label: string }[] = [
  { id: 'zoom', label: 'Zoom' },
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'fade', label: 'Fade' },
]

// Duration is only user-controlled for a still image (looped to fill the slot) or the
// text-card templates — an uploaded video clip's length comes from the clip itself
// (see video-concat.ts normalizeClip), so the slider would silently do nothing for it.
const isImageMediaUrl = (url: string | null) => !!url && /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url)

const emptyRow = (): EditableRow => ({ stat: '', sublabel: '', title: '', description: '' })

const CARD_LAYOUT_PALETTE: Array<{ accentColor: string; statBg: string; infoBg: string }> = [
  { accentColor: '#8b5cf6', statBg: '#1a1030', infoBg: '#150d28' },
  { accentColor: '#06b6d4', statBg: '#081e24', infoBg: '#071a20' },
  { accentColor: '#f59e0b', statBg: '#201a07', infoBg: '#1a1506' },
  { accentColor: '#10b981', statBg: '#071a12', infoBg: '#06160f' },
  { accentColor: '#3b82f6', statBg: '#081424', infoBg: '#07101e' },
  { accentColor: '#ef4444', statBg: '#200a0a', infoBg: '#1a0808' },
  { accentColor: '#ec4899', statBg: '#200a14', infoBg: '#1a0810' },
  { accentColor: '#f97316', statBg: '#201308', infoBg: '#1a0f06' },
]

// Kept in sync with the same constant in app/actions/render-thumbnail.ts — the client
// preview and the actual server-rendered PNG must land on the same per-card colors.
const THUMBNAIL_PALETTE = ['#E91E8C', '#F5A623', '#00BCD4', '#43A047', '#7C4DFF']

// Strips UI-only fields (imagePreview, imageUploading) off an EditableRow and drops
// blob: image URLs (local object-URL previews for files not yet uploaded to S3) so
// the render API never receives a dead link.
function toSheetDataRow(row: EditableRow) {
  const {
    stat, sublabel, title, description, imageUrl, imageScale, shadow, shadowSize, shape,
    accentColor, statBg, infoBg, showStat, showSublabel, showTitle, showDescription,
    cardSize, shapeAreaScale, cardPaddingTop, cardPaddingRight, cardPaddingBottom, cardPaddingLeft,
    shapeScale, titleSectionBg, infoPaddingScale, minInfoHeight, descSectionBg, descPaddingScale,
    minDescHeight, titleTextBg, titleTextBgPaddingV, titleTextBgPaddingH, descTextBg,
    descTextBgPaddingV, descTextBgPaddingH, introFeatured,
  } = row
  return {
    stat, sublabel, title, description,
    ...(imageUrl && !imageUrl.startsWith('blob:') ? { imageUrl } : {}),
    ...(imageScale !== undefined ? { imageScale } : {}),
    ...(shadow ? { shadow } : {}),
    ...(shadowSize !== undefined ? { shadowSize } : {}),
    ...(shape ? { shape } : {}),
    ...(accentColor ? { accentColor } : {}),
    ...(statBg ? { statBg } : {}),
    ...(infoBg ? { infoBg } : {}),
    ...(showStat !== undefined ? { showStat } : {}),
    ...(showSublabel !== undefined ? { showSublabel } : {}),
    ...(showTitle !== undefined ? { showTitle } : {}),
    ...(showDescription !== undefined ? { showDescription } : {}),
    ...(cardSize !== undefined ? { cardSize } : {}),
    ...(shapeAreaScale !== undefined ? { shapeAreaScale } : {}),
    ...(cardPaddingTop !== undefined ? { cardPaddingTop } : {}),
    ...(cardPaddingRight !== undefined ? { cardPaddingRight } : {}),
    ...(cardPaddingBottom !== undefined ? { cardPaddingBottom } : {}),
    ...(cardPaddingLeft !== undefined ? { cardPaddingLeft } : {}),
    ...(shapeScale !== undefined ? { shapeScale } : {}),
    ...(titleSectionBg !== undefined ? { titleSectionBg } : {}),
    ...(infoPaddingScale !== undefined ? { infoPaddingScale } : {}),
    ...(minInfoHeight !== undefined ? { minInfoHeight } : {}),
    ...(descSectionBg !== undefined ? { descSectionBg } : {}),
    ...(descPaddingScale !== undefined ? { descPaddingScale } : {}),
    ...(minDescHeight !== undefined ? { minDescHeight } : {}),
    ...(titleTextBg !== undefined ? { titleTextBg } : {}),
    ...(titleTextBgPaddingV !== undefined ? { titleTextBgPaddingV } : {}),
    ...(titleTextBgPaddingH !== undefined ? { titleTextBgPaddingH } : {}),
    ...(descTextBg !== undefined ? { descTextBg } : {}),
    ...(descTextBgPaddingV !== undefined ? { descTextBgPaddingV } : {}),
    ...(descTextBgPaddingH !== undefined ? { descTextBgPaddingH } : {}),
    ...(introFeatured !== undefined ? { introFeatured } : {}),
  }
}

export function CreateProject({ template, renderCredits, initialProject }: Props) {
  const isStatsCards = template.slug === 'stats-cards'
  const accentColor = template.accentColor
  const { data: session } = useSession()
  const router = useRouter()
  const { addJob } = useJobQueue()

  const [activePanel, setActivePanel] = useState<Panel | null>('data')
  // Lazy initializer so a resumed draft (initialProject) only overlays these defaults once,
  // on mount — not on every render.
  const [form, setForm] = useState<FormState>(() => {
    const defaults: FormState = {
      title: '',
      theme: isStatsCards ? '#8b2020' : 'default',
      aspectRatio: '16:9',
      quality: '1080p',
      file: null,
      parsedRows: null,
      errors: null,
      musicEnabled: true,
      musicUrl: null,
      musicVolume: 0.5,
      voiceoverEnabled: true,
      voiceoverUrl: null,
      voiceoverVolume: 1.0,
      musicStartSec: null,
      musicEndSec: null,
      voiceoverStartSec: null,
      voiceoverEndSec: null,
      cardShape: 'hex',
      // Bumped from 1.0 — the old default rendered noticeably smaller than the reference
      // size users actually want out of the box; still fully adjustable (0.5-1.5 range)
      // via the Style panel's Card Size slider.
      cardSize: 1.2,
      shapeAreaScale: 1.0,
      shapeScale: 1.0,
      durationSecs: null,
      typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily,
      typoCustomFontName: '',
      typoStatColor: DEFAULT_TYPOGRAPHY.statColor,
      typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor,
      typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor,
      typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor,
      typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale,
      typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale,
      typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale,
      typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale,
      typoStatWeight: DEFAULT_TYPOGRAPHY.statFontWeight,
      typoSublabelWeight: DEFAULT_TYPOGRAPHY.sublabelFontWeight,
      typoTitleWeight: DEFAULT_TYPOGRAPHY.titleFontWeight,
      typoDescWeight: DEFAULT_TYPOGRAPHY.descriptionFontWeight,
      backgroundColor: '#050505',
      cardStatBg: '#141414',
      cardInfoBg: '#111111',
      backgroundImage: null,
      slideDirection: DEFAULT_ANIMATION.slideDirection,
      countUp: DEFAULT_ANIMATION.countUp,
      bouncePreset: DEFAULT_ANIMATION.bouncePreset,
      shapeAnim: DEFAULT_ANIMATION.shapeAnim,
      staggerFrames: 35,
      animSpeed: DEFAULT_ANIMATION.animSpeed,
      showIntro: DEFAULT_ANIMATION.showIntro,
      sequential: DEFAULT_ANIMATION.sequential,
      countUpDurationSecs: null,
      scrollSpeed: DEFAULT_ANIMATION.scrollSpeed,
      pageTransition: 'slide' as PageTransition,
      sizeByRecency: DEFAULT_ANIMATION.sizeByRecency ?? false,
      recencyShrinkAmount: DEFAULT_ANIMATION.recencyShrinkAmount ?? 0.13,
      shapeShadow: 'md' as ShapeShadow,
      shadowSize: 1.0,
      shape3d: false,
      cardPaddingTop: 0,
      cardPaddingRight: 0,
      cardPaddingBottom: 0,
      cardPaddingLeft: 0,
      styleTarget: 'all' as const,
      imageMode: 'inline' as const,
      showStat: true,
      showSublabel: true,
      showTitle: true,
      showDescription: true,
      titlePosition: 'info' as TitlePosition,
      infoPaddingScale: 1.0,
      minInfoHeight: 0,
      descPaddingScale: 1.0,
      minDescHeight: 0,
      titleSectionBg: '',
      descSectionBg: '',
      titleTextBg: '',
      descTextBg: '',
      titleTextBgPaddingV: 4,
      titleTextBgPaddingH: 16,
      descTextBgPaddingV: 4,
      descTextBgPaddingH: 16,
      layoutMode: 'default' as const,
      introEnabled: false,
      introMode: 'text' as IntroOutroMode,
      // Default sensible out-of-the-box: Logo Badge always shows something even with no
      // data yet — not Fast Preview, which renders nothing useful before any rows exist
      // (and, once rows do exist, needs them explicitly marked "Show in Intro" first).
      introTemplate: 'logo' as IntroOutroTemplate,
      introTitleText: '',
      introSubtitleText: '',
      introBackgroundColor: '#0a0a0a',
      introDurationSecs: 3,
      introMediaUrl: null,
      introLogoUrl: null,
      introAnimation: 'zoom' as IntroOutroAnimation,
      introTitleColor: '',
      introSubtitleColor: '',
      introTitleSize: 1,
      introSubtitleSize: 1,
      introSpeedIndependent: false,
      introSpeedScale: 1.5,
      outroEnabled: false,
      outroMode: 'text' as IntroOutroMode,
      outroTemplate: 'minimal' as IntroOutroTemplate,
      outroTitleText: 'Thanks for Watching!',
      outroSubtitleText: '',
      outroBackgroundColor: '#0a0a0a',
      outroDurationSecs: 3,
      outroMediaUrl: null,
      outroLogoUrl: null,
      outroAnimation: 'zoom' as IntroOutroAnimation,
      outroTitleColor: '',
      outroSubtitleColor: '',
      outroTitleSize: 1,
      outroSubtitleSize: 1,
      outroCardCount: 4,
      thumbnailCardColors: [...THUMBNAIL_PALETTE],
      thumbnailGlowIntensity: 0.5,
    }
    return initialProject ? applyProjectToForm(defaults, initialProject) : defaults
  })

  const [editableRows, setEditableRows] = useState<EditableRow[]>(() => {
    if (initialProject) return hydrateRows(initialProject, isStatsCards).editableRows
    const defaultRows: EditableRow[] = 'defaultRows' in template
      ? ([...(template.defaultRows as unknown as { stat: string; sublabel: string; title: string; description: string; imageUrl?: string; imageScale?: number; accentColor?: string; statBg?: string; infoBg?: string }[])]).map(r => ({ ...emptyRow(), ...r, ...(r.imageUrl ? { imagePreview: r.imageUrl } : {}) }))
      : [emptyRow()]
    return defaultRows
  })
  const [editableGenericRows, setEditableGenericRows] = useState<Record<string, string>[] | null>(
    () => initialProject ? hydrateRows(initialProject, isStatsCards).editableGenericRows : null
  )
  const [rowsHistory, setRowsHistory] = useState<EditableRow[][]>([])
  const [rowsRedoStack, setRowsRedoStack] = useState<EditableRow[][]>([])
  const skipHistoryRef = useRef(false)
  const prevRowsRef = useRef(editableRows)
  const isFirstRowsRenderRef = useRef(true)
  const [canvasZoom, setCanvasZoom] = useState(1)
  const [hoveredRow, setHoveredRow] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isRendering, setIsRendering] = useState(false)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [savedProjectId, setSavedProjectId] = useState<string | null>(initialProject?.projectId ?? null)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(initialProject?.thumbnailUrl ?? null)
  const [thumbnailGenerating, setThumbnailGenerating] = useState(false)
  const [thumbnailError, setThumbnailError] = useState<string | null>(null)
  const [musicUploading, setMusicUploading] = useState(false)
  const [musicFileName, setMusicFileName] = useState<string | null>(null)
  const [musicDurationSec, setMusicDurationSec] = useState<number | null>(null)
  const [voiceoverUploading, setVoiceoverUploading] = useState(false)
  const [voiceoverFileName, setVoiceoverFileName] = useState<string | null>(null)
  const [voiceoverDurationSec, setVoiceoverDurationSec] = useState<number | null>(null)
  const [bgImageUploading, setBgImageUploading] = useState(false)
  const [bgImageFileName, setBgImageFileName] = useState<string | null>(null)
  const [introMediaUploading, setIntroMediaUploading] = useState(false)
  const [introMediaFileName, setIntroMediaFileName] = useState<string | null>(null)
  const [outroMediaUploading, setOutroMediaUploading] = useState(false)
  const [outroMediaFileName, setOutroMediaFileName] = useState<string | null>(null)
  const [introLogoUploading, setIntroLogoUploading] = useState(false)
  const [outroLogoUploading, setOutroLogoUploading] = useState(false)
  const [currentFrame, setCurrentFrame] = useState(0)
  const [selectedRow, setSelectedRow] = useState<number | null>(null)
  const [dataView, setDataView] = useState<'list' | 'table'>('list')
  const [expandCell, setExpandCell] = useState<
    { kind: 'tpl'; row: number; field: 'stat' | 'sublabel' | 'title' | 'description'; label: string }
    | { kind: 'generic'; row: number; col: string }
    | { kind: 'image'; row: number }
    | null
  >(null)
  const [imageModalTab, setImageModalTab] = useState<'library' | 'upload' | 'url'>('library')
  const [imageLibCat, setImageLibCat] = useState<'flags' | 'emojis' | 'shapes' | 'life'>('flags')
  const [globalImageScale, setGlobalImageScale] = useState(1.0)

  const playerRef = useRef<PlayerRef>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const musicFileInputRef = useRef<HTMLInputElement>(null)
  const voiceoverFileInputRef = useRef<HTMLInputElement>(null)
  const bgImageInputRef = useRef<HTMLInputElement>(null)
  const introMediaInputRef = useRef<HTMLInputElement>(null)
  const outroMediaInputRef = useRef<HTMLInputElement>(null)
  const introLogoInputRef = useRef<HTMLInputElement>(null)
  const outroLogoInputRef = useRef<HTMLInputElement>(null)
  const cardImageInputRefs = useRef<Record<number, HTMLInputElement | null>>({})
  const timelineRef = useRef<HTMLDivElement>(null)
  const [timelineDragging, setTimelineDragging] = useState(false)
  const [panelWidth, setPanelWidth] = useState(340)
  const [panelResizing, setPanelResizing] = useState(false)
  const [fullPageData, setFullPageData] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [showVideoInfo, setShowVideoInfo] = useState(false)
  const [canvasH, setCanvasH] = useState<number | null>(null)
  const [canvasResizing, setCanvasResizing] = useState(false)
  const canvasResizeStartRef = useRef<{ y: number; h: number } | null>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const [canvasFitSize, setCanvasFitSize] = useState<{ w: number; h: number } | null>(null)
  // Intro/Outro's two-column template + animation grids feel cramped at the default
  // 340px — bump the panel wider the first time it's opened, but only up (never
  // shrinks a width the user already dragged bigger, and never overrides a manual
  // resize by snapping back down).
  const togglePanel = useCallback((p: Panel) => {
    setActivePanel(cur => cur === p ? null : p)
    if (p === 'introOutro') setPanelWidth(w => Math.max(w, 400))
  }, [])

  const togglePreview = useCallback((e?: React.MouseEvent) => {
    if (isPreviewPlaying) { playerRef.current?.pause(); setIsPreviewPlaying(false) }
    else { playerRef.current?.play(e); setIsPreviewPlaying(true) }
  }, [isPreviewPlaying])

  const addRow = useCallback(() => {
    setEditableRows(rows => [...rows, emptyRow()])
  }, [])

  const setRowImageUrl = useCallback((index: number, url: string) => {
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imageUrl: url || undefined, imagePreview: url || undefined, imageUploading: false } : r))
  }, [])

  const updateRow = useCallback((index: number, field: 'stat' | 'sublabel' | 'title' | 'description', value: string) => {
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, [field]: value } : r))
  }, [])

  const removeRow = useCallback((index: number) => {
    setEditableRows(rows => { const u = rows.filter((_, i) => i !== index); return u.length === 0 ? [emptyRow()] : u })
  }, [])

  const updateGenericRow = useCallback((rowIndex: number, col: string, value: string) => {
    setEditableGenericRows(rows => rows ? rows.map((r, i) => i === rowIndex ? { ...r, [col]: value } : r) : rows)
  }, [])

  const handleExcelUpload = useCallback(async (file: File) => {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setForm(f => ({ ...f, errors: { file: 'Upload a .xlsx file' } })); return
    }
    setForm(f => ({ ...f, file, errors: null, parsedRows: null }))
    const fd = new FormData(); fd.append('file', file); fd.append('slug', template.slug)
    const res = await fetch('/api/validate-sheet', { method: 'POST', body: fd })
    const data = await res.json()
    if (!data.valid) {
      setForm(f => ({ ...f, errors: { file: data.errors?.join(' · ') ?? 'Invalid file' }, parsedRows: null }))
    } else {
      setForm(f => ({ ...f, errors: null, parsedRows: data.rows }))
      if (isStatsCards) {
        setEditableRows((data.rows as Record<string, unknown>[]).map(r => ({ ...emptyRow(), stat: String(r.stat ?? ''), sublabel: String(r.sublabel ?? ''), title: String(r.title ?? ''), description: String(r.description ?? '') })))
        setForm(f => ({ ...f, styleTarget: 'all' as const }))
      } else {
        setEditableGenericRows((data.rows as Record<string, unknown>[]).map(r =>
          Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v ?? '')]))
        ))
      }
    }
  }, [template.slug, isStatsCards])

  const handleCardImageFile = useCallback(async (index: number, file: File) => {
    const preview = URL.createObjectURL(file)
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imagePreview: preview, imageUploading: true } : r))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-card-image', { method: 'POST', body: fd })
    const data = await res.json()
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imageUploading: false, imageUrl: data.url ?? r.imageUrl } : r))
  }, [])

  // Covers resuming a draft that already has a saved track/voiceover from a previous
  // session — no local File was ever picked this session, so handleMusicFile/
  // handleVoiceoverFile never ran to compute a duration for it.
  useEffect(() => {
    if (!form.musicUrl || musicDurationSec !== null) return
    readAudioDuration(form.musicUrl).then(setMusicDurationSec).catch(() => {})
  }, [form.musicUrl, musicDurationSec])

  useEffect(() => {
    if (!form.voiceoverUrl || voiceoverDurationSec !== null) return
    readAudioDuration(form.voiceoverUrl).then(setVoiceoverDurationSec).catch(() => {})
  }, [form.voiceoverUrl, voiceoverDurationSec])

  const handleMusicFile = useCallback(async (file: File) => {
    setMusicUploading(true); setMusicFileName(file.name); setMusicDurationSec(null); setForm(f => ({ ...f, musicUrl: null }))
    readAudioDuration(file).then(setMusicDurationSec).catch(() => {})
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-audio', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok || !data.url) {
      setRenderError(data.error ?? 'Music upload failed. Please try a different file.')
      setMusicFileName(null); setMusicUploading(false)
      return
    }
    setForm(f => ({ ...f, musicUrl: data.url })); setMusicUploading(false)
  }, [])

  const handleVoiceoverFile = useCallback(async (file: File) => {
    setVoiceoverUploading(true); setVoiceoverFileName(file.name); setVoiceoverDurationSec(null); setForm(f => ({ ...f, voiceoverUrl: null }))
    readAudioDuration(file).then(setVoiceoverDurationSec).catch(() => {})
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-audio', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok || !data.url) {
      setRenderError(data.error ?? 'Voiceover upload failed. Please try a different file.')
      setVoiceoverFileName(null); setVoiceoverUploading(false)
      return
    }
    setForm(f => ({ ...f, voiceoverUrl: data.url })); setVoiceoverUploading(false)
  }, [])

  const handleBgImageFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setBgImageUploading(true); setBgImageFileName(file.name); setForm(f => ({ ...f, backgroundImage: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-card-image', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, backgroundImage: data.url ?? f.backgroundImage })); setBgImageUploading(false)
  }, [])

  const handleIntroMediaFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setIntroMediaUploading(true); setIntroMediaFileName(file.name); setForm(f => ({ ...f, introMediaUrl: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-intro-outro-media', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, introMediaUrl: data.url ?? f.introMediaUrl })); setIntroMediaUploading(false)
  }, [])

  const handleOutroMediaFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setOutroMediaUploading(true); setOutroMediaFileName(file.name); setForm(f => ({ ...f, outroMediaUrl: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-intro-outro-media', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, outroMediaUrl: data.url ?? f.outroMediaUrl })); setOutroMediaUploading(false)
  }, [])

  const handleIntroLogoFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setIntroLogoUploading(true); setForm(f => ({ ...f, introLogoUrl: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-intro-outro-media', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, introLogoUrl: data.url ?? f.introLogoUrl })); setIntroLogoUploading(false)
  }, [])

  const handleOutroLogoFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setOutroLogoUploading(true); setForm(f => ({ ...f, outroLogoUrl: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-intro-outro-media', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, outroLogoUrl: data.url ?? f.outroLogoUrl })); setOutroLogoUploading(false)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]; if (file) handleExcelUpload(file)
  }, [handleExcelUpload])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    if (isFirstRowsRenderRef.current) { isFirstRowsRenderRef.current = false; prevRowsRef.current = editableRows; return }
    if (skipHistoryRef.current) { skipHistoryRef.current = false; prevRowsRef.current = editableRows; return }
    setRowsHistory(h => [...h, prevRowsRef.current].slice(-50))
    setRowsRedoStack([])
    prevRowsRef.current = editableRows
  }, [editableRows])

  const handleUndoRows = useCallback(() => {
    setRowsHistory(h => {
      if (h.length === 0) return h
      const prev = h[h.length - 1]
      setRowsRedoStack(r => [...r, editableRows])
      skipHistoryRef.current = true
      setEditableRows(prev)
      return h.slice(0, -1)
    })
  }, [editableRows])

  const handleRedoRows = useCallback(() => {
    setRowsRedoStack(r => {
      if (r.length === 0) return r
      const next = r[r.length - 1]
      setRowsHistory(h => [...h, editableRows])
      skipHistoryRef.current = true
      setEditableRows(next)
      return r.slice(0, -1)
    })
  }, [editableRows])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    const handler = ({ detail }: { detail: { frame: number } }) => {
      setCurrentFrame(detail.frame)
    }
    player.addEventListener('timeupdate', handler)
    return () => player.removeEventListener('timeupdate', handler)
  })

  const filledRows = editableRows.filter(r => r.stat.trim() || r.sublabel.trim() || r.title.trim() || r.description.trim())
  const previewRows = filledRows.map(({ stat, sublabel, title, description, imageUrl, imagePreview, imageScale, shadow, shadowSize, shape, accentColor, statBg, infoBg, showStat, showSublabel, showTitle, showDescription, cardSize: rowCardSize, shapeAreaScale: rowShapeAreaScale, cardPaddingTop: rowPadTop, cardPaddingRight: rowPadRight, cardPaddingBottom: rowPadBottom, cardPaddingLeft: rowPadLeft, shapeScale: rowShapeScale, titleSectionBg: rowTitleSectionBg, infoPaddingScale: rowInfoPaddingScale, minInfoHeight: rowMinInfoHeight, descSectionBg: rowDescSectionBg, descPaddingScale: rowDescPaddingScale, minDescHeight: rowMinDescHeight, titleTextBg: rowTitleTextBg, titleTextBgPaddingV: rowTitleTextBgPaddingV, titleTextBgPaddingH: rowTitleTextBgPaddingH, descTextBg: rowDescTextBg, descTextBgPaddingV: rowDescTextBgPaddingV, descTextBgPaddingH: rowDescTextBgPaddingH, introFeatured }, rowIdx) => {
    const paletteEntry = form.layoutMode === 'portrait-stack' ? CARD_LAYOUT_PALETTE[rowIdx % CARD_LAYOUT_PALETTE.length] : undefined
    const effAccentColor = accentColor ?? paletteEntry?.accentColor
    const effStatBg = statBg ?? paletteEntry?.statBg
    const effInfoBg = infoBg ?? paletteEntry?.infoBg
    return ({
    stat, sublabel, title, description,
    // imagePreview is the blob URL (available immediately on file select); imageUrl is the server URL (available after upload)
    ...((imagePreview || imageUrl) ? { imageUrl: imagePreview ?? imageUrl } : {}),
    ...(imageScale !== undefined ? { imageScale } : {}),
    ...(shadow ? { shadow } : {}),
    ...(shadowSize !== undefined ? { shadowSize } : {}),
    ...(shape ? { shape } : {}),
    ...(effAccentColor ? { accentColor: effAccentColor } : {}),
    ...(effStatBg ? { statBg: effStatBg } : {}),
    ...(effInfoBg ? { infoBg: effInfoBg } : {}),
    ...(showStat !== undefined ? { showStat } : {}),
    ...(showSublabel !== undefined ? { showSublabel } : {}),
    ...(showTitle !== undefined ? { showTitle } : {}),
    ...(showDescription !== undefined ? { showDescription } : {}),
    ...(rowCardSize !== undefined ? { cardSize: rowCardSize } : {}),
    ...(rowShapeAreaScale !== undefined ? { shapeAreaScale: rowShapeAreaScale } : {}),
    ...(rowPadTop !== undefined ? { cardPaddingTop: rowPadTop } : {}),
    ...(rowPadRight !== undefined ? { cardPaddingRight: rowPadRight } : {}),
    ...(rowPadBottom !== undefined ? { cardPaddingBottom: rowPadBottom } : {}),
    ...(rowPadLeft !== undefined ? { cardPaddingLeft: rowPadLeft } : {}),
    ...(rowShapeScale !== undefined ? { shapeScale: rowShapeScale } : {}),
    ...(rowTitleSectionBg !== undefined ? { titleSectionBg: rowTitleSectionBg } : {}),
    ...(rowInfoPaddingScale !== undefined ? { infoPaddingScale: rowInfoPaddingScale } : {}),
    ...(rowMinInfoHeight !== undefined ? { minInfoHeight: rowMinInfoHeight } : {}),
    ...(rowDescSectionBg !== undefined ? { descSectionBg: rowDescSectionBg } : {}),
    ...(rowDescPaddingScale !== undefined ? { descPaddingScale: rowDescPaddingScale } : {}),
    ...(rowMinDescHeight !== undefined ? { minDescHeight: rowMinDescHeight } : {}),
    ...(rowTitleTextBg !== undefined ? { titleTextBg: rowTitleTextBg } : {}),
    ...(rowTitleTextBgPaddingV !== undefined ? { titleTextBgPaddingV: rowTitleTextBgPaddingV } : {}),
    ...(rowTitleTextBgPaddingH !== undefined ? { titleTextBgPaddingH: rowTitleTextBgPaddingH } : {}),
    ...(rowDescTextBg !== undefined ? { descTextBg: rowDescTextBg } : {}),
    ...(rowDescTextBgPaddingV !== undefined ? { descTextBgPaddingV: rowDescTextBgPaddingV } : {}),
    ...(rowDescTextBgPaddingH !== undefined ? { descTextBgPaddingH: rowDescTextBgPaddingH } : {}),
    ...(introFeatured !== undefined ? { introFeatured } : {}),
  })
  })

  const isVertical = form.aspectRatio === '9:16'
  const isConveyor = form.slideDirection === 'conveyor'
  const scrollPageSize = isConveyor ? 1 : isVertical ? 1 : 4
  const numScrolls = Math.max(0, previewRows.length - scrollPageSize)
  const compW = isVertical ? 1080 : 1920
  const compH = isVertical ? 1920 : 1080
  // Only text-mode intro/outro affects the Remotion composition's own frame count —
  // media-mode is stitched on after render (ffmpeg), so it isn't reflected in the
  // editor's live duration/preview here (see the note in the Intro/Outro panel).
  // Fast Preview segments need at least one row marked "Show in Intro" — without that
  // they'd render blank, so the live preview skips their duration too instead of showing
  // a stretch of dead black time. Mirrors the same gating in StatsCards.tsx's own render.
  const previewIntroIsFastPreview = form.introTemplate === 'shuffle' || form.introTemplate === 'highlights'
  const previewHasFeaturedCards = filledRows.some(r => r.introFeatured)
  const previewCustomIntroFrames = form.introEnabled && form.introMode === 'text' && !(previewIntroIsFastPreview && !previewHasFeaturedCards)
    ? Math.max(1, Math.round(form.introDurationSecs * 30)) : 0
  const previewOutroFrames = form.outroEnabled && form.outroMode === 'text' ? Math.max(1, Math.round(form.outroDurationSecs * 30)) : 0
  // Same "new custom intro wins" rule as StatsCards.tsx — the legacy Title Intro Card
  // never stacks in front of a configured Intro-panel intro.
  const previewEffectiveShowIntro = form.showIntro && !(form.introEnabled && form.introMode === 'text')
  const naturalDurationSecs = calcNaturalDurationSecs(previewRows, form.aspectRatio, form.cardSize, form.staggerFrames, form.animSpeed, previewEffectiveShowIntro, form.sequential, form.scrollSpeed, form.layoutMode, previewCustomIntroFrames, previewOutroFrames, isConveyor)
  const previewDuration = calcStatsCardsDuration(previewRows, form.aspectRatio, form.cardSize, form.durationSecs ?? undefined, form.staggerFrames, form.animSpeed, previewEffectiveShowIntro, form.sequential, form.scrollSpeed, form.layoutMode, previewCustomIntroFrames, previewOutroFrames, isConveyor)
  const cardEnterFrames = calcCardEnterFrames(previewRows, form.aspectRatio, form.cardSize, form.staggerFrames, form.animSpeed, previewEffectiveShowIntro, form.sequential, form.scrollSpeed, form.layoutMode, previewCustomIntroFrames, form.durationSecs ?? undefined, isConveyor)

  const seekToMouseX = useCallback((clientX: number) => {
    const rect = timelineRef.current?.getBoundingClientRect()
    if (!rect || previewDuration <= 1) return
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const frame = Math.round(ratio * (previewDuration - 1))
    setCurrentFrame(frame)
    playerRef.current?.pause()
    setIsPreviewPlaying(false)
    playerRef.current?.seekTo(frame)
  }, [previewDuration])

  useEffect(() => {
    if (!timelineDragging) return
    const onMove = (e: MouseEvent) => seekToMouseX(e.clientX)
    const onUp = () => setTimelineDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [timelineDragging, seekToMouseX])

  useEffect(() => {
    if (!panelResizing) return
    const onMove = (e: MouseEvent) => setPanelWidth(Math.max(220, Math.min(600, e.clientX - 52)))
    const onUp = () => setPanelResizing(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [panelResizing])


  useEffect(() => {
    if (!canvasResizing) return
    const onMove = (e: MouseEvent) => {
      if (!canvasResizeStartRef.current) return
      const delta = e.clientY - canvasResizeStartRef.current.y
      setCanvasH(Math.max(120, Math.min(window.innerHeight - 200, canvasResizeStartRef.current.h + delta)))
    }
    const onUp = () => setCanvasResizing(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [canvasResizing])

  useEffect(() => {
    const el = canvasContainerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      setCanvasFitSize(prev => (prev && prev.w === width && prev.h === height) ? prev : { w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const customFontName = form.typoCustomFontName.trim()
  const previewTypography: Partial<TypographyConfig> = {
    fontFamily: form.typoFontFamily, statColor: form.typoStatColor, sublabelColor: form.typoSublabelColor,
    titleColor: form.typoTitleColor, descriptionColor: form.typoDescColor,
    statFontScale: form.typoStatScale, sublabelFontScale: form.typoSublabelScale,
    titleFontScale: form.typoTitleScale, descriptionFontScale: form.typoDescScale,
    statFontWeight: form.typoStatWeight as FontWeight, sublabelFontWeight: form.typoSublabelWeight as FontWeight,
    titleFontWeight: form.typoTitleWeight as FontWeight, descriptionFontWeight: form.typoDescWeight as FontWeight,
    ...(customFontName ? {
      customFontFamily: `'${customFontName}', sans-serif`,
      customFontImportUrl: `https://fonts.googleapis.com/css2?family=${customFontName.replace(/\s+/g, '+')}:wght@400;500;600;700;800;900&display=swap`,
    } : {}),
  }

  const previewAnimation: Partial<AnimationConfig> = {
    slideDirection: form.slideDirection,
    countUp: form.countUp,
    bouncePreset: form.bouncePreset,
    shapeAnim: form.shapeAnim,
    staggerFrames: form.staggerFrames,
    animSpeed: form.animSpeed,
    showIntro: form.showIntro,
    sequential: form.sequential,
    countUpDuration: form.countUpDurationSecs ?? undefined,
    scrollSpeed: form.scrollSpeed,
    pageTransition: form.pageTransition,
    sizeByRecency: form.sizeByRecency,
    recencyShrinkAmount: form.recencyShrinkAmount,
  }

  const previewIntroOutro: Partial<IntroOutroConfig> = {
    introEnabled: form.introEnabled, introMode: form.introMode, introTemplate: form.introTemplate,
    introTitleText: form.introTitleText, introSubtitleText: form.introSubtitleText,
    introBackgroundColor: form.introBackgroundColor, introDurationSecs: form.introDurationSecs,
    introLogoUrl: form.introLogoUrl,
    introAnimation: form.introAnimation, introTitleColor: form.introTitleColor, introSubtitleColor: form.introSubtitleColor,
    introTitleSize: form.introTitleSize, introSubtitleSize: form.introSubtitleSize,
    introSpeedIndependent: form.introSpeedIndependent, introSpeedScale: form.introSpeedScale,
    outroEnabled: form.outroEnabled, outroMode: form.outroMode, outroTemplate: form.outroTemplate,
    outroTitleText: form.outroTitleText, outroSubtitleText: form.outroSubtitleText,
    outroBackgroundColor: form.outroBackgroundColor, outroDurationSecs: form.outroDurationSecs,
    outroLogoUrl: form.outroLogoUrl,
    outroAnimation: form.outroAnimation, outroTitleColor: form.outroTitleColor, outroSubtitleColor: form.outroSubtitleColor,
    outroTitleSize: form.outroTitleSize, outroSubtitleSize: form.outroSubtitleSize, outroCardCount: form.outroCardCount,
  }

  // Thumbnail panel — same "featured rows, else spread across the dataset" sampling as
  // Fast Preview, capped at 4 so the still frame never needs pagination scrolling. Rows
  // themselves are untouched (same shape/accent colors as the real video) — only the
  // per-card background glow (cardBackgroundColors, standalone-configurable below) adds
  // color, mirroring the overrides render-thumbnail.ts applies server-side so this
  // client-side preview matches the actual exported PNG.
  const thumbnailFeaturedRows = filledRows.filter(r => r.introFeatured)
  const thumbnailSampleRows = sampleRows(thumbnailFeaturedRows.length > 0 ? thumbnailFeaturedRows : filledRows, 4).map(toSheetDataRow)
  const thumbnailInputProps = {
    rows: thumbnailSampleRows, theme: form.theme, title: form.title || template.name, aspectRatio: form.aspectRatio,
    cardShape: form.cardShape, cardSize: form.cardSize, shapeAreaScale: form.shapeAreaScale, shapeScale: form.shapeScale,
    typography: previewTypography, backgroundColor: form.backgroundColor, cardStatBg: form.cardStatBg, cardInfoBg: form.cardInfoBg,
    backgroundImage: form.backgroundImage ?? undefined, shapeShadow: form.shapeShadow, shadowSize: form.shadowSize, shape3d: form.shape3d,
    cardPaddingTop: form.cardPaddingTop, cardPaddingRight: form.cardPaddingRight, cardPaddingBottom: form.cardPaddingBottom, cardPaddingLeft: form.cardPaddingLeft,
    imageMode: form.imageMode, showStat: form.showStat, showSublabel: form.showSublabel, showTitle: form.showTitle, showDescription: form.showDescription,
    titlePosition: form.titlePosition, infoPaddingScale: form.infoPaddingScale, minInfoHeight: form.minInfoHeight, descPaddingScale: form.descPaddingScale, minDescHeight: form.minDescHeight,
    titleSectionBg: form.titleSectionBg || undefined, descSectionBg: form.descSectionBg || undefined, titleTextBg: form.titleTextBg || undefined, descTextBg: form.descTextBg || undefined,
    titleTextBgPaddingV: form.titleTextBgPaddingV, titleTextBgPaddingH: form.titleTextBgPaddingH, descTextBgPaddingV: form.descTextBgPaddingV, descTextBgPaddingH: form.descTextBgPaddingH,
    // animSpeed is a duration *multiplier* (Fast preset = 0.4, Slow = 2.5) — 0.3 shortens
    // slide/count-up well below default, not stretches it, so frame 60 lands settled.
    durationSecs: 4,
    animation: { staggerFrames: 1, animSpeed: 0.3, sequential: false, showIntro: false },
    introOutro: undefined,
    cardBackgroundColors: form.thumbnailCardColors,
    cardGlowIntensity: form.thumbnailGlowIntensity,
  }

  const previewMusicUrl = form.musicEnabled
    ? (form.musicUrl ?? ('defaultMusicUrl' in template ? (template as Record<string, unknown>).defaultMusicUrl as string : undefined))
    : undefined
  const previewVoiceoverUrl = form.voiceoverEnabled
    ? (form.voiceoverUrl ?? ('defaultVoiceoverUrl' in template ? (template as Record<string, unknown>).defaultVoiceoverUrl as string : undefined))
    : undefined

  // Single snapshot of everything a render needs to persist — shared by autosave (fires on
  // every change) and the Render button (flushed once, immediately before /start).
  const projectPayload = {
    templateId: template.slug, title: form.title.trim(), theme: form.theme, aspectRatio: form.aspectRatio,
    layoutMode: form.layoutMode, quality: form.quality,
    sheetData: isStatsCards ? filledRows.map(toSheetDataRow) : (editableGenericRows ?? []),
    musicUrl: previewMusicUrl ?? null, musicVolume: form.musicVolume,
    voiceoverUrl: previewVoiceoverUrl ?? null, voiceoverVolume: form.voiceoverVolume,
    musicStartSec: form.musicStartSec, musicEndSec: form.musicEndSec,
    voiceoverStartSec: form.voiceoverStartSec, voiceoverEndSec: form.voiceoverEndSec,
    cardShape: form.cardShape, cardSize: form.cardSize, shapeAreaScale: form.shapeAreaScale, shapeScale: form.shapeScale,
    durationSecs: form.durationSecs, typography: previewTypography,
    backgroundColor: form.backgroundColor, cardStatBg: form.cardStatBg, cardInfoBg: form.cardInfoBg,
    // blob: is a local object-URL preview — only send it once it's been uploaded to S3.
    backgroundImage: form.backgroundImage?.startsWith('blob:') ? null : form.backgroundImage,
    animation: previewAnimation, shapeShadow: form.shapeShadow, shadowSize: form.shadowSize, shape3d: form.shape3d,
    cardPaddingTop: form.cardPaddingTop, cardPaddingRight: form.cardPaddingRight,
    cardPaddingBottom: form.cardPaddingBottom, cardPaddingLeft: form.cardPaddingLeft,
    imageMode: form.imageMode, showStat: form.showStat, showSublabel: form.showSublabel,
    showTitle: form.showTitle, showDescription: form.showDescription, titlePosition: form.titlePosition,
    infoPaddingScale: form.infoPaddingScale, minInfoHeight: form.minInfoHeight,
    descPaddingScale: form.descPaddingScale, minDescHeight: form.minDescHeight,
    titleSectionBg: form.titleSectionBg || null, descSectionBg: form.descSectionBg || null,
    titleTextBg: form.titleTextBg || null, descTextBg: form.descTextBg || null,
    titleTextBgPaddingV: form.titleTextBgPaddingV, titleTextBgPaddingH: form.titleTextBgPaddingH,
    descTextBgPaddingV: form.descTextBgPaddingV, descTextBgPaddingH: form.descTextBgPaddingH,
    introEnabled: form.introEnabled, introMode: form.introMode, introTemplate: form.introTemplate,
    introTitleText: form.introTitleText, introSubtitleText: form.introSubtitleText,
    introBackgroundColor: form.introBackgroundColor, introDurationSecs: form.introDurationSecs,
    // blob: is a local object-URL preview — only send it once it's been uploaded to S3.
    introMediaUrl: form.introMediaUrl?.startsWith('blob:') ? null : form.introMediaUrl,
    introLogoUrl: form.introLogoUrl?.startsWith('blob:') ? null : form.introLogoUrl,
    introAnimation: form.introAnimation, introTitleColor: form.introTitleColor || null, introSubtitleColor: form.introSubtitleColor || null,
    introTitleSize: form.introTitleSize, introSubtitleSize: form.introSubtitleSize,
    introSpeedIndependent: form.introSpeedIndependent, introSpeedScale: form.introSpeedScale,
    outroEnabled: form.outroEnabled, outroMode: form.outroMode, outroTemplate: form.outroTemplate,
    outroTitleText: form.outroTitleText, outroSubtitleText: form.outroSubtitleText,
    outroBackgroundColor: form.outroBackgroundColor, outroDurationSecs: form.outroDurationSecs,
    outroMediaUrl: form.outroMediaUrl?.startsWith('blob:') ? null : form.outroMediaUrl,
    outroLogoUrl: form.outroLogoUrl?.startsWith('blob:') ? null : form.outroLogoUrl,
    outroAnimation: form.outroAnimation, outroTitleColor: form.outroTitleColor || null, outroSubtitleColor: form.outroSubtitleColor || null,
    outroTitleSize: form.outroTitleSize, outroSubtitleSize: form.outroSubtitleSize, outroCardCount: form.outroCardCount,
    thumbnailCardColors: form.thumbnailCardColors,
    thumbnailGlowIntensity: form.thumbnailGlowIntensity,
  }
  // Manual save only (no autosave — see useAutosave.ts for the debounced version kept
  // for reference). POSTs a new DRAFT row on first save, PATCHes it on every save after.
  const lastSavedPayloadRef = useRef<string | null>(null)
  const handleSaveDraft = useCallback(async (): Promise<string | null> => {
    if (!form.title.trim()) { setRenderError('Add a title before saving.'); return null }
    setSaveStatus('saving')
    const payloadJson = JSON.stringify(projectPayload)
    try {
      const res = await fetch(savedProjectId ? `/api/projects/${savedProjectId}` : '/api/projects', {
        method: savedProjectId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payloadJson,
      })
      if (!res.ok) throw new Error(await res.text())
      const id = savedProjectId ?? (await res.json()).projectId as string
      if (!savedProjectId) setSavedProjectId(id)
      lastSavedPayloadRef.current = payloadJson
      setSaveStatus('saved')
      return id
    } catch {
      setSaveStatus('error')
      return null
    }
  }, [form.title, savedProjectId, projectPayload])

  // Flipped by handleCancelThumbnail — checked between/after every await in the poll
  // loop below so a cancel takes effect immediately instead of waiting out the rest of
  // the 2-minute timeout.
  const thumbnailCancelRef = useRef(false)

  const handleGenerateThumbnail = useCallback(async () => {
    thumbnailCancelRef.current = false
    setThumbnailError(null)
    setThumbnailGenerating(true)
    try {
      // Thumbnail render reads the DB row, not live editor state — save first so it
      // never generates off stale data (same reasoning as the render/start route's own
      // pre-queue save).
      const projectId = await handleSaveDraft()
      if (!projectId) { setThumbnailError('Save failed — fix the error above and try again.'); return }

      const startRes = await fetch(`/api/thumbnail/${projectId}`, { method: 'POST' })
      if (!startRes.ok) throw new Error(await startRes.text())

      // Poll until the worker writes thumbnailUrl — a still frame is fast, but give it
      // a couple minutes of headroom before giving up.
      for (let attempt = 0; attempt < 60; attempt++) {
        if (thumbnailCancelRef.current) return
        await new Promise(r => setTimeout(r, 2000))
        if (thumbnailCancelRef.current) return
        const statusRes = await fetch(`/api/thumbnail/${projectId}`)
        if (!statusRes.ok) continue
        const data = await statusRes.json()
        if (data.thumbnailUrl) { setThumbnailUrl(data.thumbnailUrl); return }
      }
      if (!thumbnailCancelRef.current) setThumbnailError('Thumbnail is taking longer than expected — try again in a moment.')
    } catch (err) {
      if (!thumbnailCancelRef.current) setThumbnailError(err instanceof Error ? err.message : 'Thumbnail generation failed.')
    } finally {
      setThumbnailGenerating(false)
    }
  }, [handleSaveDraft])

  const handleCancelThumbnail = useCallback(() => {
    thumbnailCancelRef.current = true
    setThumbnailGenerating(false)
    if (savedProjectId) {
      fetch(`/api/thumbnail/${savedProjectId}/cancel`, { method: 'POST' }).catch(() => {})
    }
  }, [savedProjectId])

  // Stale "Saved" label misleads once the user edits again — drop back to idle.
  useEffect(() => {
    if (saveStatus === 'saved' && JSON.stringify(projectPayload) !== lastSavedPayloadRef.current) {
      setSaveStatus('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(projectPayload)])

  const dispTotalSecs = previewRows.length > 0 ? previewDuration / 30 : 0
  const dispMins = Math.floor(dispTotalSecs / 60)
  const dispSecs = Math.floor(dispTotalSecs % 60)
  const dispMs = Math.round((dispTotalSecs % 1) * 1000)
  const playPercent = previewRows.length > 0 ? Math.max(0, Math.min(100, (currentFrame / Math.max(previewDuration - 1, 1)) * 100)) : 0

  const showCanvas = previewRows.length > 0
  const dataReady = isStatsCards
    ? (filledRows.length > 0 && filledRows.every(r => r.stat.trim() && r.sublabel.trim() && r.title.trim() && r.description.trim()))
    : (editableGenericRows !== null && editableGenericRows.length > 0)
  // Fast Preview intro needs at least one row explicitly marked "Show in Intro" — no more
  // silently auto-picking cards across the dataset. Outro is untouched; it still auto-picks
  // (a separate ask).
  const introFastPreviewActive = form.introEnabled && form.introMode === 'text'
    && (form.introTemplate === 'shuffle' || form.introTemplate === 'highlights')
  const introNeedsFeaturedCards = introFastPreviewActive && filledRows.filter(r => r.introFeatured).length === 0
  const canRender = dataReady && form.title.trim().length > 0 && !introNeedsFeaturedCards

  const handleRender = async () => {
    if (!canRender || isRendering) return
    setIsRendering(true)
    setRenderError(null)
    // Once we navigate away (render started, or redirected to /subscribe), skip the
    // `finally` reset below — CreateProject is about to unmount so there's nothing to re-enable.
    let redirecting = false
    try {
      // If a draft was already saved (Save Draft button), queue that same row via
      // /api/render/[projectId]/start instead of creating a second, duplicate Project.
      const startRes = await fetch(savedProjectId ? `/api/render/${savedProjectId}/start` : '/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectPayload),
      })
      const startBody = await startRes.json().catch(() => ({}))
      if (!startRes.ok || !startBody.status) {
        if (startBody.code === 'INSUFFICIENT_CREDITS') {
          redirecting = true
          router.push('/subscribe')
          return
        }
        throw new Error(startBody.message ?? `Render error ${startRes.status}`)
      }

      const projectId: string | undefined = startBody?.data?.projectId
      if (!projectId) throw new Error('No project ID returned')

      // No redirect — hand the new project off to the global job queue (mirrors the
      // reference app's addJob(jobId, ...) call). JobQueueProvider (layout.tsx) opens
      // a per-project SSE stream and the floater renders whatever it's tracking.
      addJob(projectId, form.title.trim(), template.slug)
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : 'Network error. Please check your connection and try again.')
    } finally {
      if (!redirecting) setIsRendering(false)
    }
  }

  const navItems: { id: Panel; label: string; fullLabel?: string; icon: React.ReactNode; hide?: boolean }[] = [
    {
      id: 'data', label: 'Data',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="13" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M1.5 6h13M6 1.5v13" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'style', label: 'Style',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.2"/><path d="M10.5 4.5l2.5-2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M8 12v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><circle cx="8" cy="14.5" r="1" fill="currentColor"/></svg>,
    },
    {
      id: 'layout', label: 'Layout',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M6 3.5v9M6 9h8.5" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'audio', label: 'Audio',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.5 11V5.5l7-1.5V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="4" cy="11.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/><circle cx="11" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'typography', label: 'Type', hide: !isStatsCards,
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 4.5h11M8 4.5v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><path d="M5 12.5h6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>,
    },
    {
      id: 'animation', label: 'Anim', hide: !isStatsCards,
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8c0-2.76 2.24-5 5-5s5 2.24 5 5-2.24 5-5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M8 5.5v2.5l1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M11.5 11.5l2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
    },
    {
      id: 'introOutro', label: 'In/Out', fullLabel: 'Intro/Outro',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="4.5" height="10" rx="1" stroke="currentColor" strokeWidth="1.2"/><rect x="10" y="3" width="4.5" height="10" rx="1" stroke="currentColor" strokeWidth="1.2"/><path d="M7.5 8h1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
    },
    {
      id: 'thumbnail', label: 'Thumb', fullLabel: 'Thumbnail', hide: !isStatsCards,
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><circle cx="5" cy="6" r="1.2" stroke="currentColor" strokeWidth="1.1"/><path d="M1.5 11l3.5-3 2.5 2.5 3-3.5 3.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
    },
  ]

  const ac = accentColor

  // Per-card style targeting
  const stIdx = form.styleTarget !== 'all' ? form.styleTarget as number : -1
  const stRow = stIdx >= 0 ? editableRows[stIdx] : null
  const effAccent = stRow?.accentColor ?? form.theme
  const effShape = stRow?.shape ?? form.cardShape
  const effShadow = stRow?.shadow ?? form.shapeShadow
  const effShadowSize = stRow?.shadowSize ?? form.shadowSize
  const effStatBg = stRow?.statBg ?? form.cardStatBg
  const effInfoBg = stRow?.infoBg ?? form.cardInfoBg
  const effCardSize = stRow?.cardSize ?? form.cardSize
  const effShapeAreaScale = stRow?.shapeAreaScale ?? form.shapeAreaScale
  const effCardPaddingTop = stRow?.cardPaddingTop ?? form.cardPaddingTop
  const effCardPaddingRight = stRow?.cardPaddingRight ?? form.cardPaddingRight
  const effCardPaddingBottom = stRow?.cardPaddingBottom ?? form.cardPaddingBottom
  const effCardPaddingLeft = stRow?.cardPaddingLeft ?? form.cardPaddingLeft
  const effShapeScale = stRow?.shapeScale ?? form.shapeScale
  const effTitleSectionBg = stRow?.titleSectionBg ?? form.titleSectionBg
  const effInfoPaddingScale = stRow?.infoPaddingScale ?? form.infoPaddingScale
  const effMinInfoHeight = stRow?.minInfoHeight ?? form.minInfoHeight
  const effDescSectionBg = stRow?.descSectionBg ?? form.descSectionBg
  const effDescPaddingScale = stRow?.descPaddingScale ?? form.descPaddingScale
  const effMinDescHeight = stRow?.minDescHeight ?? form.minDescHeight
  const effTitleTextBg = stRow?.titleTextBg ?? form.titleTextBg
  const effTitleTextBgPaddingV = stRow?.titleTextBgPaddingV ?? form.titleTextBgPaddingV
  const effTitleTextBgPaddingH = stRow?.titleTextBgPaddingH ?? form.titleTextBgPaddingH
  const effDescTextBg = stRow?.descTextBg ?? form.descTextBg
  const effDescTextBgPaddingV = stRow?.descTextBgPaddingV ?? form.descTextBgPaddingV
  const effDescTextBgPaddingH = stRow?.descTextBgPaddingH ?? form.descTextBgPaddingH
  const stHasOverrides = !!(stRow?.accentColor || stRow?.shape || stRow?.shadow || stRow?.shadowSize !== undefined || stRow?.statBg || stRow?.infoBg || stRow?.showStat !== undefined || stRow?.showSublabel !== undefined || stRow?.showTitle !== undefined || stRow?.showDescription !== undefined || stRow?.cardSize !== undefined || stRow?.shapeAreaScale !== undefined || stRow?.cardPaddingTop !== undefined || stRow?.cardPaddingRight !== undefined || stRow?.cardPaddingBottom !== undefined || stRow?.cardPaddingLeft !== undefined || stRow?.shapeScale !== undefined || stRow?.titleSectionBg !== undefined || stRow?.infoPaddingScale !== undefined || stRow?.minInfoHeight !== undefined || stRow?.descSectionBg !== undefined || stRow?.descPaddingScale !== undefined || stRow?.minDescHeight !== undefined || stRow?.titleTextBg !== undefined || stRow?.titleTextBgPaddingV !== undefined || stRow?.titleTextBgPaddingH !== undefined || stRow?.descTextBg !== undefined || stRow?.descTextBgPaddingV !== undefined || stRow?.descTextBgPaddingH !== undefined)
  const setCardStyle = (overrides: Partial<Pick<EditableRow, 'accentColor' | 'shape' | 'shadow' | 'shadowSize' | 'statBg' | 'infoBg' | 'showStat' | 'showSublabel' | 'showTitle' | 'showDescription' | 'cardSize' | 'shapeAreaScale' | 'cardPaddingTop' | 'cardPaddingRight' | 'cardPaddingBottom' | 'cardPaddingLeft' | 'shapeScale' | 'titleSectionBg' | 'infoPaddingScale' | 'minInfoHeight' | 'descSectionBg' | 'descPaddingScale' | 'minDescHeight' | 'titleTextBg' | 'titleTextBgPaddingV' | 'titleTextBgPaddingH' | 'descTextBg' | 'descTextBgPaddingV' | 'descTextBgPaddingH'>>) =>
    setEditableRows(rows => rows.map((r, i) => i === stIdx ? { ...r, ...overrides } : r))

  return (
    <>
      <style>{`
        .ps::-webkit-scrollbar { width: 3px; }
        .ps::-webkit-scrollbar-track { background: transparent; }
        .ps::-webkit-scrollbar-thumb { background: var(--dtv-border); border-radius: 2px; }
        .tbl-scroll-x { overflow-x: auto; scrollbar-width: thin; scrollbar-color: ${ac}55 #F2F2F2; }
        .tbl-scroll-x::-webkit-scrollbar { height: 7px; }
        .tbl-scroll-x::-webkit-scrollbar-track { background: #F2F2F2; }
        .tbl-scroll-x::-webkit-scrollbar-thumb { background: ${ac}55; border-radius: 4px; }
        .tbl-scroll-x::-webkit-scrollbar-thumb:hover { background: ${ac}90; }
        .canvas-zoom-viewport { scrollbar-width: thin; scrollbar-color: ${ac}55 transparent; }
        .canvas-zoom-viewport::-webkit-scrollbar { height: 8px; width: 8px; }
        .canvas-zoom-viewport::-webkit-scrollbar-track { background: transparent; }
        .canvas-zoom-viewport::-webkit-scrollbar-thumb { background: ${ac}55; border-radius: 4px; }
        .canvas-zoom-viewport::-webkit-scrollbar-thumb:hover { background: ${ac}90; }
        .drop-zone { transition: border-color 0.2s, background 0.2s; }
        .drop-zone.dragging { border-color: ${ac} !important; background: ${ac}0d !important; }
        .cell-input { background: #fff; border: 1px solid #EAEAEA; border-radius: 5px; color: #2A2A2A; font-family: var(--font-jakarta), sans-serif; font-size: 12px; padding: 7px 9px; outline: none; width: 100%; box-sizing: border-box; display: block; transition: background 0.12s, border-color 0.12s; }
        .cell-input:hover { border-color: #DDD; }
        .cell-input:focus { background: #fff; border-color: ${ac}80; }
        .cell-input::placeholder { color: #C7C7C7; }
        .tbl-row:hover { background: #FAFAFA; }
        .tbl-row:focus-within { background: #F9F9F9 !important; }
        .tbl-cell:hover .cell-expand-btn, .tbl-cell:focus-within .cell-expand-btn { opacity: 0.55; }
        .cell-expand-btn:hover { opacity: 1 !important; background: ${ac}12 !important; }
        .tbl-row-del { opacity: 0.28; transition: opacity 0.12s, color 0.12s, background 0.12s; }
        .tbl-row:hover .tbl-row-del { opacity: 0.6; }
        .tbl-row-del:hover { opacity: 1 !important; background: #ef444414 !important; color: #ef4444 !important; }
        .tbl-img-cell { transition: border-color 0.12s, background 0.12s, transform 0.12s; }
        .tbl-img-cell:hover { border-color: ${ac}70 !important; transform: translateY(-1px); }
        .tbl-img-cell:hover .tbl-img-empty { color: ${ac}; }
        .input-field { background: #fff; border: 1px solid #EBEBEB; color: #333; font-family: var(--font-jakarta), sans-serif; font-size: 13px; padding: 10px 14px; outline: none; box-sizing: border-box; transition: border-color 0.15s; border-radius: 6px; }
        .input-field:focus { border-color: ${ac}80; }
        .input-field::placeholder { color: #BBB; }
        .import-btn { transition: border-color 0.15s, color 0.15s, background 0.15s; }
        .import-btn:hover { border-color: ${ac}60 !important; color: ${ac} !important; background: ${ac}08 !important; }
        .add-row-btn { transition: color 0.15s, background 0.15s; }
        .add-row-btn:hover:not(:disabled) { color: ${ac} !important; background: ${ac}06 !important; }
        .add-row-btn:disabled { opacity: 0.25; cursor: not-allowed; }
        .swatch { transition: transform 0.15s; cursor: pointer; }
        .swatch:hover { transform: scale(1.06); }
        .swatch.on { box-shadow: 0 0 0 2px var(--dtv-bg), 0 0 0 3px ${ac}; }
        .seg-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; cursor: pointer; }
        .seg-btn.on { background: ${ac}18 !important; border-color: ${ac}60 !important; color: ${ac} !important; }
        .img-cell:hover .img-cell-rm { display: flex !important; }
        .pay-btn { clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); transition: filter 0.15s, transform 0.15s; }
        .pay-btn:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
        .pay-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .rnd-btn { clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px)); transition: background 0.15s; }
        .rnd-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .nav-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; }
        .nav-btn:hover { color: var(--dtv-text) !important; background: ${ac}0a !important; }
        .panel-content { animation: pi 0.18s ease both; }
        @keyframes pi { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .title-input { background: transparent; border: none; border-bottom: 1px solid #EBEBEB; color: #111; font-family: var(--font-jakarta), sans-serif; font-size: 13px; font-weight: 600; padding: 6px 0; outline: none; width: 160px; transition: border-color 0.15s; }
        .title-input:focus { border-color: ${ac}80; }
        .title-input::placeholder { color: #BBB; }
        .tl-track:hover { background: ${ac}08 !important; }
        .acc-hdr { transition: background 0.12s; }
        .acc-hdr:hover { background: ${ac}07 !important; }
        .acc-field-label { font-family: var(--font-jetbrains), monospace; font-size: 7.5px; color: var(--dtv-muted); letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px; }
        .acc-inp { background: #fff; border: 1px solid #E8E8E8; color: #333; font-family: var(--font-jakarta), sans-serif; font-size: 12px; padding: 7px 10px; outline: none; box-sizing: border-box; width: 100%; border-radius: 5px; transition: border-color 0.15s; }
        .acc-inp::placeholder { color: #CCC; }
      `}</style>

      <div className="flex h-screen flex-col overflow-hidden bg-white text-[#333]" style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}>

        {/* ── TOP BAR ── */}
        <nav className="z-10 flex h-[50px] shrink-0 items-center justify-between border-b border-[#EBEBEB] bg-white px-5">
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/templates" className="flex items-center gap-[7px] text-sm font-extrabold tracking-[-0.03em] text-[#111] no-underline">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20" className="shrink-0">
                <rect width="32" height="32" rx="7" fill="#FF2020"/>
                <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
              </svg>
              Data<span className="text-[#FF2020]">To</span>Video
            </Link>
            <span className="text-[#EBEBEB]">|</span>
            <span className="text-[11px] text-[#999]">{template.name}</span>
          </div>

          {!isMobile && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="title-input"
                placeholder="Untitled video…"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              />
              {/* Autosave status indicator — dead now that autosave is disabled above.
              <span className="text-[10px] text-[#AAA]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                {saveStatus === 'saving' && 'Saving…'}
                {saveStatus === 'saved' && 'Saved'}
                {saveStatus === 'error' && 'Save failed'}
              </span>
              */}
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={togglePreview}
              disabled={!showCanvas}
              className="flex items-center gap-[6px] rounded-md px-[14px] py-[7px] text-[11px] transition-all"
              style={{ background: 'none', border: `1px solid ${showCanvas ? (isPreviewPlaying ? `${ac}60` : '#EBEBEB') : '#E8E8E8'}`, color: showCanvas ? (isPreviewPlaying ? ac : '#555') : '#BBB', cursor: showCanvas ? 'pointer' : 'not-allowed' }}
              onMouseEnter={e => { if (showCanvas && !isPreviewPlaying) { e.currentTarget.style.borderColor = `${ac}40`; e.currentTarget.style.color = '#111' } }}
              onMouseLeave={e => { if (showCanvas && !isPreviewPlaying) { e.currentTarget.style.borderColor = '#EBEBEB'; e.currentTarget.style.color = '#555' } }}
            >
              {isPreviewPlaying
                ? <svg width="10" height="10" viewBox="0 0 14 14" fill="none"><rect x="2" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/><rect x="8.5" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/></svg>
                : <svg width="10" height="10" viewBox="0 0 14 14" fill="none"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>
              }
              {isPreviewPlaying ? 'Pause' : 'Preview'}
            </button>
            <button
              onClick={handleSaveDraft}
              disabled={!form.title.trim() || saveStatus === 'saving'}
              className="flex items-center gap-[6px] rounded-md px-[14px] py-[7px] text-[11px] transition-all"
              style={{ background: 'none', border: '1px solid #EBEBEB', color: form.title.trim() ? '#555' : '#BBB', cursor: form.title.trim() ? 'pointer' : 'not-allowed' }}
            >
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : saveStatus === 'error' ? 'Retry Save' : 'Save Draft'}
            </button>
            <button
              onClick={handleRender}
              disabled={!canRender || isRendering}
              title={introNeedsFeaturedCards ? 'Mark at least one row "Show in Intro" in the Data panel before rendering.' : undefined}
              className="rnd-btn flex items-center gap-[7px] rounded-md px-5 py-2 text-[13px] font-bold"
              style={{ background: canRender && !isRendering ? ac : '#F0F0F0', color: canRender && !isRendering ? '#fff' : '#BBB', border: `1px solid ${canRender && !isRendering ? ac : '#EBEBEB'}`, cursor: canRender && !isRendering ? 'pointer' : 'not-allowed' }}
            >
              <svg width="12" height="12" viewBox="0 0 13 13" fill="none"><path d="M6.5 2v6M3.5 5.5l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 10.5h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              {isRendering ? 'Rendering…' : 'Render Video'}
            </button>
            {session && (
              <UserMenu
                name={session.user.name ?? null}
                email={session.user.email}
                image={session.user.image ?? null}
                renderCredits={renderCredits}
              />
            )}
          </div>
        </nav>

        {/* ── BODY ── */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── ICON RAIL ── */}
          <div className="flex w-[52px] shrink-0 flex-col items-center gap-[2px] border-r border-[#EBEBEB] bg-[#F7F7F7] pt-[10px]">
            {navItems.filter(i => !i.hide).map(item => (
              <button
                key={item.id}
                onClick={() => togglePanel(item.id)}
                className="nav-btn flex w-[42px] cursor-pointer flex-col items-center gap-[5px] rounded-md py-[9px] pt-[9px] pb-[7px]"
                title={item.fullLabel ?? item.label}
                style={{
                  background: activePanel === item.id ? '#FFF2F2' : 'none',
                  border: `1px solid ${activePanel === item.id ? '#FFCACA' : 'transparent'}`,
                  color: activePanel === item.id ? ac : '#AAA',
                }}
              >
                {item.icon}
                <span className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap px-0.5 text-[7px] uppercase leading-none tracking-[0.08em]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{item.label}</span>
              </button>
            ))}
          </div>

          {/* ── MOBILE PANEL BACKDROP ── */}
          {isMobile && activePanel && (
            <div onClick={() => setActivePanel(null)} style={{ position: 'fixed', inset: 0, zIndex: 49, background: 'rgba(0,0,0,0.4)' }} />
          )}

          {/* ── SLIDE PANEL ── */}
          <div style={fullPageData && activePanel === 'data' ? {
            position: 'fixed', inset: 0, zIndex: 60, overflow: 'hidden', background: '#fff',
          } : isMobile ? {
            position: 'fixed', top: '50px', left: '52px', right: 0, bottom: 0,
            zIndex: 50, overflow: 'hidden',
            transform: activePanel ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.2s cubic-bezier(0.4,0,0.2,1)',
          } : {
            width: activePanel ? `${panelWidth}px` : '0px', flexShrink: 0, overflow: 'hidden',
            transition: panelResizing ? 'none' : 'width 0.18s cubic-bezier(0.4,0,0.2,1)', position: 'relative',
          }}>
            <div className="ps" style={{ width: fullPageData && activePanel === 'data' ? '100%' : (isMobile ? '100%' : `${panelWidth}px`), maxWidth: fullPageData && activePanel === 'data' ? '1800px' : undefined, margin: fullPageData && activePanel === 'data' ? '0 auto' : undefined, height: '100%', overflowY: 'auto', overflowX: 'hidden', background: '#fff', borderRight: fullPageData && activePanel === 'data' ? 'none' : '1px solid #EBEBEB', display: 'flex', flexDirection: 'column' }}>

              {/* Panel header */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#EBEBEB] bg-[#F7F7F7] px-[14px] py-[10px]">
                <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: ac }}>
                  {{ data: 'Data', style: 'Style', layout: 'Layout', audio: 'Audio', typography: 'Typography', animation: 'Animation', introOutro: 'Intro/Outro', thumbnail: 'Thumbnail' }[activePanel ?? 'data']}
                </span>
                <div className="flex items-center gap-2">
                  {activePanel === 'data' && (
                    <button
                      onClick={() => setFullPageData(v => !v)}
                      title={fullPageData ? 'Exit full page view' : 'View data full page'}
                      className="flex cursor-pointer items-center gap-1 border-none bg-none px-1 py-0.5 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)] transition-colors"
                      style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                      onMouseEnter={e => (e.currentTarget.style.color = ac)}
                      onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}
                    >
                      {fullPageData ? (
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M7 5V2h3M5 7v3H2M2 5V2h3M10 7v3H7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      ) : (
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2 5V2h3M10 5V2H7M2 7v3h3M10 7v3H7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      )}
                      {fullPageData ? 'Exit full page' : 'Full page'}
                    </button>
                  )}
                  <button onClick={() => { setActivePanel(null); setFullPageData(false) }} className="cursor-pointer border-none bg-none px-1 py-0.5 text-xs leading-none text-[var(--dtv-muted)] transition-colors" onMouseEnter={e => (e.currentTarget.style.color = 'var(--dtv-dim)')} onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}>✕</button>
                </div>
              </div>

              {/* DATA */}
              {activePanel === 'data' && (
                <div className="panel-content">
                  {isStatsCards ? (
                    <>
                      <div
                        className={`drop-zone${isDragging ? ' dragging' : ''} flex items-center gap-2 border-b border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-3 py-2`}
                        onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={onDrop}
                      >
                        <button className="import-btn flex items-center gap-[5px] border border-[var(--dtv-border)] bg-none px-[10px] py-1 text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-dim)]" onClick={() => fileInputRef.current?.click()} style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                          Import
                        </button>
                        <a href={`/templates/${template.slug}.xlsx`} download className="text-[9px] text-[var(--dtv-muted)] no-underline transition-colors" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>template.xlsx</a>
                        {form.errors?.file && <span className="text-[8px] text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>⚠ {form.errors.file}</span>}
                        <div className="ml-auto flex items-center gap-[6px]">
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: 'var(--dtv-muted)' }}>{filledRows.length}</span>
                          <div className="flex gap-[2px]">
                            <button onClick={() => setDataView('list')} title="List view" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] p-0 transition-all" style={{ background: dataView === 'list' ? ac : 'none', border: `1px solid ${dataView === 'list' ? ac : 'var(--dtv-border)'}`, color: dataView === 'list' ? '#fff' : 'var(--dtv-muted)' }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="0.5" y="1" width="9" height="1.5" rx="0.5" fill="currentColor"/><rect x="0.5" y="4.25" width="9" height="1.5" rx="0.5" fill="currentColor"/><rect x="0.5" y="7.5" width="9" height="1.5" rx="0.5" fill="currentColor"/></svg>
                            </button>
                            <button onClick={() => setDataView('table')} title="Table view" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] p-0 transition-all" style={{ background: dataView === 'table' ? ac : 'none', border: `1px solid ${dataView === 'table' ? ac : 'var(--dtv-border)'}`, color: dataView === 'table' ? '#fff' : 'var(--dtv-muted)' }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="0.5" y="0.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="5.5" y="0.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="0.5" y="5.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="5.5" y="5.5" width="4" height="4" rx="0.5" fill="currentColor"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                      {/* List view — accordion rows */}
                      {dataView === 'list' && <div>
                        {editableRows.map((row, i) => {
                          const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                          const isComplete = !!(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                          const isPartial = !isEmpty && !isComplete
                          const isOpen = selectedRow === i
                          return (
                            <div key={i} className="border-b border-[var(--dtv-border)] transition-[border-left-color]" style={{ borderLeft: isOpen ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}55` : '2px solid transparent' }}>
                              {/* Collapsed header — always visible */}
                              <div
                                className="acc-hdr flex select-none items-center gap-2 py-[9px] pr-[10px] pl-3 cursor-pointer"
                                onClick={() => setSelectedRow(isOpen ? null : i)}
                                onMouseEnter={() => setHoveredRow(i)}
                                onMouseLeave={() => setHoveredRow(null)}
                                style={{ background: isOpen ? `${ac}07` : 'transparent' }}
                              >
                                <span className="w-3.5 shrink-0 text-center text-[8px] font-semibold" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: isOpen ? ac : 'var(--dtv-muted)' }}>{i + 1}</span>
                                <div className="min-w-0 flex-1">
                                  {isEmpty ? (
                                    <span className="text-[11px] italic text-[var(--dtv-muted)]">Empty row</span>
                                  ) : (
                                    <div className="flex min-w-0 items-baseline gap-[5px]">
                                      <span className="shrink-0 text-[13px] font-bold tracking-[-0.02em]" style={{ color: isOpen ? ac : '#111' }}>{row.stat || '—'}</span>
                                      {row.sublabel && <span className="shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{row.sublabel}</span>}
                                      {row.title && <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-[#888]">{row.sublabel ? '· ' : ''}{row.title}</span>}
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, introFeatured: !r.introFeatured } : r)) }}
                                  title={row.introFeatured ? 'This card shows in the intro — click to remove it' : 'Click to show this card in the intro'}
                                  className="shrink-0 cursor-pointer rounded-[3px] px-[6px] py-[2px] text-[7px] font-bold uppercase tracking-[0.06em] transition-colors"
                                  style={row.introFeatured
                                    ? { background: ac, border: `1px solid ${ac}`, color: '#fff', fontFamily: 'var(--font-jetbrains), monospace' }
                                    : { background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-border)', fontFamily: 'var(--font-jetbrains), monospace' }}
                                >
                                  Intro
                                </button>
                                <div className="h-[5px] w-[5px] shrink-0 rounded-full transition-colors" style={{ background: isComplete ? '#22c55e' : isPartial ? '#f59e0b' : '#E0E0E0' }} />
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="shrink-0 transition-transform" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', color: isOpen ? ac : 'var(--dtv-muted)' }}>
                                  <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <button onClick={e => { e.stopPropagation(); removeRow(i); if (selectedRow === i) setSelectedRow(null) }} className="flex h-4 w-4 shrink-0 items-center justify-center border-none bg-none p-0 text-[9px] transition-colors" style={{ color: hoveredRow === i ? '#ef4444' : 'transparent' }}>✕</button>
                              </div>

                              {/* Expanded fields — inline */}
                              {isOpen && (
                                <div className="px-[14px] pt-3 pb-[14px]" style={{ background: `${ac}04`, borderTop: `1px solid ${ac}12` }}>
                                  <div className="mb-2 grid grid-cols-2 gap-2">
                                    <div>
                                      <div className="acc-field-label">STAT</div>
                                      <input className="acc-inp" value={row.stat} onChange={e => updateRow(i, 'stat', e.target.value)} placeholder="99.9%" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                    </div>
                                    <div>
                                      <div className="acc-field-label">SUBLABEL</div>
                                      <input className="acc-inp" value={row.sublabel} onChange={e => updateRow(i, 'sublabel', e.target.value)} placeholder="OF PEOPLE" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                    </div>
                                  </div>
                                  <div className="mb-2">
                                    <div className="acc-field-label">TITLE</div>
                                    <input className="acc-inp" value={row.title} onChange={e => updateRow(i, 'title', e.target.value)} placeholder="Ultra Rare" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                  </div>
                                  <div className="mb-[10px]">
                                    <div className="acc-field-label">DESCRIPTION</div>
                                    <textarea value={row.description} onChange={e => updateRow(i, 'description', e.target.value)} placeholder="Only a tiny fraction of the population…" rows={2} className="box-border w-full resize-y rounded-[5px] border border-[#E8E8E8] bg-white px-[10px] py-[7px] text-xs leading-[1.55] text-[#333] outline-none transition-colors" style={{ fontFamily: 'var(--font-jakarta), sans-serif' }} onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="acc-field-label" style={{ marginBottom: 0 }}>IMAGE</div>
                                    <div className="img-cell relative flex h-[30px] w-10 cursor-pointer items-center justify-center overflow-hidden rounded bg-[#F7F7F7]" onClick={() => setExpandCell({ kind: 'image', row: i })} title={row.imagePreview ? 'Edit image / resize' : 'Add image'} style={{ border: `1px solid ${row.imagePreview ? `${ac}50` : '#E8E8E8'}` }}>
                                      {row.imageUploading
                                        ? <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                                        : row.imagePreview
                                          ? <><img src={row.imagePreview} alt="" className="h-full w-full object-cover" />{/* eslint-disable-line @next/next/no-img-element */}<button className="img-cell-rm absolute right-0.5 top-0.5 flex h-[13px] w-[13px] hidden items-center justify-center rounded-[3px] border-none bg-black/75 p-0 text-[7px] leading-none text-white" onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r)) }}>✕</button></>
                                          : <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className="text-[#CCC]"><rect x="0.5" y="2" width="11" height="8" rx="1" stroke="currentColor" strokeWidth="1"/><circle cx="4" cy="5.5" r="1.2" stroke="currentColor" strokeWidth="1"/><path d="M0.5 9l2.5-2.5 2 2 1.5-1.5 3.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      }
                                    </div>
                                    <span className="text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{row.imagePreview ? 'Image attached' : 'Optional'}</span>
                                    <button onClick={() => setExpandCell({ kind: 'image', row: i })} className="cursor-pointer border-none bg-none p-0 text-[8px] tracking-[0.04em] underline" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>or use URL</button>
                                    <input ref={el => { cardImageInputRefs.current[i] = el }} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }} />
                                  </div>
                                  <div className="mt-3 flex items-center justify-between border-t border-[var(--dtv-border)] pt-3">
                                    <div>
                                      <div className="acc-field-label" style={{ marginBottom: 2 }}>Show in Intro</div>
                                      <span className="text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Feature this card in the intro preview</span>
                                    </div>
                                    <button onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, introFeatured: !r.introFeatured } : r))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: row.introFeatured ? ac : 'var(--dtv-border)' }}>
                                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: row.introFeatured ? '17px' : '1.5px', background: row.introFeatured ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>}
                      {/* Table view */}
                      {dataView === 'table' && (() => {
                        // Full page view has room to spare — widen the fixed columns and let
                        // DESC (the one that actually gets truncated) flex to fill whatever's
                        // left, instead of the narrow side-panel-tuned widths that force
                        // horizontal scrolling + clipped text everywhere.
                        const tblCols: { key: 'stat' | 'sublabel' | 'title' | 'description'; label: string; placeholder: string; w: string }[] = fullPageData ? [
                          { key: 'stat', label: 'STAT', placeholder: '99.9%', w: '130px' },
                          { key: 'sublabel', label: 'SUBLABEL', placeholder: 'OF PEOPLE', w: '180px' },
                          { key: 'title', label: 'TITLE', placeholder: 'Ultra Rare', w: '240px' },
                          { key: 'description', label: 'DESC', placeholder: 'Description…', w: '1fr' },
                        ] : [
                          { key: 'stat', label: 'STAT', placeholder: '99.9%', w: '60px' },
                          { key: 'sublabel', label: 'SUBLABEL', placeholder: 'OF PEOPLE', w: '84px' },
                          { key: 'title', label: 'TITLE', placeholder: 'Ultra Rare', w: '96px' },
                          { key: 'description', label: 'DESC', placeholder: 'Description…', w: '220px' },
                        ]
                        const gridCols = `22px ${tblCols.map(c => c.w).join(' ')} 44px 26px`
                        return (
                          <div className={fullPageData ? '' : 'tbl-scroll-x'}>
                            {/* Header */}
                            <div className={fullPageData ? 'border-b border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)]' : 'min-w-max border-b border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)]'} style={{ display: 'grid', gridTemplateColumns: gridCols }}>
                              <div />
                              {tblCols.map(col => (
                                <div key={col.key} className="overflow-hidden text-ellipsis whitespace-nowrap px-[9px] py-2 text-[8.5px] font-semibold uppercase tracking-[0.07em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{col.label}</div>
                              ))}
                              <div className="px-[6px] py-2 text-center text-[8.5px] font-semibold uppercase tracking-[0.07em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>IMG</div>
                              <div />
                            </div>
                            {/* Rows */}
                            {editableRows.map((row, i) => {
                              const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                              const isComplete = !!(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                              const isPartial = !isEmpty && !isComplete
                              return (
                                <div key={i} className={`tbl-row${fullPageData ? '' : ' min-w-max'} transition-[border-left-color,background]`} style={{ display: 'grid', gridTemplateColumns: gridCols, borderBottom: i === editableRows.length - 1 ? 'none' : '1px solid #F0F0F0', borderLeft: isComplete ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}50` : '2px solid transparent' }}>
                                  <button
                                    onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, introFeatured: !r.introFeatured } : r))}
                                    title={row.introFeatured ? `Row ${i + 1} shows in the intro — click to remove` : `Click to show row ${i + 1} in the intro`}
                                    className="flex h-full w-full cursor-pointer select-none items-center justify-center border-none p-0 text-[8px]"
                                    style={row.introFeatured
                                      ? { background: ac, color: '#fff', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: 700 }
                                      : { background: 'none', color: isComplete ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', opacity: isComplete ? 0.85 : 0.45 }}
                                  >
                                    {i + 1}
                                  </button>
                                  {tblCols.map(col => (
                                    <div key={col.key} className="tbl-cell relative border-r border-[#F2F2F2]">
                                      <input className="cell-input" value={row[col.key]} onChange={e => updateRow(i, col.key, e.target.value)} placeholder={col.placeholder} style={{ paddingRight: '20px', borderRadius: 0, border: 'none', background: 'none' }} />
                                      <button
                                        className="cell-expand-btn absolute right-[3px] top-1/2 flex h-[17px] w-[17px] -translate-y-1/2 items-center justify-center rounded border-none bg-none p-0 opacity-0 transition-[opacity,background]"
                                        title={`Expand ${col.label}`}
                                        onClick={() => setExpandCell({ kind: 'tpl', row: i, field: col.key, label: col.label })}
                                        style={{ color: ac }}
                                      >
                                        <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M1 4V1h3M9 6v3H6M9 1L5.5 4.5M1 9l3.5-3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      </button>
                                    </div>
                                  ))}
                                  <div className="flex items-center justify-center border-r border-[#F2F2F2] p-[6px]">
                                    <div className="img-cell tbl-img-cell relative flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md" onClick={() => setExpandCell({ kind: 'image', row: i })} title={row.imagePreview ? 'Change image' : 'Add image or URL'} style={{ background: row.imagePreview ? '#F7F7F7' : '#FBFBFB', border: row.imagePreview ? `1px solid ${ac}40` : '1.5px dashed #DDD' }}>
                                      {row.imageUploading
                                        ? <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                                        : row.imagePreview
                                          ? <><img src={row.imagePreview} alt="" className="h-full w-full object-cover" />{/* eslint-disable-line @next/next/no-img-element */}<button className="img-cell-rm absolute right-0.5 top-0.5 flex hidden h-3 w-3 items-center justify-center rounded-[3px] border-none bg-black/75 p-0 text-[7px] leading-none text-white" onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r)) }}>✕</button></>
                                          : <svg className="tbl-img-empty transition-colors" width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ color: '#C4C4C4' }}><rect x="1.5" y="3.5" width="13" height="9.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><circle cx="5.2" cy="7" r="1.3" stroke="currentColor" strokeWidth="1.1"/><path d="M1.5 11.5l3-3 2.5 2.5 2-2 4 3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      }
                                    </div>
                                    <input ref={el => { cardImageInputRefs.current[i] = el }} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }} />
                                  </div>
                                  <div className="flex items-center justify-center">
                                    <button className="tbl-row-del flex h-5 w-5 items-center justify-center rounded p-0 text-[10px] text-[var(--dtv-muted)]" onClick={() => { removeRow(i); if (selectedRow === i) setSelectedRow(null) }} title="Delete row">✕</button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )
                      })()}
                      <button className="add-row-btn flex w-full items-center gap-[5px] border-t border-[var(--dtv-border)] px-3 py-2 text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" onClick={addRow} style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                        <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                        Add row
                      </button>

                      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />
                    </>
                  ) : (
                    <div>
                      {/* Import bar */}
                      <div
                        className={`drop-zone${isDragging ? ' dragging' : ''} flex items-center gap-2 border-b border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-3 py-2`}
                        onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={onDrop}
                      >
                        <button className="import-btn flex items-center gap-[5px] border border-[var(--dtv-border)] bg-none px-[10px] py-1 text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-dim)]" onClick={() => fileInputRef.current?.click()} style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                          Import
                        </button>
                        <a href={`/templates/${template.slug}.xlsx`} download className="text-[9px] text-[var(--dtv-muted)] no-underline transition-colors" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>template.xlsx</a>
                        {form.errors?.file && <span className="text-[8px] text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>⚠ {form.errors.file}</span>}
                        {editableGenericRows && (
                          <span className="ml-auto text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{editableGenericRows.length}</span>
                        )}
                      </div>
                      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />

                      {/* Editable generic table after import */}
                      {editableGenericRows && editableGenericRows.length > 0 ? (() => {
                        const cols = Object.keys(editableGenericRows[0])
                        return (
                          <div>
                            {editableGenericRows.map((row, i) => {
                              const isComplete = cols.every(c => (row[c] ?? '').trim())
                              const isPartial = !isComplete && cols.some(c => (row[c] ?? '').trim())
                              return (
                                <div key={i} className="tbl-row py-2.5 pb-[10px] transition-[border-left-color,background]" style={{ borderBottom: i === editableGenericRows.length - 1 ? 'none' : '1px solid #F0F0F0', borderLeft: isComplete ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}50` : '2px solid transparent' }}>
                                  <div className="mb-1.5 flex items-center gap-[7px]">
                                    <span className="w-[13px] shrink-0 select-none text-center text-[8px]" style={{ color: isComplete ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', opacity: isComplete ? 0.85 : 0.45 }}>{i + 1}</span>
                                    <span className="flex-1 text-[8px] tracking-[0.04em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Row {i + 1}</span>
                                    <button className="tbl-row-del flex h-5 w-5 shrink-0 items-center justify-center rounded p-0 text-[10px] text-[var(--dtv-muted)]" onClick={() => setEditableGenericRows(rows => rows ? rows.filter((_, ri) => ri !== i) : rows)} title="Delete row">✕</button>
                                  </div>
                                  <div className="flex flex-col gap-[5px]">
                                    {cols.map(col => (
                                      <div key={col} className="tbl-cell relative">
                                        <input
                                          className="cell-input"
                                          value={row[col] ?? ''}
                                          onChange={e => updateGenericRow(i, col, e.target.value)}
                                          placeholder={col}
                                          style={{ paddingRight: '20px' }}
                                        />
                                        <button
                                          className="cell-expand-btn absolute right-[3px] top-1/2 flex h-[17px] w-[17px] -translate-y-1/2 items-center justify-center rounded border-none bg-none p-0 opacity-0 transition-[opacity,background]"
                                          title={`Expand ${col}`}
                                          onClick={() => setExpandCell({ kind: 'generic', row: i, col })}
                                          style={{ color: ac }}
                                        >
                                          <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M1 4V1h3M9 6v3H6M9 1L5.5 4.5M1 9l3.5-3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )
                      })() : (
                        <div className="flex flex-col items-center gap-2 px-5 py-7 opacity-50">
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><path d="M14 20V10M10 14l4-4 4 4" stroke="var(--dtv-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 22h20" stroke="var(--dtv-muted)" strokeWidth="1.2" strokeLinecap="round"/></svg>
                          <span className="text-[9px] tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Import .xlsx to edit data</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* STYLE */}
              {activePanel === 'style' && (
                <div className="panel-content flex flex-col gap-[22px] p-4">

                  {/* Shared card target selector */}
                  {isStatsCards && filledRows.length > 0 && (
                    <div className="rounded-md px-3 py-2.5" style={{ background: form.styleTarget !== 'all' ? ac + '08' : 'var(--dtv-bg-darker)', border: `1px solid ${form.styleTarget !== 'all' ? ac + '40' : 'var(--dtv-border)'}` }}>
                      <div className="mb-1.5 text-[8px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Editing</div>
                      <select
                        value={form.styleTarget === 'all' ? 'all' : String(form.styleTarget)}
                        onChange={e => {
                          const val = e.target.value
                          if (val === 'all') {
                            setForm(f => ({ ...f, styleTarget: 'all' }))
                          } else {
                            setForm(f => ({ ...f, styleTarget: Number(val) }))
                          }
                        }}
                        className="w-full cursor-pointer appearance-none rounded-[5px] bg-white py-1.5 pl-[10px] pr-7 text-[10px] outline-none"
                        style={{ border: `1px solid ${form.styleTarget !== 'all' ? ac + '60' : 'var(--dtv-border)'}`, color: form.styleTarget !== 'all' ? ac : '#444', fontFamily: 'var(--font-jetbrains), monospace', backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                      >
                        <option value="all">All cards</option>
                        {filledRows.map((row, i) => {
                          const label = row.title?.trim() || row.stat?.trim() || `Card ${i + 1}`
                          const hasOverride = !!(editableRows[i]?.accentColor || editableRows[i]?.shape || editableRows[i]?.shadow || editableRows[i]?.shadowSize !== undefined || editableRows[i]?.statBg || editableRows[i]?.infoBg || editableRows[i]?.cardSize !== undefined || editableRows[i]?.shapeAreaScale !== undefined || editableRows[i]?.cardPaddingTop !== undefined || editableRows[i]?.cardPaddingRight !== undefined || editableRows[i]?.cardPaddingBottom !== undefined || editableRows[i]?.cardPaddingLeft !== undefined)
                          return (
                            <option key={i} value={String(i)}>{`Card ${i + 1} — ${label}${hasOverride ? ' ✦' : ''}`}</option>
                          )
                        })}
                      </select>
                      {form.styleTarget !== 'all' && (
                        <div className="mt-2 flex gap-1.5">
                          <button
                            onClick={() => {
                              setForm(f => ({ ...f, theme: effAccent, cardShape: effShape, shapeShadow: effShadow, shadowSize: effShadowSize, cardStatBg: effStatBg, cardInfoBg: effInfoBg, cardSize: effCardSize, shapeAreaScale: effShapeAreaScale, cardPaddingTop: effCardPaddingTop, cardPaddingRight: effCardPaddingRight, cardPaddingBottom: effCardPaddingBottom, cardPaddingLeft: effCardPaddingLeft, shapeScale: effShapeScale, titleSectionBg: effTitleSectionBg, infoPaddingScale: effInfoPaddingScale, minInfoHeight: effMinInfoHeight, descSectionBg: effDescSectionBg, descPaddingScale: effDescPaddingScale, minDescHeight: effMinDescHeight, titleTextBg: effTitleTextBg, titleTextBgPaddingV: effTitleTextBgPaddingV, titleTextBgPaddingH: effTitleTextBgPaddingH, descTextBg: effDescTextBg, descTextBgPaddingV: effDescTextBgPaddingV, descTextBgPaddingH: effDescTextBgPaddingH, styleTarget: 'all' }))
                              setEditableRows(rows => rows.map(r => ({ ...r, accentColor: undefined, shape: undefined, shadow: undefined, shadowSize: undefined, statBg: undefined, infoBg: undefined, showStat: undefined, showSublabel: undefined, showTitle: undefined, showDescription: undefined, cardSize: undefined, shapeAreaScale: undefined, cardPaddingTop: undefined, cardPaddingRight: undefined, cardPaddingBottom: undefined, cardPaddingLeft: undefined, shapeScale: undefined, titleSectionBg: undefined, infoPaddingScale: undefined, minInfoHeight: undefined, descSectionBg: undefined, descPaddingScale: undefined, minDescHeight: undefined, titleTextBg: undefined, titleTextBgPaddingV: undefined, titleTextBgPaddingH: undefined, descTextBg: undefined, descTextBgPaddingV: undefined, descTextBgPaddingH: undefined })))
                            }}
                            className="flex-1 cursor-pointer rounded p-0 px-2 py-1 text-[8px] uppercase tracking-[0.06em] transition-all"
                            style={{ background: ac + '10', border: `1px solid ${ac}40`, color: ac, fontFamily: 'var(--font-jetbrains), monospace' }}
                            onMouseEnter={e => { e.currentTarget.style.background = ac + '20'; e.currentTarget.style.borderColor = ac + '80' }}
                            onMouseLeave={e => { e.currentTarget.style.background = ac + '10'; e.currentTarget.style.borderColor = ac + '40' }}
                          >Apply to all cards</button>
                          {stHasOverrides && (
                            <button
                              onClick={() => setCardStyle({ accentColor: undefined, shape: undefined, shadow: undefined, shadowSize: undefined, statBg: undefined, infoBg: undefined, showStat: undefined, showSublabel: undefined, showTitle: undefined, showDescription: undefined, cardSize: undefined, shapeAreaScale: undefined, cardPaddingTop: undefined, cardPaddingRight: undefined, cardPaddingBottom: undefined, cardPaddingLeft: undefined, shapeScale: undefined, titleSectionBg: undefined, infoPaddingScale: undefined, minInfoHeight: undefined, descSectionBg: undefined, descPaddingScale: undefined, minDescHeight: undefined, titleTextBg: undefined, titleTextBgPaddingV: undefined, titleTextBgPaddingH: undefined, descTextBg: undefined, descTextBgPaddingV: undefined, descTextBgPaddingH: undefined })}
                              className="cursor-pointer rounded border border-[var(--dtv-border)] bg-none px-2 py-1 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)] transition-all"
                              style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor = '#ccc'; e.currentTarget.style.color = '#666' }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                            >Reset card</button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="mb-3 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{isStatsCards ? 'Accent Color' : 'Theme'}</div>
                    {isStatsCards ? (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap gap-2">
                          {CARD_COLORS.map(c => {
                            const isOn = effAccent === c.hex
                            return (
                              <button key={c.hex} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, theme: c.hex })) : setCardStyle({ accentColor: c.hex })} className={`swatch${isOn ? ' on' : ''} flex flex-col items-center gap-[5px] border-none bg-none p-0`}>
                                <div className="h-[22px] w-9" style={{ background: c.hex, border: `2px solid ${isOn ? 'var(--dtv-text-bright)' : 'transparent'}`, outline: `1px solid ${isOn ? 'var(--dtv-text-bright)' : 'var(--dtv-border)'}` }} />
                                <span className="text-[7px] uppercase tracking-[0.06em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: isOn ? 'var(--dtv-text-bright)' : 'var(--dtv-muted)' }}>{c.label}</span>
                              </button>
                            )
                          })}
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, theme: e.target.value })) : setCardStyle({ accentColor: e.target.value })} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                          <input type="text" value={/^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020'} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { if (form.styleTarget === 'all') { setForm(f => ({ ...f, theme: e.target.value })) } else { setCardStyle({ accentColor: e.target.value }) } } }} placeholder="#8b2020" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020' }} />
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2.5">
                        {THEMES.map(t => (
                          <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))} className={`swatch${form.theme === t.id ? ' on' : ''} flex flex-col items-center gap-[5px] border-none bg-none p-0`}>
                            <div className="flex h-8 w-[52px] items-center justify-center" style={{ background: t.bg, border: `1px solid ${form.theme === t.id ? ac : 'var(--dtv-border)'}` }}>
                              <div className="h-0.5 w-4" style={{ background: t.accent }} />
                            </div>
                            <span className="text-[7px] uppercase tracking-[0.07em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.theme === t.id ? 'var(--dtv-text-bright)' : 'var(--dtv-muted)' }}>{t.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isStatsCards && <div className="h-px w-full bg-[var(--dtv-border)]" />}

                  {isStatsCards && (
                    <div>
                      <div className="mb-3 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape</div>
                      <div className="flex flex-wrap gap-[5px]">
                        {([{ id: 'hex', label: 'Hex' }, { id: 'circle', label: 'Circle' }, { id: 'diamond', label: 'Diamond' }, { id: 'square', label: 'Square' }, { id: 'pentagon', label: 'Pentagon' }, { id: 'star', label: 'Star' }] as { id: CardShape; label: string }[]).map(s => (
                          <button key={s.id} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardShape: s.id })) : setCardStyle({ shape: s.id })} className="cursor-pointer px-[10px] py-[5px] text-[9px] uppercase tracking-[0.06em] transition-all" style={{ background: effShape === s.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${effShape === s.id ? ac : 'var(--dtv-border)'}`, color: effShape === s.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: effShape === s.id ? 700 : 400 }}>{s.label}</button>
                        ))}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>3D Shape</span>
                        <button onClick={() => setForm(f => ({ ...f, shape3d: !f.shape3d }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.shape3d ? ac : 'var(--dtv-border)' }}>
                          <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.shape3d ? '17px' : '1.5px', background: form.shape3d ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Shape Shadow */}
                  {isStatsCards && (
                    <div>
                      <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape Shadow</div>
                      <div className="grid grid-cols-4 gap-[5px]">
                        {([
                          { id: 'none' as ShapeShadow, label: 'None' },
                          { id: 'md' as ShapeShadow, label: 'Drop' },
                          { id: 'lg' as ShapeShadow, label: 'Hard' },
                          { id: 'glow' as ShapeShadow, label: 'Glow' },
                        ]).map(o => {
                          const isActive = effShadow === o.id
                          const circleColor = isActive ? ac : '#606060'
                          const filterId = `sh-tile-${o.id}`
                          return (
                            <button key={o.id} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, shapeShadow: o.id })) : setCardStyle({ shadow: o.id })} className="flex cursor-pointer flex-col items-center gap-[5px] rounded-md px-1 pt-2 pb-[7px] transition-all" style={{ background: isActive ? ac + '14' : 'var(--dtv-bg-darker)', border: `1.5px solid ${isActive ? ac : 'var(--dtv-border)'}` }}>
                              <svg width="34" height="34" viewBox="0 0 34 34" className="overflow-visible">
                                <defs>
                                  {o.id === 'md' && <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="3.5" stdDeviation="5" floodColor="#000" floodOpacity="0.75" /></filter>}
                                  {o.id === 'lg' && <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="3" dy="3" stdDeviation="0" floodColor="#000" floodOpacity="0.9" /></filter>}
                                  {o.id === 'glow' && <filter id={filterId} x="-80%" y="-80%" width="260%" height="260%"><feDropShadow dx="0" dy="0" stdDeviation="6" floodColor={ac} floodOpacity="0.85" /></filter>}
                                </defs>
                                <circle cx="17" cy="17" r="9" fill={circleColor} filter={o.id !== 'none' ? `url(#${filterId})` : undefined} />
                              </svg>
                              <span className="text-[8px] leading-none tracking-[0.04em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: isActive ? ac : 'var(--dtv-muted)' }}>{o.label}</span>
                            </button>
                          )
                        })}
                      </div>
                      {effShadow !== 'none' && (
                        <div className="mt-2.5">
                          <div className="mb-1.5 flex justify-between">
                            <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shadow Size</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{effShadowSize.toFixed(1)}×</span>
                          </div>
                          <input type="range" min={0} max={3} step={0.1} value={effShadowSize} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, shadowSize: parseFloat(e.target.value) })) : setCardStyle({ shadowSize: parseFloat(e.target.value) })} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      )}
                    </div>
                  )}

                  {isStatsCards && <div className="h-px w-full bg-[var(--dtv-border)]" />}

                  {isStatsCards && (
                    <div className="flex flex-col gap-3.5">
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Card Scale</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(effCardSize * 100)}%</span>
                        </div>
                        <input type="range" min={0.5} max={1.5} step={0.05} value={effCardSize} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardSize: parseFloat(e.target.value) })) : setCardStyle({ cardSize: parseFloat(e.target.value) })} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape Area</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(effShapeAreaScale * 100)}%</span>
                        </div>
                        <input type="range" min={0.3} max={2.0} step={0.05} value={effShapeAreaScale} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, shapeAreaScale: parseFloat(e.target.value) })) : setCardStyle({ shapeAreaScale: parseFloat(e.target.value) })} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape Radius</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(effShapeScale * 100)}%</span>
                        </div>
                        <input type="range" min={0.3} max={1.2} step={0.05} value={effShapeScale} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, shapeScale: parseFloat(e.target.value) })) : setCardStyle({ shapeScale: parseFloat(e.target.value) })} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Image Size (all)</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(globalImageScale * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0.2"
                          max="2.0"
                          step="0.05"
                          value={globalImageScale}
                          onChange={e => {
                            const v = parseFloat(e.target.value)
                            setGlobalImageScale(v)
                            setEditableRows(rows => rows.map(r => ({ ...r, imageScale: v })))
                          }}
                          className="w-full cursor-pointer"
                          style={{ accentColor: ac }}
                        />
                      </div>
                      <div>
                        <div className="mb-2.5 text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Card Padding</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['Top', 'Right', 'Bottom', 'Left'] as const).map(side => {
                            const formKey = `cardPadding${side}` as 'cardPaddingTop' | 'cardPaddingRight' | 'cardPaddingBottom' | 'cardPaddingLeft'
                            const effVal = side === 'Top' ? effCardPaddingTop : side === 'Right' ? effCardPaddingRight : side === 'Bottom' ? effCardPaddingBottom : effCardPaddingLeft
                            return (
                              <div key={side} className="flex flex-col gap-[3px]">
                                <span className="text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{side}</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={120}
                                  step={2}
                                  value={effVal}
                                  onChange={e => {
                                    const val = Math.max(0, Math.min(120, parseInt(e.target.value) || 0))
                                    if (form.styleTarget === 'all') { setForm(f => ({ ...f, [formKey]: val })) } else { setCardStyle({ [formKey]: val }) }
                                  }}
                                  className="acc-inp"
                                  style={{ width: '100%', textAlign: 'center' }}
                                />
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="h-px w-full bg-[var(--dtv-border)]" />

                  {/* Background */}
                  <div>
                    <div className="mb-3.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Background</div>
                    <div className="flex flex-col">
                      {/* Colors group */}
                      <div className="flex flex-col gap-2.5 pb-3.5">
                        {/* Canvas color */}
                        <div className="flex items-center gap-2">
                          <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Canvas</span>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.backgroundColor) ? form.backgroundColor : '#050505'} onChange={e => setForm(f => ({ ...f, backgroundColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                          <input type="text" value={form.backgroundColor} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, backgroundColor: e.target.value })) }} placeholder="#050505" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(form.backgroundColor) ? form.backgroundColor : '#050505' }} />
                        </div>
                        {/* Stat section color */}
                        <div className="flex items-center gap-2">
                          <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Stat bg</span>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(effStatBg) ? effStatBg : '#141414'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardStatBg: e.target.value })) : setCardStyle({ statBg: e.target.value })} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                          <input type="text" value={effStatBg} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { if (form.styleTarget === 'all') { setForm(f => ({ ...f, cardStatBg: e.target.value })) } else { setCardStyle({ statBg: e.target.value }) } } }} placeholder="#141414" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(effStatBg) ? effStatBg : '#141414' }} />
                        </div>
                        {/* Image area bg — only shown when there's a separate image section */}
                        {form.titlePosition === 'info' && (
                          <div className="flex items-center gap-2">
                            <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Img bg</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(effInfoBg) ? effInfoBg : '#111111'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardInfoBg: e.target.value })) : setCardStyle({ infoBg: e.target.value })} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                            <input type="text" value={effInfoBg} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { if (form.styleTarget === 'all') { setForm(f => ({ ...f, cardInfoBg: e.target.value })) } else { setCardStyle({ infoBg: e.target.value }) } } }} placeholder="#111111" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                            <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(effInfoBg) ? effInfoBg : '#111111' }} />
                          </div>
                        )}
                      </div>

                      <div className="mb-3.5 h-px w-full bg-[var(--dtv-border)]" />

                      {/* Image layout mode — commented out
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingBottom: '14px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Image layout</span>
                        <div style={{ display: 'flex', gap: 0 }}>
                          {([{ id: 'inline', label: 'Inline' }, { id: 'fill', label: 'Fill' }] as const).map(m => (
                            <button key={m.id} onClick={() => setForm(f => ({ ...f, imageMode: m.id }))} className={`seg-btn${form.imageMode === m.id ? ' on' : ''}`} style={{ background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', padding: '5px 12px', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.04em', marginRight: '-1px' }}>
                              {m.label}
                            </button>
                          ))}
                        </div>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)' }}>
                          {form.imageMode === 'fill' ? 'Image fills bottom; title shown as compact band' : 'Image shown inline below text'}
                        </span>
                      </div>

                      <div style={{ height: '1px', background: 'var(--dtv-border)', width: '100%', marginBottom: '14px' }} />
                      */}

                      {/* Visibility toggles */}
                      <div className="flex flex-col gap-2 pb-3.5">
                        <span className="text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Show / hide</span>
                        <div className="flex flex-wrap gap-2">
                          {([
                            { key: 'showStat' as const, label: 'Stat' },
                            { key: 'showSublabel' as const, label: 'Sublabel' },
                            { key: 'showTitle' as const, label: 'Title' },
                            { key: 'showDescription' as const, label: 'Description' },
                          ]).map(({ key, label }) => {
                            const checked = form.styleTarget === 'all'
                              ? form[key]
                              : (stRow?.[key] ?? form[key])
                            return (
                              <label key={key} className="flex cursor-pointer items-center gap-[5px] text-[9px] tracking-[0.04em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: checked ? 'var(--dtv-fg)' : 'var(--dtv-muted)' }}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={e => form.styleTarget === 'all'
                                    ? setForm(f => ({ ...f, [key]: e.target.checked }))
                                    : setCardStyle({ [key]: e.target.checked })}
                                  className="cursor-pointer"
                                  style={{ accentColor: ac }}
                                />
                                {label}
                              </label>
                            )
                          })}
                        </div>
                      </div>

                      {/* Title section */}
                      {form.titlePosition === 'info' && form.showTitle && (
                        <>
                          <div className="mb-3.5 h-px w-full bg-[var(--dtv-border)]" />
                          <div className="pb-3.5">
                            <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title section</div>
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Color</span>
                                <input type="color" value={/^#[0-9a-f]{6}$/i.test(effTitleSectionBg) ? effTitleSectionBg : '#ffffff'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, titleSectionBg: e.target.value })) : setCardStyle({ titleSectionBg: e.target.value })} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                                <input type="text" value={effTitleSectionBg} onChange={e => { const v = e.target.value; if (v === '' || /^#[0-9a-f]{6}$/i.test(v)) { if (form.styleTarget === 'all') { setForm(f => ({ ...f, titleSectionBg: v })) } else { setCardStyle({ titleSectionBg: v }) } } }} placeholder="default (#fff)" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                                <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(effTitleSectionBg) ? effTitleSectionBg : '#ffffff' }} />
                              </div>
                              {/* <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', width: '36px', flexShrink: 0 }}>Pad</span>
                                <input type="range" min="0" max="3" step="0.05" value={form.infoPaddingScale} onChange={e => setForm(f => ({ ...f, infoPaddingScale: parseFloat(e.target.value) }))} style={{ flex: 1, accentColor: ac }} />
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{form.infoPaddingScale.toFixed(2)}×</span>
                              </div> */}
                              <div className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Size</span>
                                <input type="range" min="0" max="800" step="10" value={effMinInfoHeight} onChange={e => { const v = parseInt(e.target.value); if (form.styleTarget === 'all') { setForm(f => ({ ...f, minInfoHeight: v })) } else { setCardStyle({ minInfoHeight: v }) } }} className="flex-1" style={{ accentColor: ac }} />
                                <span className="w-[30px] text-right text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{effMinInfoHeight === 0 ? 'auto' : `${effMinInfoHeight}px`}</span>
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Description section */}
                      {form.titlePosition === 'info' && form.showDescription && (
                        <>
                          <div className="mb-3.5 h-px w-full bg-[var(--dtv-border)]" />
                          <div className="pb-3.5">
                            <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Description section</div>
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Color</span>
                                <input type="color" value={/^#[0-9a-f]{6}$/i.test(effDescSectionBg) ? effDescSectionBg : '#cc8888'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, descSectionBg: e.target.value })) : setCardStyle({ descSectionBg: e.target.value })} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                                <input type="text" value={effDescSectionBg} onChange={e => { const v = e.target.value; if (v === '' || /^#[0-9a-f]{6}$/i.test(v)) { if (form.styleTarget === 'all') { setForm(f => ({ ...f, descSectionBg: v })) } else { setCardStyle({ descSectionBg: v }) } } }} placeholder="default (accent)" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                                <div className="h-[22px] w-[22px] shrink-0 border border-[var(--dtv-border)]" style={{ background: /^#[0-9a-f]{6}$/i.test(effDescSectionBg) ? effDescSectionBg : '#cc8888' }} />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Size</span>
                                <input type="range" min="0" max="3" step="0.05" value={effDescPaddingScale} onChange={e => { const v = parseFloat(e.target.value); if (form.styleTarget === 'all') { setForm(f => ({ ...f, descPaddingScale: v })) } else { setCardStyle({ descPaddingScale: v }) } }} className="flex-1" style={{ accentColor: ac }} />
                                <span className="w-[30px] text-right text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{effDescPaddingScale.toFixed(2)}×</span>
                              </div>
                              {/* <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', width: '36px', flexShrink: 0 }}>Height</span>
                                <input type="range" min="0" max="800" step="10" value={form.minDescHeight} onChange={e => setForm(f => ({ ...f, minDescHeight: parseInt(e.target.value) }))} style={{ flex: 1, accentColor: ac }} />
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{form.minDescHeight === 0 ? 'auto' : `${form.minDescHeight}px`}</span>
                              </div> */}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Title position — commented out for now
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Title position</span>
                        <div style={{ display: 'flex', gap: 0 }}>
                          {([{ id: 'info', label: 'Info box' }, { id: 'stat', label: 'Stat box' }] as const).map(m => (
                            <button key={m.id} onClick={() => setForm(f => ({ ...f, titlePosition: m.id }))} className={`seg-btn${form.titlePosition === m.id ? ' on' : ''}`} style={{ background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', padding: '5px 12px', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.04em', marginRight: '-1px' }}>
                              {m.label}
                            </button>
                          ))}
                        </div>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)' }}>
                          {form.titlePosition === 'stat' ? 'Title & description shown in top shape section' : 'Title & description shown in bottom info section'}
                        </span>
                      </div>
                      */}

                      <div className="mb-3.5 h-px w-full bg-[var(--dtv-border)]" />

                      {/* Image upload + URL */}
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Image</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={bgImageInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            className="hidden"
                            onChange={e => { const f = e.target.files?.[0]; if (f) handleBgImageFile(f) }}
                          />
                          <button
                            onClick={() => bgImageInputRef.current?.click()}
                            disabled={bgImageUploading}
                            className="import-btn shrink-0 border border-[var(--dtv-border)] bg-none px-[10px] py-1.5 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]"
                            style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                          >
                            {bgImageUploading ? 'Uploading…' : 'Upload'}
                          </button>
                          {bgImageFileName && !bgImageUploading && (
                            <span className="max-w-[90px] overflow-hidden text-ellipsis whitespace-nowrap text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{bgImageFileName}</span>
                          )}
                          {form.backgroundImage && (
                            <button onClick={() => { setForm(f => ({ ...f, backgroundImage: null })); setBgImageFileName(null) }} className="shrink-0 border-none bg-none p-0 text-[10px] text-[var(--dtv-muted)]">✕</button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={form.backgroundImage ?? ''}
                          onChange={e => { const v = e.target.value.trim(); setForm(f => ({ ...f, backgroundImage: v || null })); if (v) setBgImageFileName(null) }}
                          placeholder="or paste image URL"
                          className="input-field"
                          style={{ fontSize: '11px' }}
                        />
                        {form.backgroundImage && (
                          <div className="flex items-center gap-1.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={form.backgroundImage} alt="" className="h-[30px] w-12 border border-[var(--dtv-border)] object-cover" />
                            <span className="text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>preview</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* LAYOUT */}
              {activePanel === 'layout' && (
                <div className="panel-content flex flex-col gap-[22px] p-4">
                  <div>
                    <div className="mb-3 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Aspect Ratio</div>
                    <div className="flex">
                      {([{ id: '16:9' as const, label: '16:9', sub: 'YouTube' }, { id: '9:16' as const, label: '9:16', sub: 'Shorts' }]).map(r => (
                        <button key={r.id} onClick={() => { setForm(f => ({ ...f, aspectRatio: r.id })); setCanvasH(null); setCanvasZoom(1); }} className={`seg-btn${form.aspectRatio === r.id ? ' on' : ''} mr-[-1px] flex cursor-pointer flex-col items-center gap-[3px] border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[18px] py-2`} style={{ fontFamily: 'var(--font-syne), sans-serif' }}>
                          <span className="text-[13px] font-bold text-inherit">{r.label}</span>
                          <span className="text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{r.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {form.aspectRatio === '9:16' && isStatsCards && (
                    <div>
                      <div className="mb-3 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Card Layout</div>
                      <div className="flex">
                        {([
                          { id: 'default' as const, label: 'Full', sub: 'One per page' },
                          // { id: 'vertical-stack' as const, label: 'Stack', sub: 'Ranking style' },
                          { id: 'portrait-stack' as const, label: 'Cards', sub: 'Info + image' },
                        ]).map(m => (
                          <button key={m.id} onClick={() => setForm(f => ({ ...f, layoutMode: m.id }))} className={`seg-btn${form.layoutMode === m.id ? ' on' : ''} mr-[-1px] flex cursor-pointer flex-col items-center gap-[3px] border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[18px] py-2`} style={{ fontFamily: 'var(--font-syne), sans-serif' }}>
                            <span className="text-[13px] font-bold text-inherit">{m.label}</span>
                            <span className="text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{m.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="mb-3 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Quality</div>
                    <div className="flex flex-wrap">
                      {([{ id: '720p' as Quality, sub: '1280×720' }, { id: '1080p' as Quality, sub: '1920×1080' }, { id: '1440p' as Quality, sub: '2560×1440' }, { id: '4K' as Quality, sub: '3840×2160' }]).map(q => (
                        <button key={q.id} onClick={() => setForm(f => ({ ...f, quality: q.id }))} className={`seg-btn${form.quality === q.id ? ' on' : ''} mr-[-1px] flex cursor-pointer flex-col items-center gap-0.5 border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[13px] py-1.5`} style={{ fontFamily: 'var(--font-syne), sans-serif' }}>
                          <span className="text-[11px] font-bold text-inherit">{q.id}</span>
                          <span className="text-[7px] tracking-[0.04em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{q.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {isStatsCards && (
                    <div>
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Duration</span>
                        <span className="text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>auto = {naturalDurationSecs}s</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="number" min={3} max={300} step={0.5} value={form.durationSecs ?? ''} placeholder={`${naturalDurationSecs}`} onChange={e => { const v = parseFloat(e.target.value); setForm(f => ({ ...f, durationSecs: isNaN(v) || v <= 0 ? null : v })) }} className="input-field" style={{ width: '80px', fontSize: '12px' }} />
                        <span className="text-[10px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>sec</span>
                        {form.durationSecs !== null && (
                          <button onClick={() => setForm(f => ({ ...f, durationSecs: null }))} className="cursor-pointer border-none bg-none p-0 text-[9px] text-[var(--dtv-muted)] underline" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>auto</button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* AUDIO */}
              {activePanel === 'audio' && (
                <div className="panel-content flex flex-col gap-[18px] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Background Music</span>
                    <button onClick={() => setForm(f => ({ ...f, musicEnabled: !f.musicEnabled }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.musicEnabled ? ac : 'var(--dtv-border)' }}>
                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.musicEnabled ? '17px' : '1.5px', background: form.musicEnabled ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                    </button>
                  </div>
                  {form.musicEnabled && (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="shrink-0 text-[var(--dtv-muted)]"><path d="M5 9V5l5-1v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="3.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.1"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.1"/></svg>
                          <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.musicUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                            {musicUploading ? 'Uploading…' : musicFileName ?? 'Default track'}
                          </span>
                          {!musicUploading && musicDurationSec !== null && (
                            <span className="shrink-0 text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{formatDuration(musicDurationSec)}</span>
                          )}
                          {form.musicUrl && !musicUploading && (
                            <button onClick={() => { setForm(f => ({ ...f, musicUrl: null })); setMusicFileName(null); setMusicDurationSec(null) }} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                          )}
                        </div>
                        <input ref={musicFileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/mp4,.mp3,.wav,.ogg,.aac,.m4a" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleMusicFile(f) }} />
                        <button onClick={() => musicFileInputRef.current?.click()} disabled={musicUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Upload</button>
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Volume</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(form.musicVolume * 100)}%</span>
                        </div>
                        <input type="range" min={0} max={1} step={0.01} value={form.musicVolume} onChange={e => setForm(f => ({ ...f, musicVolume: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Playback Range</span>
                          {(form.musicStartSec !== null || form.musicEndSec !== null) && (
                            <button onClick={() => setForm(f => ({ ...f, musicStartSec: null, musicEndSec: null }))} className="border-none bg-none p-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Full video</button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <div className="mb-1 text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Start (s)</div>
                            <input type="number" min={0} step={0.1} placeholder="0" value={form.musicStartSec ?? ''} onChange={e => setForm(f => ({ ...f, musicStartSec: e.target.value !== '' ? parseFloat(e.target.value) : null }))} className="box-border w-full border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-2 py-1.5 text-[10px] text-[var(--dtv-text)] outline-none" style={{ fontFamily: 'var(--font-jetbrains), monospace' }} />
                          </div>
                          <div className="flex-1">
                            <div className="mb-1 text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>End (s)</div>
                            <input type="number" min={0} step={0.1} placeholder="end" value={form.musicEndSec ?? ''} onChange={e => setForm(f => ({ ...f, musicEndSec: e.target.value !== '' ? parseFloat(e.target.value) : null }))} className="box-border w-full border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-2 py-1.5 text-[10px] text-[var(--dtv-text)] outline-none" style={{ fontFamily: 'var(--font-jetbrains), monospace' }} />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Voiceover */}
                  <div className="h-px w-full bg-[var(--dtv-border)]" />
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Voiceover</span>
                    <button onClick={() => setForm(f => ({ ...f, voiceoverEnabled: !f.voiceoverEnabled }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.voiceoverEnabled ? ac : 'var(--dtv-border)' }}>
                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.voiceoverEnabled ? '17px' : '1.5px', background: form.voiceoverEnabled ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                    </button>
                  </div>
                  {form.voiceoverEnabled && (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="shrink-0 text-[var(--dtv-muted)]"><path d="M6 1v6M4 3v2M2 4v0M8 3v2M10 4v0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M3 9c0-1.657 1.343-2 3-2s3 .343 3 2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
                          <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.voiceoverUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                            {voiceoverUploading ? 'Uploading…' : voiceoverFileName ?? 'Default voiceover'}
                          </span>
                          {!voiceoverUploading && voiceoverDurationSec !== null && (
                            <span className="shrink-0 text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{formatDuration(voiceoverDurationSec)}</span>
                          )}
                          {form.voiceoverUrl && !voiceoverUploading && (
                            <button onClick={() => { setForm(f => ({ ...f, voiceoverUrl: null })); setVoiceoverFileName(null); setVoiceoverDurationSec(null) }} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                          )}
                        </div>
                        <input ref={voiceoverFileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/mp4,.mp3,.wav,.ogg,.aac,.m4a" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleVoiceoverFile(f) }} />
                        <button onClick={() => voiceoverFileInputRef.current?.click()} disabled={voiceoverUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Upload</button>
                      </div>
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Volume</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(form.voiceoverVolume * 100)}%</span>
                        </div>
                        <input type="range" min={0} max={1} step={0.01} value={form.voiceoverVolume} onChange={e => setForm(f => ({ ...f, voiceoverVolume: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Playback Range</span>
                          {(form.voiceoverStartSec !== null || form.voiceoverEndSec !== null) && (
                            <button onClick={() => setForm(f => ({ ...f, voiceoverStartSec: null, voiceoverEndSec: null }))} className="border-none bg-none p-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Full video</button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <div className="mb-1 text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Start (s)</div>
                            <input type="number" min={0} step={0.1} placeholder="0" value={form.voiceoverStartSec ?? ''} onChange={e => setForm(f => ({ ...f, voiceoverStartSec: e.target.value !== '' ? parseFloat(e.target.value) : null }))} className="box-border w-full border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-2 py-1.5 text-[10px] text-[var(--dtv-text)] outline-none" style={{ fontFamily: 'var(--font-jetbrains), monospace' }} />
                          </div>
                          <div className="flex-1">
                            <div className="mb-1 text-[8px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>End (s)</div>
                            <input type="number" min={0} step={0.1} placeholder="end" value={form.voiceoverEndSec ?? ''} onChange={e => setForm(f => ({ ...f, voiceoverEndSec: e.target.value !== '' ? parseFloat(e.target.value) : null }))} className="box-border w-full border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-2 py-1.5 text-[10px] text-[var(--dtv-text)] outline-none" style={{ fontFamily: 'var(--font-jetbrains), monospace' }} />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TYPOGRAPHY */}
              {activePanel === 'typography' && isStatsCards && (
                <div className="panel-content flex flex-col gap-[22px] p-4">
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Font Family</div>
                    <div className="flex flex-wrap gap-1">
                      {([{ id: 'system', label: 'System' }, { id: 'serif', label: 'Serif' }, { id: 'mono', label: 'Mono' }, { id: 'condensed', label: 'Condensed' }, { id: 'custom', label: 'Custom' }] as { id: FontFamily; label: string }[]).map(ff => (
                        <button key={ff.id} onClick={() => setForm(f => ({ ...f, typoFontFamily: ff.id }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] uppercase tracking-[0.06em] transition-all" style={{ background: form.typoFontFamily === ff.id ? ac : 'var(--dtv-bg)', border: `1px solid ${form.typoFontFamily === ff.id ? ac : 'var(--dtv-border)'}`, color: form.typoFontFamily === ff.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.typoFontFamily === ff.id ? 700 : 400 }}>{ff.label}</button>
                      ))}
                    </div>
                    {form.typoFontFamily === 'custom' && (
                      <div className="mt-2.5">
                        <div className="mb-1.5 text-[8px] tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                          Google Font name (e.g. Montserrat, Playfair Display)
                        </div>
                        <input
                          type="text"
                          className="acc-inp"
                          placeholder="e.g. Montserrat"
                          value={form.typoCustomFontName}
                          onChange={e => setForm(f => ({ ...f, typoCustomFontName: e.target.value }))}
                          onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)}
                          onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Font Sizes</div>
                    <div className="flex flex-col gap-2.5">
                      {([{ label: 'Stat', key: 'typoStatScale' as const, val: form.typoStatScale }, { label: 'Sublabel', key: 'typoSublabelScale' as const, val: form.typoSublabelScale }, { label: 'Title', key: 'typoTitleScale' as const, val: form.typoTitleScale }, { label: 'Desc', key: 'typoDescScale' as const, val: form.typoDescScale }]).map(({ label, key, val }) => (
                        <div key={key}>
                          <div className="mb-1 flex justify-between">
                            <span className="text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{label}</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(val * 100)}%</span>
                          </div>
                          <input type="range" min={0.5} max={2.0} step={0.05} value={val} onChange={e => setForm(f => ({ ...f, [key]: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Font Weight (Boldness)</div>
                    <div className="flex flex-col gap-2.5">
                      {([{ label: 'Stat', key: 'typoStatWeight' as const, val: form.typoStatWeight }, { label: 'Sublabel', key: 'typoSublabelWeight' as const, val: form.typoSublabelWeight }, { label: 'Title', key: 'typoTitleWeight' as const, val: form.typoTitleWeight }, { label: 'Desc', key: 'typoDescWeight' as const, val: form.typoDescWeight }]).map(({ label, key, val }) => (
                        <div key={key}>
                          <div className="mb-1 flex justify-between">
                            <span className="text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{label}</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{val}</span>
                          </div>
                          <input type="range" min={400} max={900} step={100} value={val} onChange={e => setForm(f => ({ ...f, [key]: parseInt(e.target.value, 10) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Text Colors</div>
                    <div className="flex flex-col gap-2">
                      {([{ label: 'Stat', key: 'typoStatColor' as const, val: form.typoStatColor }, { label: 'Sublabel', key: 'typoSublabelColor' as const, val: form.typoSublabelColor }, { label: 'Title', key: 'typoTitleColor' as const, val: form.typoTitleColor }, { label: 'Desc', key: 'typoDescColor' as const, val: form.typoDescColor }]).map(({ label, key, val }) => (
                        <div key={key} className="flex items-center gap-2">
                          <span className="w-[52px] shrink-0 text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{label}</span>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(val) ? val : '#ffffff'} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="h-[22px] w-[26px] shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-px" />
                          <input type="text" value={val} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, [key]: e.target.value })) }} maxLength={7} className="input-field flex-1" style={{ fontSize: '11px' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Text highlight backgrounds — commented out
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Text Highlight</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {([
                        { label: 'Title bg', key: 'titleTextBg' as const, val: effTitleTextBg },
                        { label: 'Desc bg', key: 'descTextBg' as const, val: effDescTextBg },
                      ]).map(({ label, key, val }) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>{label}</span>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(val) ? val : '#000000'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, [key]: e.target.value })) : setCardStyle({ [key]: e.target.value })} style={{ width: '26px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '1px', flexShrink: 0 }} />
                          <input type="text" value={val} onChange={e => { const v = /^#[0-9a-f]{6}$/i.test(e.target.value) ? e.target.value : ''; form.styleTarget === 'all' ? setForm(f => ({ ...f, [key]: v })) : setCardStyle({ [key]: v }) }} placeholder="none" maxLength={7} className="input-field" style={{ flex: 1, fontSize: '11px' }} />
                          {val && <button onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, [key]: '' })) : setCardStyle({ [key]: '' })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dtv-muted)', fontSize: '11px', padding: '0 4px' }}>✕</button>}
                        </div>
                      ))}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>Title V</span>
                        <input type="range" min={0} max={40} step={1} value={effTitleTextBgPaddingV} onChange={e => { const v = parseInt(e.target.value); form.styleTarget === 'all' ? setForm(f => ({ ...f, titleTextBgPaddingV: v })) : setCardStyle({ titleTextBgPaddingV: v }) }} style={{ flex: 1 }} />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{effTitleTextBgPaddingV}px</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>Title H</span>
                        <input type="range" min={0} max={80} step={1} value={effTitleTextBgPaddingH} onChange={e => { const v = parseInt(e.target.value); form.styleTarget === 'all' ? setForm(f => ({ ...f, titleTextBgPaddingH: v })) : setCardStyle({ titleTextBgPaddingH: v }) }} style={{ flex: 1 }} />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{effTitleTextBgPaddingH}px</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>Desc V</span>
                        <input type="range" min={0} max={40} step={1} value={effDescTextBgPaddingV} onChange={e => { const v = parseInt(e.target.value); form.styleTarget === 'all' ? setForm(f => ({ ...f, descTextBgPaddingV: v })) : setCardStyle({ descTextBgPaddingV: v }) }} style={{ flex: 1 }} />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{effDescTextBgPaddingV}px</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>Desc H</span>
                        <input type="range" min={0} max={80} step={1} value={effDescTextBgPaddingH} onChange={e => { const v = parseInt(e.target.value); form.styleTarget === 'all' ? setForm(f => ({ ...f, descTextBgPaddingH: v })) : setCardStyle({ descTextBgPaddingH: v }) }} style={{ flex: 1 }} />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'right' }}>{effDescTextBgPaddingH}px</span>
                      </div>
                    </div>
                  </div>
                  */}
                  <button
                    onClick={() => setForm(f => ({ ...f, typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily, typoCustomFontName: '', typoStatColor: DEFAULT_TYPOGRAPHY.statColor, typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor, typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor, typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor, typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale, typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale, typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale, typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale, typoStatWeight: DEFAULT_TYPOGRAPHY.statFontWeight, typoSublabelWeight: DEFAULT_TYPOGRAPHY.sublabelFontWeight, typoTitleWeight: DEFAULT_TYPOGRAPHY.titleFontWeight, typoDescWeight: DEFAULT_TYPOGRAPHY.descriptionFontWeight }))}
                    className="cursor-pointer self-start border border-[var(--dtv-border)] bg-none px-3.5 py-1.5 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)] transition-all"
                    style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${ac}60`; e.currentTarget.style.color = ac }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                  >Reset defaults</button>
                </div>
              )}

              {/* ANIMATION */}
              {activePanel === 'animation' && isStatsCards && (
                <div className="panel-content flex flex-col gap-[22px] p-4">
                  {/* Global indicator */}
                  <div className="flex items-center gap-1.5 rounded-md px-[10px] py-1.5" style={{ background: `${ac}08`, border: `1px solid ${ac}25` }}>
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke={ac} strokeWidth="1.2"/><path d="M6 3v3l2 1" stroke={ac} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    <span className="text-[8px] uppercase tracking-[0.1em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>Applies to all items</span>
                  </div>
                  {/* Slide direction */}
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Slide Direction</div>
                    <div className="flex flex-wrap gap-1">
                      {([{ id: 'right', label: '→ Right' }, { id: 'right-sweep', label: '⇐ Sweep In' }, { id: 'left', label: '← Left' }, { id: 'left-sweep', label: '⇒ Sweep In' }, { id: 'block-sweep', label: '⇐ Whole Row' }, { id: 'conveyor', label: '⇐ Conveyor' }, { id: 'bottom', label: '↑ Bottom' }, { id: 'fade', label: '✦ Fade' }] as { id: SlideDirection; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, slideDirection: o.id }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.slideDirection === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.slideDirection === o.id ? ac : 'var(--dtv-border)'}`, color: form.slideDirection === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.slideDirection === o.id ? 700 : 400 }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Bounce */}
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape Bounce</div>
                    <div className="flex gap-1">
                      {([{ id: 'none', label: 'None' }, { id: 'smooth', label: 'Smooth' }, { id: 'subtle', label: 'Subtle' }, { id: 'bouncy', label: 'Bouncy' }] as { id: BouncePreset; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, bouncePreset: o.id }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.bouncePreset === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.bouncePreset === o.id ? ac : 'var(--dtv-border)'}`, color: form.bouncePreset === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.bouncePreset === o.id ? 700 : 400 }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Shape idle animation */}
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shape Idle Anim</div>
                    <div className="flex flex-wrap gap-1">
                      {([{ id: 'none', label: 'None' }, { id: 'pulse', label: '◉ Pulse' }, { id: 'spin', label: '↻ Spin' }, { id: 'float', label: '↕ Float' }, { id: 'glow', label: '✦ Glow' }] as { id: ShapeAnimation; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, shapeAnim: o.id }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.shapeAnim === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.shapeAnim === o.id ? ac : 'var(--dtv-border)'}`, color: form.shapeAnim === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.shapeAnim === o.id ? 700 : 400 }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Card Delay */}
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Card Delay</div>
                    <div className="flex gap-1">
                      {([{ id: 'quick', label: 'Quick', frames: 8 }, { id: 'normal', label: 'Normal', frames: 35 }, { id: 'slow', label: 'Slow', frames: 110 }] as { id: string; label: string; frames: number }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, staggerFrames: o.frames }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.staggerFrames === o.frames ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.staggerFrames === o.frames ? ac : 'var(--dtv-border)'}`, color: form.staggerFrames === o.frames ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.staggerFrames === o.frames ? 700 : 400 }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Animation Speed */}
                  <div>
                    <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Animation Speed</div>
                    <div className="flex gap-1">
                      {([{ id: 'fast', label: '⚡ Fast', value: 0.4 }, { id: 'normal', label: 'Normal', value: 1.0 }, { id: 'slow', label: 'Slow', value: 2.5 }] as { id: string; label: string; value: number }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, animSpeed: o.value }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.animSpeed === o.value ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.animSpeed === o.value ? ac : 'var(--dtv-border)'}`, color: form.animSpeed === o.value ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.animSpeed === o.value ? 700 : 400 }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Page transition — only shown when cards overflow one page */}
                  {numScrolls > 0 && (
                    <div className="flex flex-col gap-3.5">
                      <div>
                        <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Page Transition Style</div>
                        <div className="flex gap-1">
                          {([{ id: 'slide', label: '→ Slide' }, { id: 'elastic', label: '⟿ Elastic' }, { id: 'blur', label: '〜 Blur' }] as { id: PageTransition; label: string }[]).map(o => (
                            <button key={o.id} onClick={() => setForm(f => ({ ...f, pageTransition: o.id }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.pageTransition === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.pageTransition === o.id ? ac : 'var(--dtv-border)'}`, color: form.pageTransition === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.pageTransition === o.id ? 700 : 400 }}>{o.label}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-2.5 text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Page Transition Speed</div>
                        <div className="flex gap-1">
                          {([{ id: 'slow', label: 'Slow', value: 0.5 }, { id: 'normal', label: 'Normal', value: 1.0 }, { id: 'fast', label: '⚡ Fast', value: 2.0 }] as { id: string; label: string; value: number }[]).map(o => (
                            <button key={o.id} onClick={() => setForm(f => ({ ...f, scrollSpeed: o.value }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.scrollSpeed === o.value ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.scrollSpeed === o.value ? ac : 'var(--dtv-border)'}`, color: form.scrollSpeed === o.value ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.scrollSpeed === o.value ? 700 : 400 }}>{o.label}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Count-up toggle + duration */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Count-up Numbers</span>
                      <button onClick={() => setForm(f => ({ ...f, countUp: !f.countUp }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.countUp ? ac : 'var(--dtv-border)' }}>
                        <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.countUp ? '17px' : '1.5px', background: form.countUp ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                      </button>
                    </div>
                    {form.countUp && (
                      <div className="flex gap-1 pl-[10px]">
                        {([{ id: 'quick', label: 'Quick', secs: 0.7 }, { id: 'normal', label: 'Normal', secs: null }, { id: 'slow', label: 'Slow', secs: 2.5 }] as { id: string; label: string; secs: number | null }[]).map(o => {
                          const isActive = o.secs === null ? form.countUpDurationSecs === null : form.countUpDurationSecs === o.secs
                          return (
                            <button key={o.id} onClick={() => setForm(f => ({ ...f, countUpDurationSecs: o.secs }))} className="cursor-pointer px-[10px] py-[5px] text-[9px] tracking-[0.05em] transition-all" style={{ background: isActive ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${isActive ? ac : 'var(--dtv-border)'}`, color: isActive ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: isActive ? 700 : 400 }}>{o.label}</button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Title intro toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title Intro Card</span>
                    <button onClick={() => setForm(f => ({ ...f, showIntro: !f.showIntro }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.showIntro ? ac : 'var(--dtv-border)' }}>
                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.showIntro ? '17px' : '1.5px', background: form.showIntro ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                    </button>
                  </div>

                  {/* Countdown sizing toggle */}
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Countdown Sizing</span>
                      <button onClick={() => setForm(f => ({ ...f, sizeByRecency: !f.sizeByRecency }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.sizeByRecency ? ac : 'var(--dtv-border)' }}>
                        <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.sizeByRecency ? '17px' : '1.5px', background: form.sizeByRecency ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                      </button>
                    </div>
                    <p className="m-0 mt-1.5 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                      Newest card shows full size — each older one steps down a size every time a newer card enters.
                    </p>
                    {form.sizeByRecency && (
                      <div className="mt-2.5">
                        <div className="mb-1.5 flex justify-between">
                          <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Shrink Amount</span>
                          <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(form.recencyShrinkAmount * 100)}%</span>
                        </div>
                        <input type="range" min={0.02} max={0.4} step={0.01} value={form.recencyShrinkAmount} onChange={e => setForm(f => ({ ...f, recencyShrinkAmount: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setForm(f => ({ ...f, slideDirection: DEFAULT_ANIMATION.slideDirection, countUp: DEFAULT_ANIMATION.countUp, bouncePreset: DEFAULT_ANIMATION.bouncePreset, shapeAnim: DEFAULT_ANIMATION.shapeAnim, staggerFrames: 35, animSpeed: DEFAULT_ANIMATION.animSpeed, showIntro: DEFAULT_ANIMATION.showIntro, sequential: DEFAULT_ANIMATION.sequential, countUpDurationSecs: null, scrollSpeed: DEFAULT_ANIMATION.scrollSpeed, pageTransition: 'slide' as PageTransition, sizeByRecency: DEFAULT_ANIMATION.sizeByRecency ?? false, recencyShrinkAmount: DEFAULT_ANIMATION.recencyShrinkAmount ?? 0.13, shapeShadow: 'md' as ShapeShadow, shadowSize: 1.0 }))}
                    className="cursor-pointer self-start border border-[var(--dtv-border)] bg-none px-3.5 py-1.5 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)] transition-all"
                    style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${ac}60`; e.currentTarget.style.color = ac }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                  >Reset defaults</button>
                </div>
              )}

              {/* INTRO/OUTRO */}
              {activePanel === 'introOutro' && (
                <div className="panel-content flex flex-col gap-[18px] p-4">
                  {/* Intro */}
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Intro</span>
                    <button onClick={() => setForm(f => ({ ...f, introEnabled: !f.introEnabled }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.introEnabled ? ac : 'var(--dtv-border)' }}>
                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.introEnabled ? '17px' : '1.5px', background: form.introEnabled ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                    </button>
                  </div>
                  {form.introEnabled && (
                    <>
                      <div className="flex gap-1">
                        {([{ id: 'text', label: 'Text card' }, { id: 'media', label: 'Uploaded clip' }] as { id: IntroOutroMode; label: string }[]).map(o => (
                          <button key={o.id} onClick={() => setForm(f => ({ ...f, introMode: o.id }))} className="flex-1 cursor-pointer px-[10px] py-[6px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.introMode === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.introMode === o.id ? ac : 'var(--dtv-border)'}`, color: form.introMode === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.introMode === o.id ? 700 : 400 }}>{o.label}</button>
                        ))}
                      </div>
                      {form.introMode === 'text' ? (
                        <>
                          <div className="grid grid-cols-2 gap-1">
                            {INTRO_TEMPLATE_OPTIONS.map(o => (
                              <button key={o.id} onClick={() => setForm(f => ({ ...f, introTemplate: o.id }))} className="cursor-pointer px-[8px] py-[6px] text-[9px] tracking-[0.03em] transition-all" style={{ background: form.introTemplate === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.introTemplate === o.id ? ac : 'var(--dtv-border)'}`, color: form.introTemplate === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.introTemplate === o.id ? 700 : 400 }}>{o.label}</button>
                            ))}
                          </div>
                          {(form.introTemplate === 'highlights' || form.introTemplate === 'shuffle') ? (
                            <div className="border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2 text-[9px] leading-[1.4] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                              Plays your actual video's own cards, sped up to fit the intro duration — mark rows with "Show in Intro" in the Data panel below. No title/subtitle to set.
                            </div>
                          ) : (
                            <>
                              <div>
                                <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Animation</div>
                                <div className="grid grid-cols-2 gap-1">
                                  {INTRO_OUTRO_ANIMATION_OPTIONS.map(o => (
                                    <button key={o.id} onClick={() => setForm(f => ({ ...f, introAnimation: o.id }))} className="cursor-pointer px-[8px] py-[6px] text-[9px] tracking-[0.03em] transition-all" style={{ background: form.introAnimation === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.introAnimation === o.id ? ac : 'var(--dtv-border)'}`, color: form.introAnimation === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.introAnimation === o.id ? 700 : 400 }}>{o.label}</button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title</div>
                                <input type="text" value={form.introTitleText} onChange={e => setForm(f => ({ ...f, introTitleText: e.target.value }))} placeholder="Video title" className="input-field w-full" />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title color</span>
                                <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.introTitleColor) ? form.introTitleColor : '#ffffff'} onChange={e => setForm(f => ({ ...f, introTitleColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                                <input type="range" min={0.5} max={2} step={0.1} value={form.introTitleSize} onChange={e => setForm(f => ({ ...f, introTitleSize: parseFloat(e.target.value) }))} className="flex-1 cursor-pointer" style={{ accentColor: ac }} />
                                <span className="w-9 shrink-0 text-right text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.introTitleSize.toFixed(1)}x</span>
                              </div>
                              <div>
                                <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Subtitle</div>
                                <input type="text" value={form.introSubtitleText} onChange={e => setForm(f => ({ ...f, introSubtitleText: e.target.value }))} placeholder="Optional subtitle" className="input-field w-full" />
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Sub color</span>
                                <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.introSubtitleColor) ? form.introSubtitleColor : '#d4d4d4'} onChange={e => setForm(f => ({ ...f, introSubtitleColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                                <input type="range" min={0.5} max={2} step={0.1} value={form.introSubtitleSize} onChange={e => setForm(f => ({ ...f, introSubtitleSize: parseFloat(e.target.value) }))} className="flex-1 cursor-pointer" style={{ accentColor: ac }} />
                                <span className="w-9 shrink-0 text-right text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.introSubtitleSize.toFixed(1)}x</span>
                              </div>
                            </>
                          )}
                          {form.introTemplate === 'logo' && (
                            <div className="flex items-center gap-2">
                              <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                                <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.introLogoUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                                  {introLogoUploading ? 'Uploading…' : form.introLogoUrl ? 'Logo set' : 'No logo — uses initial'}
                                </span>
                                {form.introLogoUrl && !introLogoUploading && (
                                  <button onClick={() => setForm(f => ({ ...f, introLogoUrl: null }))} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                                )}
                              </div>
                              <input ref={introLogoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleIntroLogoFile(f) }} />
                              <button onClick={() => introLogoInputRef.current?.click()} disabled={introLogoUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Logo</button>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Background</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.introBackgroundColor) ? form.introBackgroundColor : '#0a0a0a'} onChange={e => setForm(f => ({ ...f, introBackgroundColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                            <input type="text" value={form.introBackgroundColor} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, introBackgroundColor: e.target.value })) }} placeholder="#0a0a0a" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.introMediaUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                              {introMediaUploading ? 'Uploading…' : introMediaFileName ?? 'No clip selected'}
                            </span>
                            {form.introMediaUrl && !introMediaUploading && (
                              <button onClick={() => { setForm(f => ({ ...f, introMediaUrl: null })); setIntroMediaFileName(null) }} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                            )}
                          </div>
                          <input ref={introMediaInputRef} type="file" accept="video/mp4,video/webm,image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleIntroMediaFile(f) }} />
                          <button onClick={() => introMediaInputRef.current?.click()} disabled={introMediaUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Upload</button>
                        </div>
                      )}
                      {(form.introMode === 'text' || isImageMediaUrl(form.introMediaUrl)) ? (
                        <div>
                          <div className="mb-2 flex justify-between">
                            <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Duration</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.introDurationSecs.toFixed(1)}s</span>
                          </div>
                          <input type="range" min={1} max={30} step={0.5} value={form.introDurationSecs} onChange={e => setForm(f => ({ ...f, introDurationSecs: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      ) : (
                        <p className="m-0 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                          Duration is set by the uploaded clip&apos;s own length.
                        </p>
                      )}
                      {(form.introTemplate === 'highlights' || form.introTemplate === 'shuffle') && (() => {
                        const featuredCount = editableRows.filter(r => r.introFeatured).length
                        return (
                          <div>
                            {featuredCount > 0 ? (
                              <>
                                <div className="mb-2 flex items-center gap-1.5 border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2 text-[9px] leading-[1.4]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                                  <span style={{ color: ac, fontWeight: 700 }}>{featuredCount} card{featuredCount === 1 ? '' : 's'}</span>
                                  <span className="text-[var(--dtv-muted)]">marked "Show in Intro" — those exact cards will be used, in that order.</span>
                                </div>
                                <p className="m-0 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                                  They page through (sliding to the next group once one screen fills) and loop back to the start to fill the segment. Toggle "Show in Intro" on a row in the Data panel to add or remove it.
                                </p>
                              </>
                            ) : (
                              <div className="flex items-start gap-1.5 border px-[10px] py-2 text-[9px] leading-[1.4]" style={{ borderColor: '#c0392b', background: 'rgba(192,57,43,0.08)', fontFamily: 'var(--font-jetbrains), monospace' }}>
                                <span style={{ color: '#c0392b' }}>⚠</span>
                                <span className="text-[var(--dtv-muted)]">No cards selected for the intro. Open a row in the Data panel and turn on "Show in Intro" for each card you want previewed — required before rendering.</span>
                              </div>
                            )}
                          </div>
                        )
                      })()}
                      {(form.introTemplate === 'highlights' || form.introTemplate === 'shuffle') && (
                        <div className="border-t border-[var(--dtv-border)] pt-[14px]">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Independent Speed</span>
                            <button onClick={() => setForm(f => ({ ...f, introSpeedIndependent: !f.introSpeedIndependent }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.introSpeedIndependent ? ac : 'var(--dtv-border)' }}>
                              <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.introSpeedIndependent ? '17px' : '1.5px', background: form.introSpeedIndependent ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                            </button>
                          </div>
                          <p className="m-0 mb-2 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                            {form.introSpeedIndependent
                              ? 'Cards animate at the speed below, then hold until Duration ends — no longer stretched/squeezed to fit exactly.'
                              : 'Off: card pacing is derived from Duration and Cards to Preview. On: set an exact tempo below.'}
                          </p>
                          {form.introSpeedIndependent && (
                            <div>
                              <div className="mb-2 flex justify-between">
                                <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Speed</span>
                                <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.introSpeedScale.toFixed(2)}x</span>
                              </div>
                              <input type="range" min={0.25} max={4} step={0.05} value={form.introSpeedScale} onChange={e => setForm(f => ({ ...f, introSpeedScale: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <div className="h-px w-full bg-[var(--dtv-border)]" />

                  {/* Outro */}
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Outro</span>
                    <button onClick={() => setForm(f => ({ ...f, outroEnabled: !f.outroEnabled }))} className="relative h-[19px] w-[34px] shrink-0 cursor-pointer rounded-xl border-none transition-colors" style={{ background: form.outroEnabled ? ac : 'var(--dtv-border)' }}>
                      <div className="absolute top-[1.5px] h-4 w-4 rounded-full transition-[left]" style={{ left: form.outroEnabled ? '17px' : '1.5px', background: form.outroEnabled ? 'var(--dtv-bg)' : 'var(--dtv-muted)' }} />
                    </button>
                  </div>
                  {form.outroEnabled && (
                    <>
                      <div className="flex gap-1">
                        {([{ id: 'text', label: 'Text card' }, { id: 'media', label: 'Uploaded clip' }] as { id: IntroOutroMode; label: string }[]).map(o => (
                          <button key={o.id} onClick={() => setForm(f => ({ ...f, outroMode: o.id }))} className="flex-1 cursor-pointer px-[10px] py-[6px] text-[9px] tracking-[0.05em] transition-all" style={{ background: form.outroMode === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.outroMode === o.id ? ac : 'var(--dtv-border)'}`, color: form.outroMode === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.outroMode === o.id ? 700 : 400 }}>{o.label}</button>
                        ))}
                      </div>
                      {form.outroMode === 'text' ? (
                        <>
                          <div className="grid grid-cols-2 gap-1">
                            {INTRO_OUTRO_TEMPLATE_OPTIONS.map(o => (
                              <button key={o.id} onClick={() => setForm(f => ({ ...f, outroTemplate: o.id }))} className="cursor-pointer px-[8px] py-[6px] text-[9px] tracking-[0.03em] transition-all" style={{ background: form.outroTemplate === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.outroTemplate === o.id ? ac : 'var(--dtv-border)'}`, color: form.outroTemplate === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.outroTemplate === o.id ? 700 : 400 }}>{o.label}</button>
                            ))}
                          </div>
                          <div>
                            <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Animation</div>
                            <div className="grid grid-cols-2 gap-1">
                              {INTRO_OUTRO_ANIMATION_OPTIONS.map(o => (
                                <button key={o.id} onClick={() => setForm(f => ({ ...f, outroAnimation: o.id }))} className="cursor-pointer px-[8px] py-[6px] text-[9px] tracking-[0.03em] transition-all" style={{ background: form.outroAnimation === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.outroAnimation === o.id ? ac : 'var(--dtv-border)'}`, color: form.outroAnimation === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: form.outroAnimation === o.id ? 700 : 400 }}>{o.label}</button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title</div>
                            <input type="text" value={form.outroTitleText} onChange={e => setForm(f => ({ ...f, outroTitleText: e.target.value }))} placeholder="Closing title" className="input-field w-full" />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Title color</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.outroTitleColor) ? form.outroTitleColor : '#ffffff'} onChange={e => setForm(f => ({ ...f, outroTitleColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                            <input type="range" min={0.5} max={2} step={0.1} value={form.outroTitleSize} onChange={e => setForm(f => ({ ...f, outroTitleSize: parseFloat(e.target.value) }))} className="flex-1 cursor-pointer" style={{ accentColor: ac }} />
                            <span className="w-9 shrink-0 text-right text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.outroTitleSize.toFixed(1)}x</span>
                          </div>
                          <div>
                            <div className="mb-1.5 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Subtitle</div>
                            <input type="text" value={form.outroSubtitleText} onChange={e => setForm(f => ({ ...f, outroSubtitleText: e.target.value }))} placeholder="Optional subtitle" className="input-field w-full" />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Sub color</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.outroSubtitleColor) ? form.outroSubtitleColor : '#d4d4d4'} onChange={e => setForm(f => ({ ...f, outroSubtitleColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                            <input type="range" min={0.5} max={2} step={0.1} value={form.outroSubtitleSize} onChange={e => setForm(f => ({ ...f, outroSubtitleSize: parseFloat(e.target.value) }))} className="flex-1 cursor-pointer" style={{ accentColor: ac }} />
                            <span className="w-9 shrink-0 text-right text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.outroSubtitleSize.toFixed(1)}x</span>
                          </div>
                          {form.outroTemplate === 'logo' && (
                            <div className="flex items-center gap-2">
                              <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                                <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.outroLogoUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                                  {outroLogoUploading ? 'Uploading…' : form.outroLogoUrl ? 'Logo set' : 'No logo — uses initial'}
                                </span>
                                {form.outroLogoUrl && !outroLogoUploading && (
                                  <button onClick={() => setForm(f => ({ ...f, outroLogoUrl: null }))} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                                )}
                              </div>
                              <input ref={outroLogoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleOutroLogoFile(f) }} />
                              <button onClick={() => outroLogoInputRef.current?.click()} disabled={outroLogoUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Logo</button>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="w-16 shrink-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Background</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.outroBackgroundColor) ? form.outroBackgroundColor : '#0a0a0a'} onChange={e => setForm(f => ({ ...f, outroBackgroundColor: e.target.value }))} className="h-[22px] w-7 shrink-0 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5" />
                            <input type="text" value={form.outroBackgroundColor} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, outroBackgroundColor: e.target.value })) }} placeholder="#0a0a0a" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="flex flex-1 items-center gap-1.5 overflow-hidden border border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-[10px] py-2">
                            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: form.outroMediaUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)' }}>
                              {outroMediaUploading ? 'Uploading…' : outroMediaFileName ?? 'No clip selected'}
                            </span>
                            {form.outroMediaUrl && !outroMediaUploading && (
                              <button onClick={() => { setForm(f => ({ ...f, outroMediaUrl: null })); setOutroMediaFileName(null) }} className="shrink-0 border-none bg-none p-0 text-[11px] leading-none text-[var(--dtv-muted)]">✕</button>
                            )}
                          </div>
                          <input ref={outroMediaInputRef} type="file" accept="video/mp4,video/webm,image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleOutroMediaFile(f) }} />
                          <button onClick={() => outroMediaInputRef.current?.click()} disabled={outroMediaUploading} className="import-btn border border-[var(--dtv-border)] bg-none px-[10px] py-2 text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Upload</button>
                        </div>
                      )}
                      {(form.outroMode === 'text' || isImageMediaUrl(form.outroMediaUrl)) ? (
                        <div>
                          <div className="mb-2 flex justify-between">
                            <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Duration</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.outroDurationSecs.toFixed(1)}s</span>
                          </div>
                          <input type="range" min={1} max={10} step={0.5} value={form.outroDurationSecs} onChange={e => setForm(f => ({ ...f, outroDurationSecs: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      ) : (
                        <p className="m-0 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                          Duration is set by the uploaded clip&apos;s own length.
                        </p>
                      )}
                      {(form.outroTemplate === 'highlights' || form.outroTemplate === 'shuffle') && (
                        <div>
                          <div className="mb-2 flex justify-between">
                            <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Cards to Preview</span>
                            <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{form.outroCardCount}</span>
                          </div>
                          <input type="range" min={1} max={10} step={1} value={form.outroCardCount} onChange={e => setForm(f => ({ ...f, outroCardCount: parseInt(e.target.value, 10) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                        </div>
                      )}
                    </>
                  )}

                  {(form.introEnabled && form.introMode === 'media') || (form.outroEnabled && form.outroMode === 'media') ? (
                    <p className="m-0 text-[8px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                      Uploaded clips are stitched onto the final render after processing — the preview here won&apos;t show them.
                    </p>
                  ) : null}
                </div>
              )}

              {/* THUMBNAIL */}
              {activePanel === 'thumbnail' && isStatsCards && (
                <div className="panel-content flex flex-col gap-[14px] p-4">
                  <p className="m-0 text-[9px] leading-relaxed text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                    Auto-built from {thumbnailFeaturedRows.length > 0 ? '"Show in Intro" marked cards' : 'a spread across your data'} — same look as the video itself, no upload needed yet.
                  </p>

                  <div className="w-full overflow-hidden border border-[var(--dtv-border)]" style={{ aspectRatio: form.aspectRatio === '9:16' ? '9/16' : '16/9' }}>
                    {thumbnailSampleRows.length > 0 ? (
                      <Player
                        component={StatsCards}
                        compositionWidth={compW}
                        compositionHeight={compH}
                        durationInFrames={90}
                        fps={30}
                        style={{ width: '100%', height: '100%' }}
                        inputProps={thumbnailInputProps}
                        initialFrame={60}
                        controls={false}
                        autoPlay={false}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                        Add data to preview a thumbnail
                      </div>
                    )}
                  </div>

                  {/* Standalone thumbnail styling — a per-card background glow, independent of
                      and never affecting the real video's own shape/title/description colors. */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[9px] uppercase tracking-[0.1em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Card Colors</span>
                      <button
                        onClick={() => setForm(f => ({ ...f, thumbnailCardColors: [...THUMBNAIL_PALETTE] }))}
                        className="cursor-pointer border-none bg-none p-0 text-[8px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]"
                        style={{ fontFamily: 'var(--font-jetbrains), monospace' }}
                      >
                        Reset
                      </button>
                    </div>
                    <div className="flex gap-[6px]">
                      {Array.from({ length: 4 }, (_, i) => form.thumbnailCardColors[i] ?? THUMBNAIL_PALETTE[i % THUMBNAIL_PALETTE.length]).map((color, i) => (
                        <input
                          key={i}
                          type="color"
                          value={color}
                          onChange={e => setForm(f => {
                            const next = [...f.thumbnailCardColors]
                            next[i] = e.target.value
                            return { ...f, thumbnailCardColors: next }
                          })}
                          className="h-7 flex-1 cursor-pointer border border-[var(--dtv-border)] bg-none p-0.5"
                          title={`Card ${i + 1} background glow`}
                        />
                      ))}
                    </div>
                    <div className="mt-2.5">
                      <div className="mb-1.5 flex justify-between">
                        <span className="text-[9px] uppercase tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Glow Intensity</span>
                        <span className="text-[9px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round(form.thumbnailGlowIntensity * 100)}%</span>
                      </div>
                      <input type="range" min={0} max={1} step={0.05} value={form.thumbnailGlowIntensity} onChange={e => setForm(f => ({ ...f, thumbnailGlowIntensity: parseFloat(e.target.value) }))} className="w-full cursor-pointer" style={{ accentColor: ac }} />
                    </div>
                  </div>

                  {thumbnailError && (
                    <p className="m-0 text-[9px] leading-relaxed text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{thumbnailError}</p>
                  )}

                  <div className="flex gap-[8px]">
                    <button
                      onClick={handleGenerateThumbnail}
                      disabled={thumbnailGenerating || thumbnailSampleRows.length === 0}
                      className="import-btn flex flex-1 items-center justify-center gap-[6px] border border-[var(--dtv-border)] bg-none px-[14px] py-2.5 text-[10px] uppercase tracking-[0.06em] text-[var(--dtv-dim)]"
                      style={{ fontFamily: 'var(--font-jetbrains), monospace', cursor: thumbnailGenerating || thumbnailSampleRows.length === 0 ? 'not-allowed' : 'pointer', opacity: thumbnailGenerating || thumbnailSampleRows.length === 0 ? 0.5 : 1 }}
                    >
                      {thumbnailGenerating ? 'Generating…' : thumbnailUrl ? 'Regenerate Thumbnail' : 'Generate Thumbnail'}
                    </button>
                    {thumbnailGenerating && (
                      <button
                        onClick={handleCancelThumbnail}
                        className="import-btn flex items-center justify-center gap-[6px] border border-[#ef4444] bg-none px-[14px] py-2.5 text-[10px] uppercase tracking-[0.06em] text-[#ef4444]"
                        style={{ fontFamily: 'var(--font-jetbrains), monospace', cursor: 'pointer' }}
                      >
                        Stop
                      </button>
                    )}
                  </div>

                  {thumbnailUrl && !thumbnailGenerating && savedProjectId && (
                    <a
                      href={`/api/thumbnail/${savedProjectId}/download`}
                      className="import-btn flex items-center justify-center gap-[6px] border border-[var(--dtv-border)] bg-none px-[14px] py-2.5 text-[10px] uppercase tracking-[0.06em] no-underline"
                      style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}
                    >
                      Download PNG
                    </a>
                  )}
                </div>
              )}
            </div>
            {activePanel && !isMobile && !fullPageData && (
              <div
                onMouseDown={e => { e.preventDefault(); setPanelResizing(true) }}
                onMouseEnter={e => { if (!panelResizing) e.currentTarget.style.background = `${ac}40` }}
                onMouseLeave={e => { if (!panelResizing) e.currentTarget.style.background = 'transparent' }}
                className="absolute inset-y-0 right-0 z-10 w-1 cursor-col-resize transition-colors"
                style={{ background: panelResizing ? `${ac}60` : 'transparent' }}
              />
            )}
          </div>

          {/* ── CENTER COLUMN ── */}
          <div className="flex flex-1 flex-col overflow-hidden bg-[#E8E8E8]">

            {/* ── CANVAS ── aspect-ratio locked by default, resizable via drag handle */}
            <div
              ref={canvasContainerRef}
              className="relative w-full overflow-hidden"
              style={canvasH !== null ? { height: `${canvasH}px`, flexShrink: 0 } : isVertical ? { flex: 1, minHeight: 0 } : { aspectRatio: '16/9', flexShrink: 0 }}
            >
              {/* Scrollable viewport — pans when canvasZoom > 1 */}
              <div className="canvas-zoom-viewport absolute inset-0 flex items-center justify-center" style={{ overflow: canvasZoom > 1 ? 'auto' : 'hidden' }}>
                <div className="relative shrink-0" style={{ width: canvasFitSize ? `${canvasFitSize.w * canvasZoom}px` : '100%', height: canvasFitSize ? `${canvasFitSize.h * canvasZoom}px` : '100%' }}>
                  {showCanvas ? (
                    <Player
                      ref={playerRef}
                      key={form.aspectRatio}
                      component={StatsCards}
                      compositionWidth={compW}
                      compositionHeight={compH}
                      durationInFrames={Math.max(previewDuration, 1)}
                      fps={30}
                      style={{ width: '100%', height: '100%' }}
                      inputProps={{ rows: previewRows, theme: form.theme, title: form.title || template.name, aspectRatio: form.aspectRatio, layoutMode: form.layoutMode, cardShape: form.cardShape, cardSize: form.cardSize, shapeAreaScale: form.shapeAreaScale, shapeScale: form.shapeScale, durationSecs: form.durationSecs ?? undefined, typography: previewTypography, backgroundColor: form.backgroundColor, cardStatBg: form.cardStatBg, cardInfoBg: form.cardInfoBg, backgroundImage: form.backgroundImage ?? undefined, animation: previewAnimation, musicUrl: previewMusicUrl, musicVolume: form.musicVolume, voiceoverUrl: previewVoiceoverUrl, voiceoverVolume: form.voiceoverVolume, musicStartSec: form.musicStartSec ?? undefined, musicEndSec: form.musicEndSec ?? undefined, voiceoverStartSec: form.voiceoverStartSec ?? undefined, voiceoverEndSec: form.voiceoverEndSec ?? undefined, shapeShadow: form.shapeShadow, shadowSize: form.shadowSize, shape3d: form.shape3d, cardPaddingTop: form.cardPaddingTop, cardPaddingRight: form.cardPaddingRight, cardPaddingBottom: form.cardPaddingBottom, cardPaddingLeft: form.cardPaddingLeft, imageMode: form.imageMode, showStat: form.showStat, showSublabel: form.showSublabel, showTitle: form.showTitle, showDescription: form.showDescription, titlePosition: form.titlePosition, infoPaddingScale: form.infoPaddingScale, minInfoHeight: form.minInfoHeight, descPaddingScale: form.descPaddingScale, minDescHeight: form.minDescHeight, titleSectionBg: form.titleSectionBg || undefined, descSectionBg: form.descSectionBg || undefined, titleTextBg: form.titleTextBg || undefined, descTextBg: form.descTextBg || undefined, titleTextBgPaddingV: form.titleTextBgPaddingV, titleTextBgPaddingH: form.titleTextBgPaddingH, descTextBgPaddingV: form.descTextBgPaddingV, descTextBgPaddingH: form.descTextBgPaddingH, introOutro: previewIntroOutro }}
                      controls={false}
                      autoPlay={false}
                      loop
                    />
                  ) : (
                    <div className="absolute inset-0 flex select-none flex-col items-center justify-center gap-3.5 opacity-[0.28]">
                      <svg width="52" height="52" viewBox="0 0 52 52" fill="none"><rect x="4" y="4" width="44" height="44" rx="2" stroke="var(--dtv-muted)" strokeWidth="1.5" strokeDasharray="4 3"/><rect x="16" y="20" width="20" height="12" rx="1" stroke="var(--dtv-muted)" strokeWidth="1.2"/><path d="M22 23.5l6 2.5-6 2.5V23.5z" fill="var(--dtv-muted)"/></svg>
                      <div className="text-center">
                        <div className="mb-[5px] text-[15px] font-semibold text-[var(--dtv-muted)]">Canvas empty</div>
                        <div className="text-[9px] tracking-[0.06em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Add data to preview</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── VIDEO INFO HUD ── */}
              <div className="absolute right-2.5 top-2.5 z-20 flex flex-col items-end gap-1">
                <button
                  onClick={() => setShowVideoInfo(v => !v)}
                  className="flex items-center gap-1 px-[7px] py-[3px] text-[7px] uppercase tracking-[0.1em] backdrop-blur-sm transition-all"
                  style={{ background: '#04080ecc', border: `1px solid ${showVideoInfo ? ac + '40' : 'var(--dtv-border)'}`, color: showVideoInfo ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace' }}
                  onMouseEnter={e => { if (!showVideoInfo) { e.currentTarget.style.borderColor = `${ac}40`; e.currentTarget.style.color = 'var(--dtv-dim)' } }}
                  onMouseLeave={e => { if (!showVideoInfo) { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' } }}
                >
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.1"/><path d="M5 4.5v3M5 3h.01" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
                  {showVideoInfo ? 'hide' : 'info'}
                </button>
                {showVideoInfo && (
                  <div className="panel-content flex min-w-[130px] flex-col gap-3 px-3 py-2.5 backdrop-blur-[6px]" style={{ background: '#04080eee', border: '1px solid var(--dtv-border)' }}>
                    <div>
                      <div className="mb-1.5 text-[7px] uppercase tracking-[0.12em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Duration</div>
                      <div className="flex gap-[3px]">
                        {[{ val: dispMins, unit: 'm' }, { val: dispSecs, unit: 's' }, { val: dispMs, unit: 'ms' }].map(({ val, unit }) => (
                          <div key={unit} className="flex items-center justify-center border border-[var(--dtv-border)] bg-[var(--dtv-bg)] px-[3px] py-[5px]" style={{ flex: unit === 'ms' ? 1.4 : 1 }}>
                            <span className="text-[11px] font-extrabold leading-none text-[var(--dtv-text)]" style={{ fontFamily: 'var(--font-syne), sans-serif' }}>{val}{unit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 text-[7px] uppercase tracking-[0.12em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Format</div>
                      <div className="flex gap-[3px]">
                        <div className="border border-[var(--dtv-border)] bg-[var(--dtv-bg)] px-[7px] py-[3px] text-[9px] font-semibold text-[var(--dtv-text)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{form.aspectRatio}</div>
                        <div className="border border-[var(--dtv-border)] bg-[var(--dtv-bg)] px-[7px] py-[3px] text-[9px] font-semibold text-[var(--dtv-text)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{form.quality}</div>
                      </div>
                    </div>
                    {showCanvas && (
                      <div>
                        <div className="mb-1 text-[7px] uppercase tracking-[0.12em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Cards</div>
                        <div className="text-[15px] font-extrabold leading-none text-[var(--dtv-text)]" style={{ fontFamily: 'var(--font-syne), sans-serif' }}>{filledRows.length}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ── CANVAS RESIZE HANDLE ── */}
            <div
              onMouseDown={e => {
                e.preventDefault()
                canvasResizeStartRef.current = { y: e.clientY, h: canvasContainerRef.current?.offsetHeight ?? 400 }
                setCanvasResizing(true)
              }}
              onMouseEnter={e => { if (!canvasResizing) e.currentTarget.style.background = `${ac}40` }}
              onMouseLeave={e => { if (!canvasResizing) e.currentTarget.style.background = 'transparent' }}
              className="z-[5] h-[5px] shrink-0 cursor-row-resize transition-colors"
              style={{ background: canvasResizing ? `${ac}60` : 'transparent' }}
            />

            {/* ── TOOLBAR ── */}
            <div className="flex h-[46px] shrink-0 items-center gap-0.5 border-t border-[var(--dtv-border)] bg-[var(--dtv-bg-darker)] px-3">
              {/* Time */}
              <div className="mx-2 h-5 w-px bg-[var(--dtv-border)]" />
              <span className="min-w-[86px] text-[11px] tracking-[0.04em] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                {Math.floor(currentFrame / 30 / 60).toString().padStart(2, '0')}:{String(Math.floor(currentFrame / 30) % 60).padStart(2, '0')}
                <span className="opacity-45"> / {dispMins.toString().padStart(2, '0')}:{String(dispSecs).padStart(2, '0')}</span>
              </span>

              <div className="flex-1" />

              {/* Center: playback */}
              <div className="flex items-center gap-px">
                <button title="Previous card" onClick={() => { playerRef.current?.pause(); setIsPreviewPlaying(false); const prev = [...cardEnterFrames].reverse().find(f => f < currentFrame - 1) ?? 0; playerRef.current?.seekTo(prev); setCurrentFrame(prev) }} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M12.5 4l-7 4 7 4V4z" fill="currentColor" opacity="0.7"/><rect x="3" y="4" width="2" height="8" rx="0.5" fill="currentColor"/></svg>
                </button>
                <button title="Next card" onClick={() => { playerRef.current?.pause(); setIsPreviewPlaying(false); const next = cardEnterFrames.find(f => f > currentFrame) ?? Math.max(previewDuration - 1, 0); playerRef.current?.seekTo(next); setCurrentFrame(next) }} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3.5 4l7 4-7 4V4z" fill="currentColor" opacity="0.7"/><rect x="11" y="4" width="2" height="8" rx="0.5" fill="currentColor"/></svg>
                </button>
                <button onClick={togglePreview} disabled={!showCanvas} title="Play / Pause"
                  className="flex h-8 w-8 items-center justify-center rounded-sm border border-transparent bg-none transition-colors"
                  style={{ color: isPreviewPlaying ? ac : 'var(--dtv-text)', cursor: showCanvas ? 'pointer' : 'not-allowed', opacity: showCanvas ? 1 : 0.3 }}>
                  {isPreviewPlaying
                    ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/><rect x="8.5" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/></svg>
                    : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>
                  }
                </button>
                <button title={isMuted ? 'Unmute' : 'Mute'} onClick={() => { if (isMuted) { playerRef.current?.unmute(); } else { playerRef.current?.mute(); } setIsMuted(m => !m) }} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-none transition-colors" style={{ color: isMuted ? ac : 'var(--dtv-surface-2)' }} onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = isMuted ? ac : 'var(--dtv-surface-2)'}>
                  {isMuted
                    ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 6H2v4h2l4 3V3L4 6z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M11 5l4 4M15 5l-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                    : <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 6H2v4h2l4 3V3L4 6z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M11 5.5a4 4 0 0 1 0 5M9 7a2 2 0 0 1 0 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                  }
                </button>
              </div>

              <div className="flex-1" />

              {/* Right: undo/redo + zoom */}
              <div className="flex items-center gap-px">
                <button title="Undo" disabled={rowsHistory.length === 0} onClick={handleUndoRows} className="flex h-7 w-7 items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" style={{ cursor: rowsHistory.length === 0 ? 'not-allowed' : 'pointer', opacity: rowsHistory.length === 0 ? 0.35 : 1 }}
                  onMouseEnter={e => { if (rowsHistory.length > 0) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 8.5V5l-1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 5a5 5 0 1 1-1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <button title="Redo" disabled={rowsRedoStack.length === 0} onClick={handleRedoRows} className="flex h-7 w-7 items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" style={{ cursor: rowsRedoStack.length === 0 ? 'not-allowed' : 'pointer', opacity: rowsRedoStack.length === 0 ? 0.35 : 1 }}
                  onMouseEnter={e => { if (rowsRedoStack.length > 0) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M13 8.5V5l1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 5a5 5 0 1 0 1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <div className="mx-1 h-5 w-px bg-[var(--dtv-border)]" />
                <button title="Zoom out" disabled={canvasZoom <= 0.25} onClick={() => setCanvasZoom(z => Math.max(0.25, +(z - 0.25).toFixed(2)))} className="flex h-[26px] w-[26px] items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" style={{ cursor: canvasZoom <= 0.25 ? 'not-allowed' : 'pointer', opacity: canvasZoom <= 0.25 ? 0.35 : 1 }}
                  onMouseEnter={e => { if (canvasZoom > 0.25) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2"/><path d="M4.5 7h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <span className="w-[30px] select-none text-center text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{Math.round(canvasZoom * 100)}%</span>
                <button title="Zoom in" disabled={canvasZoom >= 4} onClick={() => setCanvasZoom(z => Math.min(4, +(z + 0.25).toFixed(2)))} className="flex h-[26px] w-[26px] items-center justify-center rounded-sm border border-transparent bg-none text-[var(--dtv-surface-2)] transition-colors" style={{ cursor: canvasZoom >= 4 ? 'not-allowed' : 'pointer', opacity: canvasZoom >= 4 ? 0.35 : 1 }}
                  onMouseEnter={e => { if (canvasZoom < 4) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2"/><path d="M4.5 7h5M7 4.5v5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
              </div>
            </div>

            {/* ── TIMELINE ── */}
            <div className="flex shrink-0 flex-col overflow-hidden border-t border-[var(--dtv-bg-deep)] bg-[#030608]">
              {showCanvas ? (
                <>
                  {/* Scrubber row — circle playhead on a line */}
                  <div className="flex h-[18px] shrink-0 border-b border-[var(--dtv-bg-deep)] bg-[var(--dtv-bg-darker)]">
                    <div className="w-[72px] shrink-0 border-r border-[var(--dtv-bg-deep)]" />
                    <div className="relative flex-1 overflow-visible">
                      {/* Base line */}
                      <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[var(--dtv-border)]" />
                      {/* Filled portion */}
                      <div className="absolute top-1/2 left-0 h-0.5 -translate-y-1/2 transition-[width] duration-[50ms] ease-linear" style={{ width: `${playPercent}%`, background: ac }} />
                      {/* Circle playhead */}
                      <div className="absolute top-1/2 z-[4] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--dtv-bg)] pointer-events-none transition-[left] duration-[50ms] ease-linear" style={{ left: `${playPercent}%`, border: `2px solid ${ac}` }} />
                      {/* Invisible seek input */}
                      <input
                        type="range"
                        min={0}
                        max={Math.max(previewDuration - 1, 0)}
                        value={currentFrame}
                        onChange={e => {
                          const f = parseInt(e.target.value)
                          setCurrentFrame(f)
                          if (isPreviewPlaying) { playerRef.current?.pause(); setIsPreviewPlaying(false) }
                          playerRef.current?.seekTo(f)
                        }}
                        className="absolute inset-x-0 -top-2 -bottom-2 m-0 w-full cursor-pointer p-0 opacity-0"
                      />
                    </div>
                  </div>

                  {/* Track: composition */}
                  <div className="flex h-[34px] shrink-0 items-center border-b border-[var(--dtv-bg-deep)] bg-[var(--dtv-bg-darker)]">
                    <div className="flex h-full w-[72px] shrink-0 items-center overflow-hidden border-r border-[var(--dtv-bg-deep)] px-2.5">
                      <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[8px] tracking-[0.04em] text-[var(--dtv-text)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                        {form.title || template.name}
                      </span>
                    </div>
                    <div
                      ref={timelineRef}
                      className="tl-track relative h-full flex-1 select-none overflow-hidden bg-[var(--dtv-bg-darker)] transition-colors"
                      onMouseDown={e => { setTimelineDragging(true); seekToMouseX(e.clientX) }}
                      style={{ cursor: timelineDragging ? 'grabbing' : 'pointer' }}
                    >
                      {cardEnterFrames.map((startFrame, i) => {
                        const endFrame = cardEnterFrames[i + 1] ?? previewDuration
                        const segL = (startFrame / Math.max(previewDuration, 1)) * 100
                        const segW = ((endFrame - startFrame) / Math.max(previewDuration, 1)) * 100
                        return (
                          <div key={i} className="absolute bottom-[5px] top-[5px] flex items-center justify-center overflow-hidden" style={{ left: `${segL}%`, width: `${segW}%`, background: i % 2 === 0 ? `${ac}22` : `${ac}14`, borderLeft: `1px solid ${ac}35` }}>
                            <span className="whitespace-nowrap px-0.5 text-[7px] opacity-55" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{i + 1}</span>
                          </div>
                        )
                      })}
                      {/* Playhead line */}
                      <div className="pointer-events-none absolute inset-y-0 z-[4] w-px -translate-x-1/2" style={{ left: `${playPercent}%`, background: ac }} />
                    </div>
                    <div className="flex h-full w-10 shrink-0 items-center justify-end border-l border-[var(--dtv-bg-deep)] px-1.5 text-right">
                      <span className="whitespace-nowrap text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>{Math.round(previewDuration / 30)}s</span>
                    </div>
                  </div>
                </>
              ) : null}
            </div>

          </div>


        </div>

      </div>

      {panelResizing && <div className="fixed inset-0 cursor-col-resize z-[9999]" />}
      {canvasResizing && <div className="fixed inset-0 cursor-row-resize z-[9999]" />}

      {/* ── PAY MODAL ── */}
      {renderError && (
        <div className="fixed bottom-6 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-2.5 rounded-lg border border-[#ef444430] bg-white px-5 py-3 shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
          <span className="text-[13px] text-[#ef4444]">{renderError}</span>
          <button onClick={() => setRenderError(null)} className="cursor-pointer border-none bg-none p-0 text-base text-[#999]">✕</button>
        </div>
      )}
      {expandCell && expandCell.kind === 'image' && (() => {
        const row = editableRows[expandCell.row]
        if (!row) return null
        const libItems = imageLibCat === 'flags'
          ? LIB_FLAGS.map(f => ({ label: f.label, url: `${TWEMOJI}/${f.code}.svg` }))
          : imageLibCat === 'emojis'
            ? LIB_EMOJIS.map(e => ({ label: e.label, url: `${TWEMOJI}/${e.code}.svg` }))
            : imageLibCat === 'life'
              ? LIB_LIFE
              : LIB_SHAPES
        const pickLibItem = (url: string) => {
          setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageUrl: url, imagePreview: url } : r))
        }
        return (
          <Dialog open onOpenChange={o => { if (!o) setExpandCell(null) }}>
            <DialogContent
              showCloseButton={false}
              overlayClassName="backdrop-blur-[8px]"
              onOpenAutoFocus={e => e.preventDefault()}
              className="flex max-h-[90vh] w-[480px] max-w-[480px] flex-col gap-0 rounded-xl border border-[#EBEBEB] bg-white p-0 shadow-[0_20px_60px_rgba(0,0,0,0.12)]"
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#EBEBEB] px-[18px] py-3.5">
                <DialogTitle className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>Image · Row {expandCell.row + 1}</DialogTitle>
                <button onClick={() => setExpandCell(null)} className="cursor-pointer border-none bg-none p-0 text-base leading-none text-[#999]">✕</button>
              </div>
              {/* Tabs */}
              <div className="flex shrink-0 border-b border-[#EBEBEB]">
                {(['library', 'upload', 'url'] as const).map(tab => (
                  <button key={tab} onClick={() => setImageModalTab(tab)} className="mb-[-1px] flex-1 cursor-pointer bg-none py-2.5 text-[9px] uppercase tracking-[0.08em]" style={{ border: 'none', borderBottom: imageModalTab === tab ? `2px solid ${ac}` : '2px solid transparent', color: imageModalTab === tab ? ac : '#888', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: imageModalTab === tab ? 700 : 500 }}>
                    {tab === 'library' ? '📚 Library' : tab === 'upload' ? '⬆ Upload' : '🔗 URL'}
                  </button>
                ))}
              </div>
              {/* Body */}
              <div className="min-h-0 flex-1 overflow-y-auto">
                {imageModalTab === 'library' && (
                  <div className="flex flex-col gap-3 px-[18px] py-3.5">
                    {/* Category pills */}
                    <div className="flex gap-1.5">
                      {(['flags', 'emojis', 'shapes', 'life'] as const).map(cat => (
                        <button key={cat} onClick={() => setImageLibCat(cat)} className="cursor-pointer rounded-[20px] px-3 py-1 text-[9px] uppercase tracking-[0.06em]" style={{ border: `1px solid ${imageLibCat === cat ? ac : '#E0E0E0'}`, background: imageLibCat === cat ? `${ac}12` : 'transparent', color: imageLibCat === cat ? ac : '#666', fontFamily: 'var(--font-jetbrains), monospace', fontWeight: imageLibCat === cat ? 700 : 500 }}>
                          {cat === 'flags' ? '🏳 Flags' : cat === 'emojis' ? '😀 Emojis' : cat === 'shapes' ? '◆ Shapes' : '❤ Life'}
                        </button>
                      ))}
                    </div>
                    {/* Grid */}
                    <div className="grid grid-cols-6 gap-1.5">
                      {libItems.map(item => {
                        const selected = row.imageUrl === item.url
                        return (
                          <button key={item.url} onClick={() => pickLibItem(item.url)} title={item.label} className="flex cursor-pointer flex-col items-center justify-center gap-[3px] rounded-lg px-1 py-1.5 transition-colors" style={{ border: `1.5px solid ${selected ? ac : '#E8E8E8'}`, background: selected ? `${ac}10` : '#FAFAFA' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.url} alt={item.label} style={{ width: imageLibCat === 'shapes' ? '28px' : '32px', height: imageLibCat === 'shapes' ? '28px' : imageLibCat === 'life' ? '32px' : '22px', objectFit: 'contain', background: imageLibCat === 'shapes' ? '#1a1a2e' : 'transparent', borderRadius: imageLibCat === 'shapes' ? '4px' : 0, padding: imageLibCat === 'shapes' ? '3px' : 0 }} />
                            <span className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[7px] leading-[1.2]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: selected ? ac : '#888', fontWeight: selected ? 700 : 400 }}>{item.label}</span>
                          </button>
                        )
                      })}
                    </div>
                    {row.imagePreview && (
                      <button onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageUrl: undefined, imagePreview: undefined } : r))} className="cursor-pointer border-none bg-none p-0 text-left text-[9px] tracking-[0.04em] text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Remove image</button>
                    )}
                  </div>
                )}
                {imageModalTab === 'upload' && (
                  <div className="flex flex-col gap-3 px-[18px] py-4">
                    <div className="flex h-[110px] w-full items-center justify-center overflow-hidden rounded-md border border-[#E8E8E8] bg-[#F7F7F7]">
                      {row.imageUploading
                        ? <svg width="16" height="16" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                        : row.imagePreview
                          ? <img src={row.imagePreview} alt="" className="h-full w-full object-cover" /> /* eslint-disable-line @next/next/no-img-element */
                          : <span className="text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>No image</span>
                      }
                    </div>
                    <button onClick={() => cardImageInputRefs.current[expandCell.row]?.click()} className="import-btn flex cursor-pointer items-center justify-center gap-[5px] border border-[var(--dtv-border)] bg-none px-2.5 py-[7px] text-[9px] uppercase tracking-[0.08em] text-[var(--dtv-dim)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>
                      Upload file
                    </button>
                    {row.imagePreview && (
                      <button onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageUrl: undefined, imagePreview: undefined } : r))} className="cursor-pointer border-none bg-none p-0 text-left text-[9px] tracking-[0.04em] text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Remove image</button>
                    )}
                  </div>
                )}
                {imageModalTab === 'url' && (
                  <div className="flex flex-col gap-3 px-[18px] py-4">
                    <div className="flex h-[110px] w-full items-center justify-center overflow-hidden rounded-md border border-[#E8E8E8] bg-[#F7F7F7]">
                      {row.imagePreview
                        ? <img src={row.imagePreview} alt="" className="h-full w-full object-cover" /> /* eslint-disable-line @next/next/no-img-element */
                        : <span className="text-[9px] text-[var(--dtv-muted)]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>No image</span>
                      }
                    </div>
                    <input
                      type="url"
                      value={row.imageUrl ?? ''}
                      onChange={e => setRowImageUrl(expandCell.row, e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="input-field"
                      style={{ fontSize: '12px' }}
                    />
                    {row.imagePreview && (
                      <button onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageUrl: undefined, imagePreview: undefined } : r))} className="cursor-pointer border-none bg-none p-0 text-left text-[9px] tracking-[0.04em] text-[#ef4444]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Remove image</button>
                    )}
                  </div>
                )}
              </div>
              {/* Footer */}
              <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#EBEBEB] px-[18px] py-3">
                {row.imagePreview && (
                  <div className="flex items-center gap-2.5">
                    <span className="min-w-[28px] whitespace-nowrap text-[8px] text-[#888]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Size</span>
                    <input
                      type="range"
                      min="0.2"
                      max="2.0"
                      step="0.05"
                      value={row.imageScale ?? 1.0}
                      onChange={e => setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageScale: parseFloat(e.target.value) } : r))}
                      className="flex-1"
                      style={{ accentColor: ac }}
                    />
                    <span className="min-w-[28px] text-right text-[8px]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{Math.round((row.imageScale ?? 1.0) * 100)}%</span>
                    <button
                      onClick={() => {
                        const v = row.imageScale ?? 1.0
                        setGlobalImageScale(v)
                        setEditableRows(rows => rows.map(r => ({ ...r, imageScale: v })))
                      }}
                      title="Apply this size to all images"
                      className="cursor-pointer whitespace-nowrap rounded p-0 px-1.5 py-0.5 text-[8px] tracking-[0.04em]"
                      style={{ background: 'none', border: `1px solid ${ac}50`, color: ac, fontFamily: 'var(--font-jetbrains), monospace' }}
                    >Apply all</button>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  {row.imagePreview ? (
                    <div className="flex items-center gap-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={row.imagePreview} alt="" className="h-[18px] w-6 rounded-[3px] border border-[#E8E8E8] object-contain" />
                      <span className="text-[8px] text-[#888]" style={{ fontFamily: 'var(--font-jetbrains), monospace' }}>Image selected</span>
                    </div>
                  ) : <span />}
                  <button onClick={() => setExpandCell(null)} className="cursor-pointer rounded-md border-none px-4 py-2 text-xs font-semibold text-white" style={{ background: ac }}>Done</button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )
      })()}
      {expandCell && expandCell.kind !== 'image' && (() => {
        const label = expandCell.kind === 'tpl' ? expandCell.label : expandCell.col
        const value = expandCell.kind === 'tpl'
          ? editableRows[expandCell.row]?.[expandCell.field] ?? ''
          : editableGenericRows?.[expandCell.row]?.[expandCell.col] ?? ''
        const onChange = (v: string) => {
          if (expandCell.kind === 'tpl') updateRow(expandCell.row, expandCell.field, v)
          else updateGenericRow(expandCell.row, expandCell.col, v)
        }
        return (
          <Dialog open onOpenChange={o => { if (!o) setExpandCell(null) }}>
            <DialogContent
              showCloseButton={false}
              overlayClassName="backdrop-blur-[8px]"
              className="w-[420px] max-w-[420px] gap-0 rounded-xl border border-[#EBEBEB] bg-white p-0 shadow-[0_20px_60px_rgba(0,0,0,0.12)]"
            >
              <div className="flex items-center justify-between border-b border-[#EBEBEB] px-[18px] py-3.5">
                <DialogTitle className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ fontFamily: 'var(--font-jetbrains), monospace', color: ac }}>{label} · Row {expandCell.row + 1}</DialogTitle>
                <button onClick={() => setExpandCell(null)} className="cursor-pointer border-none bg-none p-0 text-base leading-none text-[#999]">✕</button>
              </div>
              <div className="px-[18px] py-4">
                <textarea
                  autoFocus
                  value={value}
                  onChange={e => onChange(e.target.value)}
                  rows={6}
                  className="box-border w-full resize-y rounded-md border border-[#E8E8E8] bg-white px-3 py-2.5 text-[13px] leading-[1.55] text-[#333] outline-none"
                  style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                  onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)}
                  onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')}
                />
              </div>
              <div className="flex justify-end px-[18px] pb-4">
                <button onClick={() => setExpandCell(null)} className="cursor-pointer rounded-md border-none px-4 py-2 text-xs font-semibold text-white" style={{ background: ac }}>Done</button>
              </div>
            </DialogContent>
          </Dialog>
        )
      })()}
    </>
  )
}
