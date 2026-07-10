import React from 'react'
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
  Img,
  spring,
  useVideoConfig,
  Audio,
  Sequence,
  staticFile,
} from 'remotion'
import { getTheme } from '../../lib/themes'

// ─── Types ────────────────────────────────────────────────────────────────────

type StatsCardRow = {
  stat: string
  sublabel: string
  title: string
  description: string
  imageUrl?: string
  imageScale?: number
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
}

export type CardShape = 'hex' | 'circle' | 'diamond' | 'square' | 'pentagon' | 'star'
export type ShapeShadow = 'none' | 'md' | 'lg' | 'glow'
export type FontFamily = 'system' | 'serif' | 'mono' | 'condensed' | 'custom'

export type FontWeight = 400 | 500 | 600 | 700 | 800 | 900

export type TypographyConfig = {
  fontFamily: FontFamily
  statColor: string
  sublabelColor: string
  titleColor: string
  descriptionColor: string
  statFontScale: number
  sublabelFontScale: number
  titleFontScale: number
  descriptionFontScale: number
  statFontWeight: FontWeight
  sublabelFontWeight: FontWeight
  titleFontWeight: FontWeight
  descriptionFontWeight: FontWeight
  customFontFamily?: string
  customFontImportUrl?: string
}

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  fontFamily: 'system',
  statColor: '#ffffff',
  sublabelColor: '#d4d4d4',
  titleColor: '#ffffff',
  descriptionColor: '#ffffff',
  statFontScale: 1.0,
  sublabelFontScale: 1.0,
  titleFontScale: 1.0,
  descriptionFontScale: 1.0,
  statFontWeight: 900,
  sublabelFontWeight: 500,
  titleFontWeight: 800,
  descriptionFontWeight: 400,
}

type TimingConfig = {
  introFrames: number
  countUpDuration: number
  fillStagger: number
  slideDuration: number
  holdAfterFill: number
  scrollDuration: number
  holdBetween: number
  tailFrames: number
}

export type SlideDirection = 'right' | 'left' | 'bottom' | 'fade' | 'right-sweep' | 'left-sweep' | 'block-sweep' | 'conveyor'
export type BouncePreset = 'none' | 'smooth' | 'subtle' | 'bouncy'
export type ShapeAnimation = 'none' | 'pulse' | 'spin' | 'float' | 'glow'
export type PageTransition = 'slide' | 'elastic' | 'blur'

export type AnimationConfig = {
  slideDirection: SlideDirection
  countUp: boolean
  bouncePreset: BouncePreset
  staggerFrames: number
  animSpeed: number
  showIntro: boolean
  countUpDuration?: number  // seconds; overrides natural timing when set
  sequential: boolean       // each card waits for previous card's full animation before entering
  shapeAnim: ShapeAnimation // continuous idle animation on the shape after entrance
  scrollSpeed: number       // multiplier for scroll transition + hold timing (1 = default, 2 = 2x faster)
  pageTransition?: PageTransition
}

export type IntroOutroMode = 'text' | 'media'
export type IntroOutroTemplate = 'minimal' | 'logo' | 'split' | 'gradient'
export type IntroOutroAnimation = 'zoom' | 'slide-up' | 'bounce' | 'fade'

export type IntroOutroConfig = {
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
}

export const DEFAULT_ANIMATION: AnimationConfig = {
  slideDirection: 'right',
  countUp: true,
  bouncePreset: 'subtle',
  staggerFrames: 90,
  animSpeed: 1.0,
  showIntro: false,
  sequential: true,
  shapeAnim: 'none',
  scrollSpeed: 1.0,
  pageTransition: 'slide',
}

const SPRING_CONFIGS: Record<BouncePreset, { damping: number; stiffness: number; mass: number } | null> = {
  none: null,
  smooth: null,
  subtle: { damping: 22, stiffness: 260, mass: 0.7 },
  bouncy: { damping: 7, stiffness: 100, mass: 1.0 },
}

// Default timing at 30fps — tweak these to change animation feel
const DEFAULT_TIMING: TimingConfig = {
  introFrames: 10,     // title intro
  countUpDuration: 45, // stat count-up
  fillStagger: 8,      // stagger between cards
  slideDuration: 25,   // card slide-in
  holdAfterFill: 45,   // hold after first page fills
  scrollDuration: 55,  // scroll transition
  holdBetween: 38,     // hold between scrolls
  tailFrames: 50,      // tail at end
}

export type ImageMode = 'inline' | 'fill'
export type TitlePosition = 'info' | 'stat'

export type StatsCardsProps = {
  rows: StatsCardRow[]
  theme: string
  title: string
  aspectRatio: string
  musicUrl?: string
  musicVolume?: number
  voiceoverUrl?: string
  voiceoverVolume?: number
  musicStartSec?: number
  musicEndSec?: number
  voiceoverStartSec?: number
  voiceoverEndSec?: number
  cardShape?: CardShape
  cardSize?: number
  shapeAreaScale?: number
  shapeScale?: number
  durationSecs?: number
  typography?: Partial<TypographyConfig>
  backgroundColor?: string
  backgroundImage?: string
  cardStatBg?: string
  cardInfoBg?: string
  animation?: Partial<AnimationConfig>
  introOutro?: Partial<IntroOutroConfig>
  shapeXOffset?: number
  shapeYOffset?: number
  shapeShadow?: ShapeShadow
  shadowSize?: number
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
  imageMode?: ImageMode
  layoutMode?: 'default' | 'vertical-stack' | 'portrait-stack'
  showStat?: boolean
  showSublabel?: boolean
  showTitle?: boolean
  showDescription?: boolean
  titlePosition?: TitlePosition
  infoPaddingScale?: number
  minInfoHeight?: number
  descPaddingScale?: number
  minDescHeight?: number
  titleSectionBg?: string
  descSectionBg?: string
  titleTextBg?: string
  descTextBg?: string
  titleTextBgPaddingV?: number
  titleTextBgPaddingH?: number
  descTextBgPaddingV?: number
  descTextBgPaddingH?: number
}

// ─── Font family map ──────────────────────────────────────────────────────────

const FONT_FAMILY_MAP: Record<FontFamily, string> = {
  system: 'system-ui, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Courier New", Courier, monospace',
  condensed: '"Arial Narrow", Arial, sans-serif',
  custom: 'system-ui, Arial, sans-serif',
}

function resolveFontFamily(typo: TypographyConfig): string {
  if (typo.fontFamily === 'custom' && typo.customFontFamily) return typo.customFontFamily
  return FONT_FAMILY_MAP[typo.fontFamily]
}

// ─── Theme ────────────────────────────────────────────────────────────────────

function resolveAccent(theme: string): string {
  if (/^#[0-9a-f]{6}$/i.test(theme)) return theme
  return getTheme(theme).accent
}

function hexLighten(hex: string, pct: number): string {
  const c = parseInt(hex.slice(1), 16)
  const r = Math.min(255, ((c >> 16) & 0xff) + Math.round(255 * pct))
  const g = Math.min(255, ((c >> 8) & 0xff) + Math.round(255 * pct))
  const b = Math.min(255, (c & 0xff) + Math.round(255 * pct))
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

// ─── Shape helpers ────────────────────────────────────────────────────────────

function hexPoints(r: number, cx: number, cy: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(' ')
}

function pentagonPoints(r: number, cx: number, cy: number) {
  return Array.from({ length: 5 }, (_, i) => {
    const angle = (2 * Math.PI / 5) * i - Math.PI / 2
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(' ')
}

function diamondPoints(r: number, cx: number, cy: number) {
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`
}

function starPoints(r: number, cx: number, cy: number) {
  const inner = r * 0.52
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const radius = i % 2 === 0 ? r : inner
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`
  }).join(' ')
}

function buildShadowFilter(gradId: string, shadow: ShapeShadow, accentColor: string, shadowSize = 1.0): React.ReactNode {
  const s = Math.max(0, shadowSize)
  if (shadow === 'none') return null
  if (shadow === 'lg')
    return <filter id={`${gradId}-sh`} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx={6 * s} dy={6 * s} stdDeviation="0" floodColor="#000" floodOpacity="0.9" /></filter>
  if (shadow === 'glow')
    return <filter id={`${gradId}-sh`} x="-80%" y="-80%" width="260%" height="260%"><feDropShadow dx="0" dy="0" stdDeviation={20 * s} floodColor={accentColor} floodOpacity="0.6" /></filter>
  // md
  return <filter id={`${gradId}-sh`} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy={8 * s} stdDeviation={16 * s} floodColor="#000" floodOpacity="0.7" /></filter>
}

function ShapeElement({
  shape,
  size,
  gradId,
  accentLight,
  shapeScale = 1.0,
  shadow = 'md',
}: {
  shape: CardShape
  size: number
  gradId: string
  accentLight: string
  shapeScale?: number
  shadow?: ShapeShadow
}) {
  const r = size * 0.46 * Math.max(0.3, Math.min(1.2, shapeScale))
  const cx = size / 2
  const cy = size / 2
  const fill = `url(#${gradId})`
  const filter = shadow !== 'none' ? `url(#${gradId}-sh)` : undefined
  const stroke = accentLight
  const strokeWidth = 2

  if (shape === 'circle') {
    return <circle cx={cx} cy={cy} r={r} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
  }
  if (shape === 'diamond') {
    return <polygon points={diamondPoints(r * 1.05, cx, cy)} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
  }
  if (shape === 'square') {
    const pad = size * 0.07
    const s = size - pad * 2
    return <rect x={pad} y={pad} width={s} height={s} rx={size * 0.1} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
  }
  if (shape === 'pentagon') {
    return <polygon points={pentagonPoints(r, cx, cy)} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
  }
  if (shape === 'star') {
    return <polygon points={starPoints(r, cx, cy)} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
  }
  return <polygon points={hexPoints(r, cx, cy)} fill={fill} filter={filter} stroke={stroke} strokeWidth={strokeWidth} />
}

// ─── Timing helpers ───────────────────────────────────────────────────────────

function scaleTimingFrom(base: TimingConfig, scale: number, showIntro: boolean): TimingConfig {
  return {
    introFrames: showIntro ? Math.max(1, Math.round(base.introFrames * scale)) : 0,
    countUpDuration: Math.max(1, Math.round(base.countUpDuration * scale)),
    fillStagger: Math.max(1, Math.round(base.fillStagger * scale)),
    slideDuration: Math.max(1, Math.round(base.slideDuration * scale)),
    holdAfterFill: Math.max(1, Math.round(base.holdAfterFill * scale)),
    scrollDuration: Math.max(1, Math.round(base.scrollDuration * scale)),
    holdBetween: Math.max(1, Math.round(base.holdBetween * scale)),
    tailFrames: Math.max(1, Math.round(base.tailFrames * scale)),
  }
}

// ─── Layout constants ─────────────────────────────────────────────────────────

const H_PAGE_SIZE = 4
const H_COLUMN_WIDTH = 480
const H_HEX_SECTION = 440
const H_HEX_SIZE = 310

const V_PAGE_SIZE = 1
const V_COLUMN_WIDTH = 1080
const V_HEX_SECTION = 1000
const V_HEX_SIZE = 480

// Vertical-stack layout constants (9:16 ranking cards)
const VS_CARD_H = 720
const VS_CARD_GAP = 20
const VS_PAGE_SIZE = 2
const VS_PAD_TOP = 80

// Portrait-stack layout constants (9:16 stacked info+image cards)
const PS_CARD_H = 418
const PS_CARD_GAP = 22
const PS_PAD_TOP = 44
const PS_PAD_H = 28
const PS_INNER_PAD = 14
const PS_PAGE_SIZE = 4
const PS_CARD_W = 1080 - 2 * PS_PAD_H

function getLayout(isVertical: boolean, cardSize = 1.0, shapeAreaScale = 1.0) {
  const s = Math.max(0.5, Math.min(1.5, cardSize))
  const sa = Math.max(0.3, Math.min(2.0, shapeAreaScale))
  return isVertical
    ? { pageSize: V_PAGE_SIZE, columnWidth: V_COLUMN_WIDTH, hexSection: Math.round(V_HEX_SECTION * s * sa), hexSize: Math.round(V_HEX_SIZE * s) }
    : { pageSize: H_PAGE_SIZE, columnWidth: H_COLUMN_WIDTH, hexSection: Math.round(H_HEX_SECTION * s * sa), hexSize: Math.round(H_HEX_SIZE * s) }
}

// How long a single card takes to fully animate (slide + longest content anim)
function cardDoneDuration(t: TimingConfig): number {
  const infoFadeDuration = Math.max(3, Math.round(15 * t.slideDuration / DEFAULT_TIMING.slideDuration))
  return t.slideDuration + Math.max(t.countUpDuration, infoFadeDuration)
}

function fillEndFn(numCards: number, pageSize: number, t: TimingConfig, sequential = false): number {
  const n = Math.min(numCards, pageSize)
  if (sequential && n > 1) {
    const gap = Math.max(cardDoneDuration(t), t.fillStagger)
    return (n - 1) * gap + t.slideDuration
  }
  return (n - 1) * t.fillStagger + t.slideDuration
}

function computeNaturalFrames(
  rows: { stat?: string }[],
  aspectRatio = '16:9',
  cardSize = 1.0,
  staggerFrames = 8,
  animSpeed = 1.0,
  showIntro = false,
  sequential = true,
  scrollSpeed = 1.0,
  layoutMode: 'default' | 'vertical-stack' | 'portrait-stack' = 'default',
  conveyor = false,
): number {
  const isVertical = aspectRatio === '9:16'
  const pageSize = conveyor ? 1 : (isVertical && layoutMode === 'portrait-stack') ? PS_PAGE_SIZE : (isVertical && layoutMode === 'vertical-stack') ? VS_PAGE_SIZE : getLayout(isVertical, cardSize).pageSize
  const numCards = rows.length
  if (numCards === 0) return 120
  const intro = showIntro ? Math.max(1, Math.round(DEFAULT_TIMING.introFrames * animSpeed)) : 0
  const slide = Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * animSpeed))
  const sp = Math.max(0.1, scrollSpeed)
  const t = {
    ...DEFAULT_TIMING,
    introFrames: intro,
    slideDuration: slide,
    fillStagger: Math.max(1, staggerFrames),
    scrollDuration: Math.max(1, Math.round(DEFAULT_TIMING.scrollDuration / sp)),
    holdAfterFill: Math.max(1, Math.round(DEFAULT_TIMING.holdAfterFill / sp)),
    holdBetween: Math.max(1, Math.round(DEFAULT_TIMING.holdBetween / sp)),
  }
  const fe = fillEndFn(numCards, pageSize, t, sequential)
  const numScrolls = Math.max(0, numCards - pageSize)
  const contentEnd = numScrolls === 0
    ? fe
    : fe + t.holdAfterFill + (numScrolls - 1) * (t.scrollDuration + t.holdBetween) + t.scrollDuration
  return t.introFrames + contentEnd + t.tailFrames
}

export function calcStatsCardsDuration(
  rows: { stat?: string }[],
  aspectRatio?: string,
  cardSize?: number,
  durationSecs?: number,
  staggerFrames?: number,
  animSpeed?: number,
  showIntro?: boolean,
  sequential?: boolean,
  scrollSpeed?: number,
  layoutMode?: 'default' | 'vertical-stack' | 'portrait-stack',
  customIntroFrames = 0,
  outroFrames = 0,
  conveyor = false,
): number {
  const base = (durationSecs && durationSecs > 0)
    ? Math.round(durationSecs * 30)
    : computeNaturalFrames(rows, aspectRatio, cardSize, staggerFrames, animSpeed, showIntro, sequential ?? true, scrollSpeed, layoutMode, conveyor)
  // Intro/outro are added on top of whatever content duration was set/computed above —
  // never scaled with it. A user's explicit durationSecs continues to mean "how long
  // the data content plays," exactly as before this feature existed.
  return base + customIntroFrames + outroFrames
}

export function calcNaturalDurationSecs(
  rows: { stat?: string }[],
  aspectRatio?: string,
  cardSize?: number,
  staggerFrames?: number,
  animSpeed?: number,
  showIntro?: boolean,
  sequential?: boolean,
  scrollSpeed?: number,
  layoutMode?: 'default' | 'vertical-stack' | 'portrait-stack',
  customIntroFrames = 0,
  outroFrames = 0,
  conveyor = false,
): number {
  const frames = computeNaturalFrames(rows, aspectRatio, cardSize, staggerFrames, animSpeed, showIntro, sequential ?? true, scrollSpeed, layoutMode, conveyor) + customIntroFrames + outroFrames
  return Math.round((frames / 30) * 10) / 10
}

export function calcCardEnterFrames(
  rows: { stat?: string }[],
  aspectRatio = '16:9',
  cardSize = 1.0,
  staggerFrames = 8,
  animSpeed = 1.0,
  showIntro = false,
  sequential = true,
  scrollSpeed = 1.0,
  layoutMode: 'default' | 'vertical-stack' | 'portrait-stack' = 'default',
  customIntroFrames = 0,
  durationSecs?: number,
  conveyor = false,
): number[] {
  const isVertical = aspectRatio === '9:16'
  const pageSize = conveyor ? 1 : (isVertical && layoutMode === 'portrait-stack') ? PS_PAGE_SIZE : (isVertical && layoutMode === 'vertical-stack') ? VS_PAGE_SIZE : getLayout(isVertical, cardSize).pageSize
  const numCards = rows.length
  if (numCards === 0) return []
  const intro = showIntro ? Math.max(1, Math.round(DEFAULT_TIMING.introFrames * animSpeed)) : 0
  const slide = Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * animSpeed))
  const sp = Math.max(0.1, scrollSpeed)
  const baseTiming = {
    ...DEFAULT_TIMING,
    introFrames: intro,
    slideDuration: slide,
    fillStagger: Math.max(1, staggerFrames),
    scrollDuration: Math.max(1, Math.round(DEFAULT_TIMING.scrollDuration / sp)),
    holdAfterFill: Math.max(1, Math.round(DEFAULT_TIMING.holdAfterFill / sp)),
    holdBetween: Math.max(1, Math.round(DEFAULT_TIMING.holdBetween / sp)),
  }
  // Mirrors the StatsCards render component: an explicit durationSecs longer
  // than the natural pacing stretches stagger/timing to fill it, instead of
  // finishing early and leaving a static held tail. Keeps this preview-only
  // calc (used for the editor's timeline markers) in sync with actual output.
  const naturalFrames = computeNaturalFrames(rows, aspectRatio, cardSize, staggerFrames, animSpeed, showIntro, sequential, scrollSpeed, layoutMode, conveyor)
  const targetFrames = durationSecs && durationSecs > 0 ? Math.round(durationSecs * 30) : naturalFrames
  const t = targetFrames === naturalFrames ? baseTiming : scaleTimingFrom(baseTiming, targetFrames / naturalFrames, showIntro)
  const fe = fillEndFn(numCards, pageSize, t, sequential)
  const frames = Array.from({ length: numCards }, (_, i) => cardEnterFrame(i, fe, pageSize, t, sequential))
  // Custom intro (this feature) sits before the legacy showIntro-based delay is even
  // considered — shift every card's entrance back by its fixed duration.
  return customIntroFrames > 0 ? frames.map(f => f + customIntroFrames) : frames
}

function cardEnterFrame(i: number, fe: number, pageSize: number, t: TimingConfig, sequential = false): number {
  if (i < pageSize) {
    if (sequential) return t.introFrames + i * Math.max(cardDoneDuration(t), t.fillStagger)
    return t.introFrames + i * t.fillStagger
  }
  const s = i - pageSize
  return t.introFrames + fe + t.holdAfterFill + s * (t.scrollDuration + t.holdBetween)
}

function computeStripX(frame: number, numScrolls: number, fe: number, columnWidth: number, t: TimingConfig, pageTransition: PageTransition = 'slide'): number {
  if (numScrolls === 0) return 0
  let x = 0
  for (let s = 0; s < numScrolls; s++) {
    const start = t.introFrames + fe + t.holdAfterFill + s * (t.scrollDuration + t.holdBetween)
    const end = start + t.scrollDuration
    if (frame >= end) {
      x = -(s + 1) * columnWidth
    } else if (frame >= start) {
      const easing = pageTransition === 'elastic'
        ? Easing.out(Easing.back(1.7))
        : Easing.inOut(Easing.cubic)
      x = interpolate(frame, [start, end], [-s * columnWidth, -(s + 1) * columnWidth], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing,
      })
      break
    } else {
      break
    }
  }
  return x
}

function computeStripBlur(frame: number, numScrolls: number, fe: number, t: TimingConfig, pageTransition: PageTransition = 'slide'): number {
  if (pageTransition !== 'blur') return 0
  for (let s = 0; s < numScrolls; s++) {
    const start = t.introFrames + fe + t.holdAfterFill + s * (t.scrollDuration + t.holdBetween)
    const end = start + t.scrollDuration
    if (frame >= start && frame < end) {
      const mid = start + t.scrollDuration / 2
      return frame < mid
        ? interpolate(frame, [start, mid], [0, 14], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        : interpolate(frame, [mid, end], [14, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    }
  }
  return 0
}

// ─── Count-up animation ───────────────────────────────────────────────────────

function animateStat(frame: number, stat: string, startFrame: number, t: TimingConfig): string {
  const match = stat.match(/^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/)
  if (!match) return stat
  const [, prefix, numStr, suffix] = match
  const target = parseFloat(numStr)
  const progress = interpolate(frame, [startFrame, startFrame + t.countUpDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0
  return prefix + (target * progress).toFixed(decimals) + suffix
}

// ─── Default placeholder SVG ─────────────────────────────────────────────────

function DefaultCardImage({ accentColor, size = 120 }: { accentColor: string; size?: number }) {
  const dim = size
  const accent = accentColor
  const dim2 = Math.round(dim * 0.13) // bar width
  const gap = Math.round(dim * 0.06)
  const cx = dim / 2

  // 5 bars of varying heights centered
  const heights = [0.38, 0.62, 0.82, 0.52, 0.28].map(h => Math.round(h * dim * 0.7))
  const totalW = heights.length * dim2 + (heights.length - 1) * gap
  const startX = cx - totalW / 2

  return (
    <svg
      width={dim}
      height={dim}
      viewBox={`0 0 ${dim} ${dim}`}
      style={{ opacity: 0.55 }}
    >
      <defs>
        <linearGradient id="dflt-bar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity="1" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.3" />
        </linearGradient>
      </defs>
      {heights.map((h, i) => {
        const x = startX + i * (dim2 + gap)
        const y = dim * 0.85 - h
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={dim2}
            height={h}
            rx={Math.round(dim2 * 0.35)}
            fill="url(#dflt-bar-grad)"
          />
        )
      })}
      {/* baseline */}
      <rect x={startX - gap} y={Math.round(dim * 0.86)} width={totalW + gap * 2} height={Math.round(dim * 0.025)} rx={Math.round(dim * 0.012)} fill={accent} opacity={0.25} />
    </svg>
  )
}

// ─── Components ───────────────────────────────────────────────────────────────

// Ratio (of hex `size`) for a stat string's font size, by non-space char count. Exported
// as a pure lookup so callers can compute one shared ratio across a row of cards instead
// of each card sizing off its own text — a row mixing "150 Million" (10 chars) and
// "90,000" (6 chars) would otherwise render wildly different font sizes side by side.
function statFontRatio(stat: string): number {
  const rawLen = stat.replace(/\s/g, '').length
  return (
    rawLen <= 2 ? 0.46 :
    rawLen === 3 ? 0.36 :
    rawLen === 4 ? 0.28 :
    rawLen === 5 ? 0.24 :
    rawLen === 6 ? 0.20 :
    rawLen <= 8 ? 0.17 :
    rawLen <= 10 ? 0.135 :
    rawLen <= 12 ? 0.11 :
    rawLen <= 15 ? 0.09 :
    0.075
  )
}

function HexStat({
  stat,
  sublabel,
  size,
  scale,
  accentColor,
  gradId,
  shape = 'hex',
  shapeScale = 1.0,
  typo,
  statFontSizeRatio,
  shapeAnim = 'none',
  idleStartFrame = 0,
  shadow = 'md',
  shadowSize = 1.0,
  showStat = true,
  showSublabel = true,
}: {
  stat: string
  sublabel: string
  size: number
  scale: number
  accentColor: string
  gradId: string
  shape?: CardShape
  shapeScale?: number
  typo: TypographyConfig
  shapeAnim?: ShapeAnimation
  idleStartFrame?: number
  shadow?: ShapeShadow
  shadowSize?: number
  showStat?: boolean
  showSublabel?: boolean
  // Shared ratio computed once across a whole row of cards (see statFontRatio above) —
  // falls back to this card's own text when not given, for callers that render a lone card.
  statFontSizeRatio?: number
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const idleT = Math.max(0, frame - idleStartFrame)

  // Idle animation — applied to SVG (pulse/spin/glow) or outer container (float)
  const svgIdleStyle: React.CSSProperties = (() => {
    if (shapeAnim === 'pulse') {
      const s = 1 + 0.07 * Math.sin((idleT / fps) * Math.PI * 2 * 0.5)
      return { transform: `scale(${s})`, transformOrigin: '50% 50%', transformBox: 'fill-box' as const }
    }
    if (shapeAnim === 'spin') {
      const deg = (idleT * 0.4) % 360
      return { transform: `rotate(${deg}deg)`, transformOrigin: '50% 50%', transformBox: 'fill-box' as const }
    }
    if (shapeAnim === 'glow') {
      const intensity = 0.5 + 0.5 * Math.sin((idleT / fps) * Math.PI * 2 * 0.4)
      const blur = Math.round(10 + intensity * 24)
      return { filter: `drop-shadow(0 0 ${blur}px ${accentColor}cc)` }
    }
    return {}
  })()

  const floatY = shapeAnim === 'float'
    ? Math.sin((idleT / fps) * Math.PI * 2 * 0.4) * 10
    : 0

  const accentLight = hexLighten(accentColor, 0.22)
  const baseStatFontSize = size * (statFontSizeRatio ?? statFontRatio(stat))
  const shapeFontScale = shape === 'star' ? 0.62 : shape === 'diamond' ? 0.78 : 1.0
  const statFontSize = baseStatFontSize * typo.statFontScale * shapeFontScale
  const sublabelFontSize = size * 0.088 * typo.sublabelFontScale * (shape === 'star' ? 0.78 : 1.0)
  const fontFamilyStr = resolveFontFamily(typo)

  return (
    <div style={{ width: size, height: size, position: 'relative', transform: `scale(${scale}) translateY(${floatY}px)`, transformOrigin: 'center' }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible', ...svgIdleStyle }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hexLighten(accentColor, 0.22)} />
            <stop offset="100%" stopColor={accentColor} />
          </linearGradient>
          {buildShadowFilter(gradId, shadow, accentColor, shadowSize)}
        </defs>
        <ShapeElement shape={shape} size={size} gradId={gradId} accentLight={accentLight} shapeScale={shapeScale} shadow={shadow} />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: shape === 'star' ? '30% 26%' : shape === 'diamond' ? '24% 22%' : '12% 4%',
        gap: 4,
      }}>
        {showStat && (
          <span style={{
            color: typo.statColor,
            fontSize: statFontSize,
            fontWeight: typo.statFontWeight,
            lineHeight: 1.0,
            letterSpacing: '-0.02em',
            fontFamily: fontFamilyStr,
          }}>
            {stat}
          </span>
        )}
        {showSublabel && (
          <span style={{
            color: typo.sublabelColor,
            fontSize: sublabelFontSize,
            fontWeight: typo.sublabelFontWeight,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            lineHeight: 1.25,
            wordBreak: 'break-word',
            fontFamily: fontFamilyStr,
          }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  )
}

function TitleIntro({
  title,
  accentColor,
  timing,
}: {
  title: string
  accentColor: string
  timing: TimingConfig
}) {
  const frame = useCurrentFrame()
  const accentLight = hexLighten(accentColor, 0.3)
  const half = Math.floor((timing.introFrames - 1) / 2)
  const fadeIn = Math.min(Math.max(1, Math.round(12 * timing.introFrames / DEFAULT_TIMING.introFrames)), half)
  const scaleIn = Math.min(Math.max(1, Math.round(14 * timing.introFrames / DEFAULT_TIMING.introFrames)), timing.introFrames - 1)
  const rawFadeOut = Math.max(1, Math.round(10 * timing.introFrames / DEFAULT_TIMING.introFrames))
  const fadeOutStart = Math.min(Math.max(fadeIn + 1, timing.introFrames - rawFadeOut), timing.introFrames - 1)

  const opacity = interpolate(frame, [0, fadeIn, fadeOutStart, timing.introFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const scale = interpolate(frame, [0, scaleIn], [0.92, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })

  return (
    <AbsoluteFill style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 20,
      opacity,
      pointerEvents: 'none',
    }}>
      <div style={{
        width: 64,
        height: 4,
        background: `linear-gradient(90deg, ${accentColor}, ${accentLight})`,
        borderRadius: 2,
        transform: `scale(${scale})`,
        transformOrigin: 'center',
      }} />
      <div style={{
        fontSize: 96,
        fontWeight: 900,
        color: '#ffffff',
        letterSpacing: '-0.03em',
        lineHeight: 1.1,
        textAlign: 'center',
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        maxWidth: '80%',
        textShadow: '0 4px 40px rgba(0,0,0,0.8)',
      }}>
        {title}
      </div>
    </AbsoluteFill>
  )
}

// Custom intro/outro title card (this feature) — unlike TitleIntro above (an overlay
// on top of not-yet-entered cards), this owns a full opaque background of its own since
// it's meant to fully replace the view for its active window, at either end of the video.
type IntroOutroCardProps = {
  titleText: string
  subtitleText: string
  backgroundColor: string
  accentColor: string
  logoUrl?: string | null
  titleColor?: string
  subtitleColor?: string
  titleSize?: number
  subtitleSize?: number
  animation?: IntroOutroAnimation
  startFrame: number
  durationFrames: number
}

// Fade-in/fade-out envelope shared by all four intro/outro templates below — keeps
// each template focused on its own layout/motion instead of re-deriving this.
function useIntroOutroEnvelope(startFrame: number, durationFrames: number) {
  const frame = useCurrentFrame()
  const local = frame - startFrame
  const active = local >= 0 && local < durationFrames
  const fade = Math.min(15, Math.floor(durationFrames / 3))
  const opacity = interpolate(
    local,
    [0, fade, Math.max(fade, durationFrames - fade), durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  )
  const scale = interpolate(local, [0, fade], [0.94, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })
  return { local, active, opacity, scale }
}

const TEXT_ENTER_FRAMES = 18

// Entrance transform for title/subtitle text, driven by the user-selectable animation
// pick — independent from each template's own background/chrome motion (ring pulse,
// panel slide, etc), which stays hardcoded per template.
function textEnterTransform(local: number, fps: number, animation: IntroOutroAnimation | undefined, delayFrames = 0): string {
  const t = local - delayFrames
  switch (animation) {
    case 'slide-up': {
      const y = interpolate(t, [0, TEXT_ENTER_FRAMES], [46, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      return `translateY(${y}px)`
    }
    case 'bounce': {
      const s = spring({ frame: Math.max(0, t), fps, config: { damping: 8, stiffness: 120, mass: 0.7 }, from: 0.4, to: 1 })
      return `scale(${s})`
    }
    case 'fade':
      return 'none'
    case 'zoom':
    default: {
      const s = interpolate(t, [0, TEXT_ENTER_FRAMES], [0.7, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      return `scale(${s})`
    }
  }
}

// Entrance transform for the Logo template's badge circle — was previously a hardcoded
// spring ignoring the animation pick entirely; now follows the same animation param as
// the text so switching animations actually changes what the logo does.
function badgeEnterTransform(local: number, fps: number, animation: IntroOutroAnimation | undefined): string {
  switch (animation) {
    case 'slide-up': {
      const y = interpolate(local, [0, TEXT_ENTER_FRAMES], [40, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
      return `translateY(${y}px)`
    }
    case 'fade':
      return 'none'
    case 'bounce': {
      const s = spring({ frame: Math.max(0, local), fps, config: { damping: 8, stiffness: 120, mass: 0.7 }, from: 0.4, to: 1 })
      return `scale(${s})`
    }
    case 'zoom':
    default: {
      const s = spring({ frame: Math.max(0, local), fps, config: { damping: 12, stiffness: 140, mass: 0.6 }, from: 0.6, to: 1 })
      return `scale(${s})`
    }
  }
}

function IntroOutroMinimal({ titleText, subtitleText, backgroundColor, accentColor, titleColor, subtitleColor, titleSize, subtitleSize, animation, startFrame, durationFrames }: IntroOutroCardProps) {
  const { local, active, opacity, scale } = useIntroOutroEnvelope(startFrame, durationFrames)
  const { fps } = useVideoConfig()
  if (!active) return null
  const accentLight = hexLighten(accentColor, 0.3)
  const titleT = textEnterTransform(local, fps, animation)
  const subtitleT = textEnterTransform(local, fps, animation, 6)

  return (
    <AbsoluteFill style={{
      background: backgroundColor,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 20,
      opacity,
      pointerEvents: 'none',
    }}>
      <div style={{
        width: 64,
        height: 4,
        background: `linear-gradient(90deg, ${accentColor}, ${accentLight})`,
        borderRadius: 2,
        transform: `scale(${scale})`,
        transformOrigin: 'center',
      }} />
      {titleText && (
        <div style={{
          fontSize: 96 * (titleSize ?? 1),
          fontWeight: 900,
          color: titleColor || '#ffffff',
          letterSpacing: '-0.03em',
          lineHeight: 1.1,
          textAlign: 'center',
          transform: titleT,
          transformOrigin: 'center',
          maxWidth: '80%',
          textShadow: '0 4px 40px rgba(0,0,0,0.8)',
        }}>
          {titleText}
        </div>
      )}
      {subtitleText && (
        <div style={{
          fontSize: 36 * (subtitleSize ?? 1),
          fontWeight: 500,
          color: subtitleColor || '#d4d4d4',
          letterSpacing: '0.02em',
          textAlign: 'center',
          transform: subtitleT,
          transformOrigin: 'center',
          maxWidth: '70%',
        }}>
          {subtitleText}
        </div>
      )}
    </AbsoluteFill>
  )
}

// Centered logo (or monogram fallback from the title's first letter) inside a pulsing
// ring — reads as a channel/brand stamp. Good for intro branding and outro sign-offs.
function IntroOutroLogo({ titleText, subtitleText, backgroundColor, accentColor, logoUrl, titleColor, subtitleColor, titleSize, subtitleSize, animation, startFrame, durationFrames }: IntroOutroCardProps) {
  const { local, active, opacity } = useIntroOutroEnvelope(startFrame, durationFrames)
  const { fps } = useVideoConfig()
  if (!active) return null
  const accentLight = hexLighten(accentColor, 0.3)

  const badgeT = badgeEnterTransform(local, fps, animation)
  const ringScale = interpolate(local, [0, 40], [1, 1.35], { extrapolateRight: 'clamp' })
  const ringOpacity = interpolate(local, [0, 10, 40], [0, 0.5, 0], { extrapolateRight: 'clamp' })
  const titleT = textEnterTransform(local, fps, animation, 4)
  const subtitleT = textEnterTransform(local, fps, animation, 10)
  const monogram = titleText.trim().charAt(0).toUpperCase() || '•'

  return (
    <AbsoluteFill style={{
      background: backgroundColor,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 28,
      opacity,
      pointerEvents: 'none',
    }}>
      <div style={{ position: 'relative', width: 168, height: 168, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          border: `2px solid ${accentColor}`,
          transform: `scale(${ringScale})`,
          opacity: ringOpacity,
        }} />
        <div style={{
          width: 152,
          height: 152,
          borderRadius: '50%',
          background: logoUrl ? '#ffffff' : `linear-gradient(135deg, ${accentColor}, ${accentLight})`,
          boxShadow: `0 0 60px ${accentColor}66`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          transform: badgeT,
        }}>
          {logoUrl ? (
            <Img src={logoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: 72, fontWeight: 900, color: '#ffffff' }}>{monogram}</span>
          )}
        </div>
      </div>
      {titleText && (
        <div style={{
          fontSize: 56 * (titleSize ?? 1),
          fontWeight: 800,
          color: titleColor || '#ffffff',
          letterSpacing: '-0.01em',
          textAlign: 'center',
          maxWidth: '80%',
          transform: titleT,
        }}>
          {titleText}
        </div>
      )}
      {subtitleText && (
        <div style={{
          fontSize: 28 * (subtitleSize ?? 1),
          fontWeight: 500,
          color: subtitleColor || '#d4d4d4',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          textAlign: 'center',
          maxWidth: '70%',
          transform: subtitleT,
        }}>
          {subtitleText}
        </div>
      )}
    </AbsoluteFill>
  )
}

// Accent-colored panel slides in from the left, text slides in from the right — a
// bolder, more editorial two-block look.
function IntroOutroSplit({ titleText, subtitleText, backgroundColor, accentColor, titleColor, subtitleColor, titleSize, subtitleSize, animation, startFrame, durationFrames }: IntroOutroCardProps) {
  const { local, active, opacity } = useIntroOutroEnvelope(startFrame, durationFrames)
  const { fps } = useVideoConfig()
  if (!active) return null
  const accentLight = hexLighten(accentColor, 0.3)

  const panelWidth = spring({ frame: local, fps, config: { damping: 18, stiffness: 120, mass: 0.8 }, from: 0, to: 38 })
  const titleT = textEnterTransform(local, fps, animation, 4)
  const subtitleT = textEnterTransform(local, fps, animation, 10)

  return (
    <AbsoluteFill style={{ background: backgroundColor, opacity, pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, bottom: 0,
        width: `${panelWidth}%`,
        background: `linear-gradient(160deg, ${accentColor}, ${accentLight})`,
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center',
        paddingLeft: '44%', paddingRight: '6%', gap: 16,
      }}>
        {titleText && (
          <div style={{
            fontSize: 84 * (titleSize ?? 1),
            fontWeight: 900,
            color: titleColor || '#ffffff',
            letterSpacing: '-0.03em',
            lineHeight: 1.05,
            textShadow: '0 4px 40px rgba(0,0,0,0.8)',
            transform: titleT,
          }}>
            {titleText}
          </div>
        )}
        {subtitleText && (
          <div style={{
            fontSize: 32 * (subtitleSize ?? 1),
            fontWeight: 500,
            color: subtitleColor || '#d4d4d4',
            letterSpacing: '0.02em',
            transform: subtitleT,
          }}>
            {subtitleText}
          </div>
        )}
      </div>
    </AbsoluteFill>
  )
}

// Full-bleed pulsing radial glow behind big centered text, plus a faint drifting dot
// grid — reads as a punchy "Thanks for watching" sign-off but works for intros too.
function IntroOutroGradient({ titleText, subtitleText, backgroundColor, accentColor, titleColor, subtitleColor, titleSize, subtitleSize, animation, startFrame, durationFrames }: IntroOutroCardProps) {
  const { local, active, opacity } = useIntroOutroEnvelope(startFrame, durationFrames)
  const { fps } = useVideoConfig()
  if (!active) return null
  const accentLight = hexLighten(accentColor, 0.4)
  const titleT = textEnterTransform(local, fps, animation)
  const subtitleT = textEnterTransform(local, fps, animation, 6)

  const pulse = 0.85 + 0.15 * Math.sin(local / 18)
  const dotShift = (local * 0.6) % 48

  return (
    <AbsoluteFill style={{ background: backgroundColor, opacity, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: '-20%',
        background: `radial-gradient(circle at 50% 50%, ${accentColor}55, transparent 60%)`,
        transform: `scale(${pulse})`,
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `radial-gradient(${accentLight}33 1.5px, transparent 1.5px)`,
        backgroundSize: '48px 48px',
        backgroundPosition: `${dotShift}px ${dotShift}px`,
      }} />
      <AbsoluteFill style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18,
      }}>
        {titleText && (
          <div style={{
            fontSize: 104 * (titleSize ?? 1),
            fontWeight: 900,
            color: titleColor || '#ffffff',
            letterSpacing: '-0.03em',
            lineHeight: 1.05,
            textAlign: 'center',
            maxWidth: '85%',
            textShadow: `0 0 80px ${accentColor}aa`,
            transform: titleT,
            transformOrigin: 'center',
          }}>
            {titleText}
          </div>
        )}
        {subtitleText && (
          <div style={{
            fontSize: 34 * (subtitleSize ?? 1),
            fontWeight: 500,
            color: subtitleColor || accentLight,
            letterSpacing: '0.04em',
            textAlign: 'center',
            maxWidth: '70%',
            transform: subtitleT,
            transformOrigin: 'center',
          }}>
            {subtitleText}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

const INTRO_OUTRO_TEMPLATES: Record<IntroOutroTemplate, React.FC<IntroOutroCardProps>> = {
  minimal: IntroOutroMinimal,
  logo: IntroOutroLogo,
  split: IntroOutroSplit,
  gradient: IntroOutroGradient,
}

function IntroOutroCard(props: IntroOutroCardProps & { template?: IntroOutroTemplate }) {
  const Template = INTRO_OUTRO_TEMPLATES[props.template ?? 'minimal']
  return <Template {...props} />
}

function StatsCardsContent({
  rows,
  accentColor,
  isVertical,
  cardShape,
  cardSize,
  shapeAreaScale,
  shapeScale,
  timing,
  typo,
  backgroundColor,
  backgroundImage,
  cardStatBg,
  cardInfoBg,
  anim,
  shapeXOffset = 0,
  shapeYOffset = 0,
  shapeShadow = 'md',
  shadowSize = 1.0,
  cardPaddingTop = 0,
  cardPaddingRight = 0,
  cardPaddingBottom = 0,
  cardPaddingLeft = 0,
  imageMode = 'inline',
  showStat = true,
  showSublabel = true,
  showTitle = true,
  showDescription = true,
  titlePosition = 'info',
  infoPaddingScale = 1.0,
  minInfoHeight = 0,
  descPaddingScale = 1.0,
  minDescHeight = 0,
  titleSectionBg,
  descSectionBg,
  titleTextBg,
  descTextBg,
  titleTextBgPaddingV,
  titleTextBgPaddingH,
  descTextBgPaddingV,
  descTextBgPaddingH,
}: {
  rows: StatsCardRow[]
  accentColor: string
  title: string
  isVertical: boolean
  cardShape: CardShape
  cardSize: number
  shapeAreaScale: number
  shapeScale: number
  timing: TimingConfig
  typo: TypographyConfig
  backgroundColor?: string
  backgroundImage?: string
  cardStatBg?: string
  cardInfoBg?: string
  anim: AnimationConfig
  shapeXOffset?: number
  shapeYOffset?: number
  shapeShadow?: ShapeShadow
  shadowSize?: number
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
  imageMode?: ImageMode
  showStat?: boolean
  showSublabel?: boolean
  showTitle?: boolean
  showDescription?: boolean
  titlePosition?: TitlePosition
  infoPaddingScale?: number
  minInfoHeight?: number
  descPaddingScale?: number
  minDescHeight?: number
  titleSectionBg?: string
  descSectionBg?: string
  titleTextBg?: string
  descTextBg?: string
  titleTextBgPaddingV?: number
  titleTextBgPaddingH?: number
  descTextBgPaddingV?: number
  descTextBgPaddingH?: number
}) {
  const frame = useCurrentFrame()
  const { fps, width } = useVideoConfig()
  const fontFamilyStr = resolveFontFamily(typo)
  const infoFadeDuration = Math.max(3, Math.round(15 * timing.slideDuration / DEFAULT_TIMING.slideDuration))

  const { pageSize, columnWidth, hexSection, hexSize } = getLayout(isVertical, cardSize, shapeAreaScale)
  const allRows = rows
  const numCards = allRows.length

  // One shared ratio for every card's stat text, sized to the longest stat in the
  // dataset — otherwise a short number ("90,000") renders visibly bigger than a longer
  // one ("150 Million") right next to it in the same row.
  const sharedStatFontRatio = Math.min(...allRows.map(r => statFontRatio(r.stat)))

  // Auto-align title/description band heights across all cards: without this,
  // a short title ("Golf Ball Diver") gets a shorter band than a wrapped
  // 2-line title next to it, breaking the grid. Estimate wrapped line count
  // per card from character count vs. available column width, take the max
  // across the whole dataset, and use that as a uniform floor — explicit
  // minInfoHeight/minDescHeight props still win if set higher.
  const estimateLines = (text: string, fontSize: number, avgCharWidthRatio: number, maxWidth: number) => {
    if (!text) return 0
    const charsPerLine = Math.max(1, Math.floor(maxWidth / (fontSize * avgCharWidthRatio)))
    return Math.max(1, Math.ceil(text.length / charsPerLine))
  }
  const titleFontSize = (isVertical ? 72 : 52) * typo.titleFontScale
  const titlePaddingV = (isVertical ? 28 : 16) * infoPaddingScale
  const autoTitleLines = titlePosition !== 'stat' && showTitle
    ? Math.max(1, ...allRows.map((r) => estimateLines(r.title, titleFontSize, 0.58, columnWidth)))
    : 0
  const autoTitleHeight = autoTitleLines > 0 ? Math.round(autoTitleLines * titleFontSize * 1.15) + titlePaddingV * 2 : 0

  const descFontSize = (isVertical ? 38 : 24) * typo.descriptionFontScale
  const descPaddingV = (isVertical ? 24 : 14) * descPaddingScale
  const autoDescLines = titlePosition !== 'stat' && showDescription
    ? Math.max(1, ...allRows.map((r) => estimateLines(r.description ?? '', descFontSize, 0.52, columnWidth)))
    : 0
  const autoDescHeight = autoDescLines > 0 ? Math.round(autoDescLines * descFontSize * 1.6) + descPaddingV * 2 : 0
  // Conveyor: force a page size of 1 so the strip's existing pagination-scroll
  // math (normally only kicking in once cards overflow the visible page) shifts
  // after every single card instead — the same mechanism, just triggered from
  // card #1 onward. `conveyorBaseX` then re-anchors that shift so the newest
  // card lands at the frame's right edge (default pagination anchors left).
  const isConveyor = anim.slideDirection === 'conveyor'
  const effPageSize = isConveyor ? 1 : pageSize
  const numScrolls = Math.max(0, numCards - effPageSize)
  const sequential = anim.sequential ?? true
  const pageTrans: PageTransition = anim.pageTransition ?? 'slide'
  const fe = fillEndFn(numCards, effPageSize, timing, sequential)
  const conveyorBaseX = isConveyor ? width - columnWidth : 0
  const stripX = computeStripX(frame, numScrolls, fe, columnWidth, timing, pageTrans) + conveyorBaseX
  const stripBlur = computeStripBlur(frame, numScrolls, fe, timing, pageTrans)

  // Whole-row entrance: instead of each card sliding in on its own, the entire
  // strip (already laid out in its final relative positions) flies in as one
  // block from off-screen right, timed off the first card's own enter window.
  const groupEnterFrame = cardEnterFrame(0, fe, effPageSize, timing, sequential)
  const groupSlideProgress = interpolate(frame, [groupEnterFrame, groupEnterFrame + timing.slideDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })
  const groupOffsetPx = anim.slideDirection === 'block-sweep' ? (1 - groupSlideProgress) * width : 0

  const bgColor = backgroundColor ?? '#050505'

  return (
    <AbsoluteFill style={{ background: bgColor, fontFamily: fontFamilyStr, overflow: 'hidden' }}>
      {typo.fontFamily === 'custom' && typo.customFontImportUrl && (
        <style>{`@import url('${typo.customFontImportUrl}');`}</style>
      )}
      {backgroundImage && (
        <AbsoluteFill>
          <Img
            src={backgroundImage}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35 }}
          />
        </AbsoluteFill>
      )}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        height: '100%',
        width: numCards * columnWidth,
        display: 'flex',
        transform: `translateX(${stripX + groupOffsetPx}px)`,
        filter: stripBlur > 0 ? `blur(${stripBlur}px)` : undefined,
      }}>
        {allRows.map((row, i) => {
          const enterFrame = cardEnterFrame(i, fe, effPageSize, timing, sequential)

          const slideProgress = interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })
          const cardTransform =
            anim.slideDirection === 'block-sweep' || anim.slideDirection === 'conveyor' ? 'none' :
            anim.slideDirection === 'right' ? `translateX(${(1 - slideProgress) * 100}%)` :
            anim.slideDirection === 'right-sweep' ? `translateX(${(1 - slideProgress) * width}px)` :
            anim.slideDirection === 'left-sweep' ? `translateX(${-(1 - slideProgress) * width}px)` :
            anim.slideDirection === 'left'  ? `translateX(${-(1 - slideProgress) * 100}%)` :
            anim.slideDirection === 'bottom' ? `translateY(${(1 - slideProgress) * 100}%)` :
            'none'
          const cardOpacity = anim.slideDirection === 'block-sweep'
            ? interpolate(frame, [groupEnterFrame, groupEnterFrame + Math.min(6, timing.slideDuration)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            : anim.slideDirection === 'fade'
            ? interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            : interpolate(frame, [enterFrame, enterFrame + Math.min(6, timing.slideDuration)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

          const springCfg = SPRING_CONFIGS[anim.bouncePreset]
          const shapeFrame = frame - (enterFrame + timing.slideDuration)
          const hexScale = springCfg
            ? spring({ frame: shapeFrame, fps, config: springCfg })
            : anim.bouncePreset === 'smooth'
              ? interpolate(shapeFrame, [0, 12], [0.6, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
              : 1

          const displayStat = anim.countUp
            ? animateStat(frame, row.stat, enterFrame + timing.slideDuration, timing)
            : row.stat

          const infoOpacity = interpolate(
            frame,
            [enterFrame + timing.slideDuration, enterFrame + timing.slideDuration + infoFadeDuration],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )

          const hasDivider = !isVertical && i < numCards - 1

          const rowHasLayoutOverride = row.cardSize !== undefined || row.shapeAreaScale !== undefined
          const rowLayout = rowHasLayoutOverride
            ? getLayout(isVertical, row.cardSize ?? cardSize, row.shapeAreaScale ?? shapeAreaScale)
            : { hexSection, hexSize }

          const rowShapeScale = row.shapeScale ?? shapeScale
          const rowTitleSectionBg = row.titleSectionBg ?? titleSectionBg
          const rowInfoPaddingScale = row.infoPaddingScale ?? infoPaddingScale
          const rowMinInfoHeight = row.minInfoHeight ?? minInfoHeight
          const rowDescSectionBg = row.descSectionBg ?? descSectionBg
          const rowDescPaddingScale = row.descPaddingScale ?? descPaddingScale
          const rowMinDescHeight = row.minDescHeight ?? minDescHeight
          const rowTitleTextBg = row.titleTextBg ?? titleTextBg
          const rowTitleTextBgPaddingV = row.titleTextBgPaddingV ?? titleTextBgPaddingV
          const rowTitleTextBgPaddingH = row.titleTextBgPaddingH ?? titleTextBgPaddingH
          const rowDescTextBg = row.descTextBg ?? descTextBg
          const rowDescTextBgPaddingV = row.descTextBgPaddingV ?? descTextBgPaddingV
          const rowDescTextBgPaddingH = row.descTextBgPaddingH ?? descTextBgPaddingH

          const sweepMidFlight = (anim.slideDirection === 'right-sweep' || anim.slideDirection === 'left-sweep') && slideProgress < 1

          return (
            <div key={i} style={{ width: columnWidth, height: '100%', flexShrink: 0, overflow: sweepMidFlight ? 'visible' : 'hidden', display: 'flex', alignItems: 'stretch', justifyContent: 'center', boxSizing: 'border-box', paddingTop: row.cardPaddingTop ?? cardPaddingTop, paddingRight: row.cardPaddingRight ?? cardPaddingRight, paddingBottom: row.cardPaddingBottom ?? cardPaddingBottom, paddingLeft: row.cardPaddingLeft ?? cardPaddingLeft }}>
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transform: cardTransform,
                opacity: cardOpacity,
              }}>
                {/* Stat shape section */}
                <div style={{
                  height: rowLayout.hexSection,
                  flexShrink: 0,
                  background: (row.statBg ?? cardStatBg) ? (row.statBg ?? cardStatBg) : 'linear-gradient(180deg, #141414 0%, #080808 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: titlePosition === 'stat' ? 'flex-start' : 'center',
                  borderRight: hasDivider ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  overflow: 'visible',
                }}>
                  <div style={{
                    flex: titlePosition === 'stat' ? 1 : undefined,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: `translate(${shapeXOffset}px, ${shapeYOffset}px)`,
                  }}>
                    <HexStat
                      stat={displayStat}
                      sublabel={row.sublabel}
                      size={rowLayout.hexSize}
                      scale={hexScale}
                      accentColor={row.accentColor ?? accentColor}
                      gradId={`hg-${i}`}
                      shape={row.shape ?? cardShape}
                      shapeScale={rowShapeScale}
                      typo={typo}
                      shapeAnim={anim.shapeAnim ?? 'none'}
                      idleStartFrame={enterFrame + timing.slideDuration}
                      shadow={row.shadow ?? shapeShadow}
                      shadowSize={row.shadowSize ?? shadowSize}
                      showStat={row.showStat ?? showStat}
                      showSublabel={row.showSublabel ?? showSublabel}
                      statFontSizeRatio={sharedStatFontRatio}
                    />
                  </div>
                  {titlePosition === 'stat' && (row.showTitle ?? showTitle) && (
                    <div style={{
                      width: '100%',
                      flexShrink: 0,
                      background: rowTitleSectionBg ?? '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingTop: isVertical ? Math.round(20 * rowInfoPaddingScale) : Math.round(12 * rowInfoPaddingScale),
                      paddingBottom: isVertical ? Math.round(20 * rowInfoPaddingScale) : Math.round(12 * rowInfoPaddingScale),
                      opacity: infoOpacity,
                    }}>
                      <div style={{
                        fontSize: (isVertical ? 56 : 36) * typo.titleFontScale,
                        fontWeight: typo.titleFontWeight,
                        color: rowTitleSectionBg ? typo.titleColor : '#111111',
                        lineHeight: 1.2,
                        fontFamily: fontFamilyStr,
                        width: '100%',
                        boxSizing: 'border-box' as const,
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        ...(rowTitleTextBg ? { background: rowTitleTextBg, padding: `${rowTitleTextBgPaddingV ?? 2}px ${rowTitleTextBgPaddingH ?? 10}px`, borderRadius: 4 } : {}),
                      }}>
                        {row.title}
                      </div>
                    </div>
                  )}
                  {titlePosition === 'stat' && (row.showDescription ?? showDescription) && row.description && (
                    <div style={{
                      width: '100%',
                      flexShrink: 0,
                      background: rowDescSectionBg ?? hexLighten(row.accentColor ?? accentColor, 0.12),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingTop: isVertical ? Math.round(16 * rowDescPaddingScale) : Math.round(10 * rowDescPaddingScale),
                      paddingBottom: isVertical ? Math.round(16 * rowDescPaddingScale) : Math.round(10 * rowDescPaddingScale),
                      minHeight: rowMinDescHeight > 0 ? rowMinDescHeight : undefined,
                      opacity: infoOpacity,
                    }}>
                      <div style={{
                        fontSize: (isVertical ? 32 : 20) * typo.descriptionFontScale,
                        fontWeight: typo.descriptionFontWeight,
                        color: typo.descriptionColor,
                        lineHeight: 1.5,
                        fontFamily: fontFamilyStr,
                        width: '100%',
                        boxSizing: 'border-box' as const,
                        textAlign: 'center',
                        ...(rowDescTextBg ? { background: rowDescTextBg, padding: `${rowDescTextBgPaddingV ?? 2}px ${rowDescTextBgPaddingH ?? 10}px`, borderRadius: 4 } : {}),
                      }}>
                        {row.description}
                      </div>
                    </div>
                  )}
                </div>

                {/* Accent separator */}
                {titlePosition !== 'stat' && <div style={{
                  height: 3,
                  flexShrink: 0,
                  background: `linear-gradient(90deg, transparent, ${row.accentColor ?? accentColor}, ${hexLighten(row.accentColor ?? accentColor, 0.22)}, transparent)`,
                  opacity: infoOpacity,
                }} />}

                {/* Info section */}
                {(imageMode === 'fill' && row.imageUrl) ? (
                  // Fill layout: compact title band + image fills remaining space
                  <div style={{
                    flex: 1,
                    minHeight: rowMinInfoHeight > 0 ? rowMinInfoHeight : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    borderRight: hasDivider ? '1px solid rgba(255,255,255,0.06)' : 'none',
                    opacity: infoOpacity,
                  }}>
                    {((row.showTitle ?? showTitle) || (row.showDescription ?? showDescription)) && (
                      <div style={{
                        background: (row.infoBg ?? cardInfoBg) ? (row.infoBg ?? cardInfoBg) : 'linear-gradient(180deg, #111111 0%, #0a0a0a 100%)',
                        padding: isVertical ? `${Math.round(24 * rowInfoPaddingScale)}px 0` : `${Math.round(14 * rowInfoPaddingScale)}px 0`,
                        flexShrink: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: isVertical ? 10 : 6,
                      }}>
                        {titlePosition !== 'stat' && (row.showTitle ?? showTitle) && (
                          <div style={{
                            fontSize: (isVertical ? 56 : 40) * typo.titleFontScale,
                            fontWeight: typo.titleFontWeight,
                            color: typo.titleColor,
                            lineHeight: 1.15,
                            fontFamily: fontFamilyStr,
                            ...(rowTitleTextBg
                              ? { width: '100%', boxSizing: 'border-box' as const, background: rowTitleTextBg, padding: `${rowTitleTextBgPaddingV ?? 2}px ${rowTitleTextBgPaddingH ?? 10}px`, borderRadius: 4 }
                              : {}),
                          }}>
                            {row.title}
                          </div>
                        )}
                        {titlePosition !== 'stat' && (row.showDescription ?? showDescription) && row.description && (
                          <div style={{
                            fontSize: (isVertical ? 32 : 20) * typo.descriptionFontScale,
                            fontWeight: typo.descriptionFontWeight,
                            color: typo.descriptionColor,
                            lineHeight: 1.5,
                            fontFamily: fontFamilyStr,
                            ...(rowDescTextBg ? { background: rowDescTextBg, padding: `${rowDescTextBgPaddingV ?? 2}px ${rowDescTextBgPaddingH ?? 10}px`, borderRadius: 4 } : {}),
                          }}>
                            {row.description}
                          </div>
                        )}
                      </div>
                    )}
                    <div style={{ flex: 1, overflow: 'hidden', background: (row.infoBg ?? cardInfoBg) ?? '#0a0a0a' }}>
                      <Img
                        src={row.imageUrl}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  </div>
                ) : (
                  // Inline layout (default) — title band + image area are independent sections
                  <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    borderRight: hasDivider ? '1px solid rgba(255,255,255,0.06)' : 'none',
                    opacity: infoOpacity,
                  }}>
                    {/* ── Title band ── */}
                    {titlePosition !== 'stat' && (row.showTitle ?? showTitle) && (
                      <div style={{
                        flexShrink: 0,
                        minHeight: Math.max(rowMinInfoHeight, autoTitleHeight) || undefined,
                        background: rowTitleSectionBg ?? '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingTop: isVertical ? Math.round(28 * rowInfoPaddingScale) : Math.round(16 * rowInfoPaddingScale),
                        paddingBottom: isVertical ? Math.round(28 * rowInfoPaddingScale) : Math.round(16 * rowInfoPaddingScale),
                        paddingLeft: 0,
                        paddingRight: 0,
                      }}>
                        <div style={{
                          fontSize: (isVertical ? 72 : 52) * typo.titleFontScale,
                          fontWeight: typo.titleFontWeight,
                          color: rowTitleSectionBg ? typo.titleColor : '#111111',
                          lineHeight: 1.15,
                          fontFamily: fontFamilyStr,
                          textAlign: 'center',
                          width: '100%',
                          boxSizing: 'border-box' as const,
                          ...(rowTitleTextBg
                            ? { background: rowTitleTextBg, padding: `${rowTitleTextBgPaddingV ?? 4}px ${rowTitleTextBgPaddingH ?? 16}px`, borderRadius: 6 }
                            : {}),
                        }}>
                          {row.title}
                        </div>
                      </div>
                    )}
                    {/* ── Description band — expands to fill when no image ── */}
                    {titlePosition !== 'stat' && (row.showDescription ?? showDescription) && row.description && (
                      <div style={{
                        flexShrink: 0,
                        background: rowDescSectionBg ?? hexLighten(row.accentColor ?? accentColor, 0.12),
                        display: 'flex',
                        alignItems: row.imageUrl ? 'center' : 'flex-start',
                        justifyContent: 'center',
                        paddingTop: isVertical ? Math.round(24 * rowDescPaddingScale) : Math.round(14 * rowDescPaddingScale),
                        paddingBottom: isVertical ? Math.round(24 * rowDescPaddingScale) : Math.round(14 * rowDescPaddingScale),
                        paddingLeft: 0,
                        paddingRight: 0,
                        minHeight: Math.max(rowMinDescHeight, autoDescHeight) || undefined,
                      }}>
                        <div style={{
                          fontSize: (isVertical ? 38 : 24) * typo.descriptionFontScale,
                          fontWeight: typo.descriptionFontWeight,
                          color: typo.descriptionColor,
                          lineHeight: 1.6,
                          fontFamily: fontFamilyStr,
                          textAlign: 'center',
                          width: '100%',
                          boxSizing: 'border-box' as const,
                          ...(rowDescTextBg
                            ? { background: rowDescTextBg, padding: `${rowDescTextBgPaddingV ?? 4}px ${rowDescTextBgPaddingH ?? 16}px`, borderRadius: 6 }
                            : {}),
                        }}>
                          {row.description}
                        </div>
                      </div>
                    )}
                    {/* ── Image area — only when image present ── */}
                    {row.imageUrl && (
                      <div style={{
                        flex: 1,
                        background: (row.infoBg ?? cardInfoBg) ?? '#0a0a0a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}>
                        <Img
                          src={row.imageUrl}
                          style={{ width: `${(row.imageScale ?? 1.0) * 100}%`, height: `${(row.imageScale ?? 1.0) * 100}%`, objectFit: 'contain' }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

    </AbsoluteFill>
  )
}

// ─── Vertical Stack Layout (9:16 ranking card style) ─────────────────────────

function vsStatFontSize(stat: string): number {
  const len = stat.replace(/\s/g, '').length
  return len <= 3 ? 150 : len <= 5 ? 120 : len <= 7 ? 96 : len <= 10 ? 74 : len <= 13 ? 58 : 46
}

const VS_INNER_PAD = 16
const VS_CARD_W = 1080 - 2 * 30

function VerticalStackLayout({
  rows,
  accentColor,
  timing,
  typo,
  anim,
  backgroundColor,
  cardStatBg,
  cardInfoBg,
  cardPaddingTop = 0,
  cardPaddingRight = 0,
  cardPaddingBottom = 0,
  cardPaddingLeft = 0,
  showStat,
  showSublabel,
  showTitle,
  showDescription,
}: {
  rows: StatsCardRow[]
  accentColor: string
  timing: TimingConfig
  typo: TypographyConfig
  anim: AnimationConfig
  backgroundColor?: string
  cardStatBg?: string
  cardInfoBg?: string
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
  showStat: boolean
  showSublabel: boolean
  showTitle: boolean
  showDescription: boolean
}) {
  const frame = useCurrentFrame()
  const fontFamilyStr = resolveFontFamily(typo)
  const bgColor = backgroundColor ?? '#3a3a3a'
  const allRows = rows
  const numCards = allRows.length
  const sequential = anim.sequential ?? true
  const fe = fillEndFn(numCards, VS_PAGE_SIZE, timing, sequential)
  const numScrolls = Math.max(0, numCards - VS_PAGE_SIZE)

  let stripY = VS_PAD_TOP
  for (let s = 0; s < numScrolls; s++) {
    const scrollStart = timing.introFrames + fe + timing.holdAfterFill + s * (timing.scrollDuration + timing.holdBetween)
    const scrollEnd = scrollStart + timing.scrollDuration
    const targetOffset = VS_PAD_TOP - (s + 1) * (VS_CARD_H + VS_CARD_GAP)
    if (frame >= scrollEnd) {
      stripY = targetOffset
    } else if (frame >= scrollStart) {
      const prevOffset = VS_PAD_TOP - s * (VS_CARD_H + VS_CARD_GAP)
      stripY = interpolate(frame, [scrollStart, scrollEnd], [prevOffset, targetOffset], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      })
      break
    } else {
      break
    }
  }

  const infoFadeDuration = Math.max(3, Math.round(15 * timing.slideDuration / DEFAULT_TIMING.slideDuration))

  return (
    <AbsoluteFill style={{ background: bgColor, fontFamily: fontFamilyStr, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        transform: `translateY(${stripY}px)`,
      }}>
        {allRows.map((row, i) => {
          const enterFrame = cardEnterFrame(i, fe, VS_PAGE_SIZE, timing, sequential)
          const rowAccent = row.accentColor ?? accentColor

          const slideProgress = interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })
          const slideOffset = (1 - slideProgress) * (VS_CARD_H + 60)
          const cardOpacity = interpolate(frame, [enterFrame, enterFrame + Math.min(6, timing.slideDuration)], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          const infoOpacity = interpolate(frame, [enterFrame + timing.slideDuration, enterFrame + timing.slideDuration + infoFadeDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })

          const displayStat = anim.countUp
            ? animateStat(frame, row.stat, enterFrame + timing.slideDuration, timing)
            : row.stat

          const rowPadL = row.cardPaddingLeft ?? cardPaddingLeft ?? VS_INNER_PAD
          const rowPadR = row.cardPaddingRight ?? cardPaddingRight ?? VS_INNER_PAD
          const rowPadT = row.cardPaddingTop ?? cardPaddingTop ?? VS_INNER_PAD
          const rowPadB = row.cardPaddingBottom ?? cardPaddingBottom ?? VS_INNER_PAD
          const innerW = VS_CARD_W - rowPadL - rowPadR
          const leftW = Math.round(innerW * 0.555)
          const rightW = innerW - leftW - 14
          const innerH = VS_CARD_H - rowPadT - rowPadB

          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: i * (VS_CARD_H + VS_CARD_GAP),
                left: 30,
                width: VS_CARD_W,
                height: VS_CARD_H,
                transform: `translateY(${slideOffset}px)`,
                opacity: cardOpacity,
                borderRadius: 28,
                background: row.infoBg ?? cardInfoBg ?? '#484848',
                overflow: 'hidden',
                boxShadow: '0 10px 48px rgba(0,0,0,0.55)',
                display: 'flex',
                alignItems: 'center',
                paddingTop: row.cardPaddingTop ?? cardPaddingTop ?? VS_INNER_PAD,
                paddingRight: row.cardPaddingRight ?? cardPaddingRight ?? VS_INNER_PAD,
                paddingBottom: row.cardPaddingBottom ?? cardPaddingBottom ?? VS_INNER_PAD,
                paddingLeft: row.cardPaddingLeft ?? cardPaddingLeft ?? VS_INNER_PAD,
                gap: 14,
                boxSizing: 'border-box' as const,
              }}
            >
              {/* Left stat/content panel */}
              <div style={{
                width: leftW,
                height: innerH,
                flexShrink: 0,
                background: row.statBg ?? cardStatBg ?? '#f2f2f2',
                borderRadius: 18,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '0 44px',
                boxSizing: 'border-box' as const,
                opacity: infoOpacity,
                overflow: 'hidden',
              }}>
                {showTitle && (
                  <div style={{
                    fontSize: 76 * typo.titleFontScale,
                    fontWeight: typo.titleFontWeight,
                    color: typo.titleColor,
                    lineHeight: 1.1,
                    letterSpacing: '-0.02em',
                    fontFamily: fontFamilyStr,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {row.title}
                  </div>
                )}
                {showDescription && row.description && (
                  <div style={{
                    fontSize: 38 * typo.descriptionFontScale,
                    fontWeight: typo.descriptionFontWeight,
                    color: typo.descriptionColor,
                    lineHeight: 1.3,
                    fontFamily: fontFamilyStr,
                    marginTop: 8,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {row.description}
                  </div>
                )}
                {showStat && (
                  <div style={{
                    fontSize: vsStatFontSize(row.stat) * typo.statFontScale,
                    fontWeight: typo.statFontWeight,
                    color: typo.statColor !== '#ffffff' ? typo.statColor : rowAccent,
                    lineHeight: 1.05,
                    letterSpacing: '-0.03em',
                    fontFamily: fontFamilyStr,
                    marginTop: 22,
                  }}>
                    {displayStat}
                  </div>
                )}
                {showSublabel && row.sublabel && (
                  <div style={{
                    fontSize: 36 * typo.sublabelFontScale,
                    fontWeight: typo.sublabelFontWeight,
                    color: typo.sublabelColor,
                    lineHeight: 1.2,
                    fontFamily: fontFamilyStr,
                    marginTop: 6,
                    letterSpacing: '0.01em',
                  }}>
                    {row.sublabel}
                  </div>
                )}
              </div>

              {/* Right image panel */}
              <div style={{
                width: rightW,
                height: innerH,
                flexShrink: 0,
                borderRadius: 18,
                overflow: 'hidden',
                background: row.infoBg ?? cardInfoBg ?? bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: infoOpacity,
              }}>
                {row.imageUrl ? (
                  <Img
                    src={row.imageUrl}
                    style={{ width: `${(row.imageScale ?? 1.0) * 100}%`, height: `${(row.imageScale ?? 1.0) * 100}%`, objectFit: row.imageScale && row.imageScale < 1 ? 'contain' : 'cover' }}
                  />
                ) : (
                  <DefaultCardImage accentColor={rowAccent} size={Math.min(rightW, innerH) * 0.6} />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

// ─── Portrait Stack Layout (9:16 stacked info+image cards) ──────────────────

function psStatFontSize(stat: string): number {
  const len = stat.replace(/\s/g, '').length
  return len <= 3 ? 120 : len <= 5 ? 96 : len <= 7 ? 76 : len <= 10 ? 58 : len <= 13 ? 46 : 36
}

function PortraitStackLayout({
  rows,
  accentColor,
  timing,
  typo,
  anim,
  backgroundColor,
  cardStatBg,
  cardInfoBg,
  cardPaddingTop = 0,
  cardPaddingRight = 0,
  cardPaddingBottom = 0,
  cardPaddingLeft = 0,
  showStat,
  showSublabel,
  showTitle,
  showDescription,
}: {
  rows: StatsCardRow[]
  accentColor: string
  timing: TimingConfig
  typo: TypographyConfig
  anim: AnimationConfig
  backgroundColor?: string
  cardStatBg?: string
  cardInfoBg?: string
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
  showStat: boolean
  showSublabel: boolean
  showTitle: boolean
  showDescription: boolean
}) {
  const frame = useCurrentFrame()
  const fontFamilyStr = resolveFontFamily(typo)
  const bgColor = backgroundColor ?? '#3a3a3a'
  const allRows = rows.slice(0, 20)
  const numCards = allRows.length
  const sequential = anim.sequential ?? true
  const fe = fillEndFn(numCards, PS_PAGE_SIZE, timing, sequential)
  const numScrolls = Math.max(0, numCards - PS_PAGE_SIZE)

  // Vertical scroll: slide strip up per scroll step
  let stripY = PS_PAD_TOP
  for (let s = 0; s < numScrolls; s++) {
    const scrollStart = timing.introFrames + fe + timing.holdAfterFill + s * (timing.scrollDuration + timing.holdBetween)
    const scrollEnd = scrollStart + timing.scrollDuration
    const targetOffset = PS_PAD_TOP - (s + 1) * (PS_CARD_H + PS_CARD_GAP)
    if (frame >= scrollEnd) {
      stripY = targetOffset
    } else if (frame >= scrollStart) {
      const prevOffset = PS_PAD_TOP - s * (PS_CARD_H + PS_CARD_GAP)
      stripY = interpolate(frame, [scrollStart, scrollEnd], [prevOffset, targetOffset], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      })
      break
    } else {
      break
    }
  }

  const infoFadeDuration = Math.max(3, Math.round(15 * timing.slideDuration / DEFAULT_TIMING.slideDuration))

  return (
    <AbsoluteFill style={{ background: bgColor, fontFamily: fontFamilyStr, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        transform: `translateY(${stripY}px)`,
      }}>
        {allRows.map((row, i) => {
          const enterFrame = cardEnterFrame(i, fe, PS_PAGE_SIZE, timing, sequential)
          const rowAccent = row.accentColor ?? accentColor

          const slideProgress = interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })
          const slideOffset = (1 - slideProgress) * (PS_CARD_H + 60)
          const cardOpacity = interpolate(frame, [enterFrame, enterFrame + Math.min(6, timing.slideDuration)], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          const infoOpacity = interpolate(frame, [enterFrame + timing.slideDuration, enterFrame + timing.slideDuration + infoFadeDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })

          const displayStat = anim.countUp
            ? animateStat(frame, row.stat, enterFrame + timing.slideDuration, timing)
            : row.stat

          const rowPadL = row.cardPaddingLeft ?? cardPaddingLeft ?? PS_INNER_PAD
          const rowPadR = row.cardPaddingRight ?? cardPaddingRight ?? PS_INNER_PAD
          const rowPadT = row.cardPaddingTop ?? cardPaddingTop ?? PS_INNER_PAD
          const rowPadB = row.cardPaddingBottom ?? cardPaddingBottom ?? PS_INNER_PAD
          const innerW = PS_CARD_W - rowPadL - rowPadR
          const leftW = Math.round(innerW * 0.555)
          const rightW = innerW - leftW - 14
          const innerH = PS_CARD_H - rowPadT - rowPadB

          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: i * (PS_CARD_H + PS_CARD_GAP),
                left: PS_PAD_H,
                width: PS_CARD_W,
                height: PS_CARD_H,
                transform: `translateY(${slideOffset}px)`,
                opacity: cardOpacity,
                borderRadius: 28,
                background: row.infoBg ?? cardInfoBg ?? '#484848',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                paddingTop: row.cardPaddingTop ?? cardPaddingTop ?? PS_INNER_PAD,
                paddingRight: row.cardPaddingRight ?? cardPaddingRight ?? PS_INNER_PAD,
                paddingBottom: row.cardPaddingBottom ?? cardPaddingBottom ?? PS_INNER_PAD,
                paddingLeft: row.cardPaddingLeft ?? cardPaddingLeft ?? PS_INNER_PAD,
                gap: 14,
                boxSizing: 'border-box' as const,
              }}
            >
              {/* Left stat/content panel */}
              <div style={{
                width: leftW,
                height: innerH,
                flexShrink: 0,
                background: row.statBg ?? cardStatBg ?? '#f2f2f2',
                borderRadius: 18,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '0 36px',
                boxSizing: 'border-box' as const,
                opacity: infoOpacity,
                overflow: 'hidden',
              }}>
                {showTitle && (
                  <div style={{
                    fontSize: 60 * typo.titleFontScale,
                    fontWeight: typo.titleFontWeight,
                    color: typo.titleColor,
                    lineHeight: 1.1,
                    letterSpacing: '-0.02em',
                    fontFamily: fontFamilyStr,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {row.title}
                  </div>
                )}
                {showDescription && row.description && (
                  <div style={{
                    fontSize: 30 * typo.descriptionFontScale,
                    fontWeight: typo.descriptionFontWeight,
                    color: typo.descriptionColor,
                    lineHeight: 1.3,
                    fontFamily: fontFamilyStr,
                    marginTop: 6,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {row.description}
                  </div>
                )}
                {showStat && (
                  <div style={{
                    fontSize: psStatFontSize(row.stat) * typo.statFontScale,
                    fontWeight: typo.statFontWeight,
                    color: typo.statColor !== '#ffffff' ? typo.statColor : rowAccent,
                    lineHeight: 1.05,
                    letterSpacing: '-0.03em',
                    fontFamily: fontFamilyStr,
                    marginTop: 18,
                  }}>
                    {displayStat}
                  </div>
                )}
                {showSublabel && row.sublabel && (
                  <div style={{
                    fontSize: 28 * typo.sublabelFontScale,
                    fontWeight: typo.sublabelFontWeight,
                    color: typo.sublabelColor,
                    lineHeight: 1.2,
                    fontFamily: fontFamilyStr,
                    marginTop: 4,
                    letterSpacing: '0.01em',
                  }}>
                    {row.sublabel}
                  </div>
                )}
              </div>

              {/* Right image panel */}
              <div style={{
                width: rightW,
                height: innerH,
                flexShrink: 0,
                borderRadius: 18,
                overflow: 'hidden',
                background: row.infoBg ?? cardInfoBg ?? bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: infoOpacity,
              }}>
                {row.imageUrl ? (
                  <Img
                    src={row.imageUrl}
                    style={{ width: `${(row.imageScale ?? 1.0) * 100}%`, height: `${(row.imageScale ?? 1.0) * 100}%`, objectFit: row.imageScale && row.imageScale < 1 ? 'contain' : 'cover' }}
                  />
                ) : (
                  <DefaultCardImage accentColor={rowAccent} size={Math.min(rightW, innerH) * 0.7} />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

export const StatsCards: React.FC<StatsCardsProps> = (props) => {
  const accentColor = resolveAccent(props.theme)
  const isVertical = props.aspectRatio === '9:16'
  const cardSize = props.cardSize ?? 1.0
  const typo: TypographyConfig = { ...DEFAULT_TYPOGRAPHY, ...(props.typography ?? {}) }
  const anim: AnimationConfig = { ...DEFAULT_ANIMATION, ...(props.animation ?? {}) }
  const animSpeed = anim.animSpeed ?? 1.0
  const showIntro = anim.showIntro ?? false
  const scrollSpeed = Math.max(0.1, anim.scrollSpeed ?? 1.0)

  // Custom intro/outro (this feature) — fixed durations, never scaled by fixed-duration
  // content squeeze/stretch below, unlike the legacy showIntro toggle.
  const io = props.introOutro
  const introActive = !!io?.introEnabled && io?.introMode === 'text'
  const outroActive = !!io?.outroEnabled && io?.outroMode === 'text'
  const customIntroFrames = introActive ? Math.max(1, Math.round((io?.introDurationSecs ?? 3) * 30)) : 0
  const outroFrames = outroActive ? Math.max(1, Math.round((io?.outroDurationSecs ?? 3) * 30)) : 0

  const layoutMode = props.layoutMode ?? 'default'
  const isConveyor = anim.slideDirection === 'conveyor'
  const naturalFrames = computeNaturalFrames(props.rows, props.aspectRatio, cardSize, anim.staggerFrames, animSpeed, showIntro, anim.sequential ?? true, scrollSpeed, layoutMode, isConveyor)
  const targetFrames = props.durationSecs && props.durationSecs > 0
    ? Math.round(props.durationSecs * 30)
    : naturalFrames

  const baseTiming: TimingConfig = {
    ...DEFAULT_TIMING,
    introFrames: showIntro ? Math.max(1, Math.round(DEFAULT_TIMING.introFrames * animSpeed)) : 0,
    countUpDuration: anim.countUpDuration != null
      ? Math.max(1, Math.round(anim.countUpDuration * 30))
      : Math.max(1, Math.round(DEFAULT_TIMING.countUpDuration * animSpeed)),
    slideDuration: Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * animSpeed)),
    fillStagger: Math.max(1, anim.staggerFrames),
    scrollDuration: Math.max(1, Math.round(DEFAULT_TIMING.scrollDuration / scrollSpeed)),
    holdAfterFill: Math.max(1, Math.round(DEFAULT_TIMING.holdAfterFill / scrollSpeed)),
    holdBetween: Math.max(1, Math.round(DEFAULT_TIMING.holdBetween / scrollSpeed)),
  }
  const timing = targetFrames === naturalFrames
    ? baseTiming
    : scaleTimingFrom(baseTiming, targetFrames / naturalFrames, showIntro)

  // Fold the fixed custom-intro duration on top of (possibly scaled) legacy intro frames —
  // this is what actually shifts card entrance/scroll timing later to make room for it.
  // Kept separate from `timing` itself so `scaleTimingFrom` above never touches it.
  const legacyIntroFrames = timing.introFrames
  const renderTiming: TimingConfig = customIntroFrames > 0
    ? { ...timing, introFrames: timing.introFrames + customIntroFrames }
    : timing

  const { fps, durationInFrames } = useVideoConfig()
  const musicStartFrame = props.musicStartSec != null ? Math.round(props.musicStartSec * fps) : 0
  const musicEndFrame = props.musicEndSec != null ? Math.round(props.musicEndSec * fps) : durationInFrames
  const voStartFrame = props.voiceoverStartSec != null ? Math.round(props.voiceoverStartSec * fps) : 0
  const voEndFrame = props.voiceoverEndSec != null ? Math.round(props.voiceoverEndSec * fps) : durationInFrames

  return (
    <>
      {props.musicUrl && (
        <Sequence from={musicStartFrame} durationInFrames={Math.max(1, musicEndFrame - musicStartFrame)}>
          <Audio
            src={props.musicUrl.startsWith('/') ? staticFile(props.musicUrl) : props.musicUrl}
            volume={props.musicVolume ?? 0.5}
            loop
          />
        </Sequence>
      )}
      {props.voiceoverUrl && (
        <Sequence from={voStartFrame} durationInFrames={Math.max(1, voEndFrame - voStartFrame)}>
          <Audio
            src={props.voiceoverUrl.startsWith('/') ? staticFile(props.voiceoverUrl) : props.voiceoverUrl}
            volume={props.voiceoverVolume ?? 1.0}
          />
        </Sequence>
      )}
      {isVertical && layoutMode === 'portrait-stack' ? (
        <PortraitStackLayout
          rows={props.rows}
          accentColor={accentColor}
          timing={renderTiming}
          typo={typo}
          anim={anim}
          backgroundColor={props.backgroundColor}
          cardStatBg={props.cardStatBg}
          cardInfoBg={props.cardInfoBg}
          cardPaddingTop={props.cardPaddingTop}
          cardPaddingRight={props.cardPaddingRight}
          cardPaddingBottom={props.cardPaddingBottom}
          cardPaddingLeft={props.cardPaddingLeft}
          showStat={props.showStat ?? true}
          showSublabel={props.showSublabel ?? true}
          showTitle={props.showTitle ?? true}
          showDescription={props.showDescription ?? true}
        />
      ) : isVertical && layoutMode === 'vertical-stack' ? (
        <VerticalStackLayout
          rows={props.rows}
          accentColor={accentColor}
          timing={renderTiming}
          typo={typo}
          anim={anim}
          backgroundColor={props.backgroundColor}
          cardStatBg={props.cardStatBg}
          cardInfoBg={props.cardInfoBg}
          cardPaddingTop={props.cardPaddingTop}
          cardPaddingRight={props.cardPaddingRight}
          cardPaddingBottom={props.cardPaddingBottom}
          cardPaddingLeft={props.cardPaddingLeft}
          showStat={props.showStat ?? true}
          showSublabel={props.showSublabel ?? true}
          showTitle={props.showTitle ?? true}
          showDescription={props.showDescription ?? true}
        />
      ) : (
        <StatsCardsContent
          rows={props.rows}
          accentColor={accentColor}
          title={props.title}
          isVertical={isVertical}
          cardShape={props.cardShape ?? 'hex'}
          cardSize={cardSize}
          shapeAreaScale={props.shapeAreaScale ?? 1.0}
          shapeScale={props.shapeScale ?? 1.0}
          timing={renderTiming}
          typo={typo}
          backgroundColor={props.backgroundColor}
          backgroundImage={props.backgroundImage}
          cardStatBg={props.cardStatBg}
          cardInfoBg={props.cardInfoBg}
          anim={anim}
          shapeXOffset={props.shapeXOffset ?? 0}
          shapeYOffset={props.shapeYOffset ?? 0}
          shapeShadow={props.shapeShadow ?? 'md'}
          shadowSize={props.shadowSize ?? 1.0}
          cardPaddingTop={props.cardPaddingTop ?? 0}
          cardPaddingRight={props.cardPaddingRight ?? 0}
          cardPaddingBottom={props.cardPaddingBottom ?? 0}
          cardPaddingLeft={props.cardPaddingLeft ?? 0}
          imageMode={props.imageMode ?? 'inline'}
          showStat={props.showStat ?? true}
          showSublabel={props.showSublabel ?? true}
          showTitle={props.showTitle ?? true}
          showDescription={props.showDescription ?? true}
          titlePosition={props.titlePosition ?? 'info'}
          infoPaddingScale={props.infoPaddingScale ?? 1.0}
          minInfoHeight={props.minInfoHeight ?? 0}
          descPaddingScale={props.descPaddingScale ?? 1.0}
          minDescHeight={props.minDescHeight ?? 0}
          titleSectionBg={props.titleSectionBg}
          descSectionBg={props.descSectionBg}
          titleTextBg={props.titleTextBg}
          descTextBg={props.descTextBg}
          titleTextBgPaddingV={props.titleTextBgPaddingV}
          titleTextBgPaddingH={props.titleTextBgPaddingH}
          descTextBgPaddingV={props.descTextBgPaddingV}
          descTextBgPaddingH={props.descTextBgPaddingH}
        />
      )}
      {showIntro && timing.introFrames > 0 && (
        <TitleIntro title={props.title} accentColor={accentColor} timing={timing} />
      )}
      {introActive && customIntroFrames > 0 && (
        <IntroOutroCard
          template={io?.introTemplate ?? 'minimal'}
          titleText={io?.introTitleText ?? ''}
          subtitleText={io?.introSubtitleText ?? ''}
          backgroundColor={io?.introBackgroundColor ?? '#0a0a0a'}
          accentColor={accentColor}
          logoUrl={io?.introLogoUrl}
          animation={io?.introAnimation ?? 'zoom'}
          titleColor={io?.introTitleColor}
          subtitleColor={io?.introSubtitleColor}
          titleSize={io?.introTitleSize ?? 1}
          subtitleSize={io?.introSubtitleSize ?? 1}
          startFrame={legacyIntroFrames}
          durationFrames={customIntroFrames}
        />
      )}
      {outroActive && outroFrames > 0 && (
        <IntroOutroCard
          template={io?.outroTemplate ?? 'minimal'}
          titleText={io?.outroTitleText ?? ''}
          subtitleText={io?.outroSubtitleText ?? ''}
          backgroundColor={io?.outroBackgroundColor ?? '#0a0a0a'}
          accentColor={accentColor}
          logoUrl={io?.outroLogoUrl}
          animation={io?.outroAnimation ?? 'zoom'}
          titleColor={io?.outroTitleColor}
          subtitleColor={io?.outroSubtitleColor}
          titleSize={io?.outroTitleSize ?? 1}
          subtitleSize={io?.outroSubtitleSize ?? 1}
          startFrame={durationInFrames - outroFrames}
          durationFrames={outroFrames}
        />
      )}
    </>
  )
}
