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
  shadow?: ShapeShadow
  shadowSize?: number
  shape?: CardShape
  accentColor?: string
  statBg?: string
  infoBg?: string
}

export type CardShape = 'hex' | 'circle' | 'diamond' | 'square' | 'pentagon' | 'star'
export type ShapeShadow = 'none' | 'md' | 'lg' | 'glow'
export type FontFamily = 'system' | 'serif' | 'mono' | 'condensed' | 'custom'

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
  customFontFamily?: string
  customFontImportUrl?: string
}

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  fontFamily: 'system',
  statColor: '#ffffff',
  sublabelColor: '#d4d4d4',
  titleColor: '#ffffff',
  descriptionColor: '#999999',
  statFontScale: 1.0,
  sublabelFontScale: 1.0,
  titleFontScale: 1.0,
  descriptionFontScale: 1.0,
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

export type SlideDirection = 'right' | 'left' | 'bottom' | 'fade'
export type BouncePreset = 'none' | 'smooth' | 'subtle' | 'bouncy'
export type ShapeAnimation = 'none' | 'pulse' | 'spin' | 'float' | 'glow'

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
}

export const DEFAULT_ANIMATION: AnimationConfig = {
  slideDirection: 'right',
  countUp: true,
  bouncePreset: 'subtle',
  staggerFrames: 8,
  animSpeed: 1.0,
  showIntro: false,
  sequential: true,
  shapeAnim: 'none',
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

export type StatsCardsProps = {
  rows: StatsCardRow[]
  theme: string
  title: string
  aspectRatio: string
  musicUrl?: string
  musicVolume?: number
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
  shapeXOffset?: number
  shapeYOffset?: number
  shapeShadow?: ShapeShadow
  shadowSize?: number
  cardPaddingTop?: number
  cardPaddingRight?: number
  cardPaddingBottom?: number
  cardPaddingLeft?: number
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
    // Last card enters at (n-1)*cardDoneDuration, then takes slideDuration to complete
    return (n - 1) * cardDoneDuration(t) + t.slideDuration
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
): number {
  const isVertical = aspectRatio === '9:16'
  const { pageSize } = getLayout(isVertical, cardSize)
  const numCards = Math.min(rows.length, 12)
  if (numCards === 0) return 120
  const intro = showIntro ? Math.max(1, Math.round(DEFAULT_TIMING.introFrames * animSpeed)) : 0
  const slide = Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * animSpeed))
  const t = { ...DEFAULT_TIMING, introFrames: intro, slideDuration: slide, fillStagger: Math.max(1, staggerFrames) }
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
): number {
  if (durationSecs && durationSecs > 0) return Math.round(durationSecs * 30)
  return computeNaturalFrames(rows, aspectRatio, cardSize, staggerFrames, animSpeed, showIntro, sequential ?? true)
}

export function calcNaturalDurationSecs(
  rows: { stat?: string }[],
  aspectRatio?: string,
  cardSize?: number,
  staggerFrames?: number,
  animSpeed?: number,
  showIntro?: boolean,
  sequential?: boolean,
): number {
  return Math.round((computeNaturalFrames(rows, aspectRatio, cardSize, staggerFrames, animSpeed, showIntro, sequential ?? true) / 30) * 10) / 10
}

export function calcCardEnterFrames(
  rows: { stat?: string }[],
  aspectRatio = '16:9',
  cardSize = 1.0,
  staggerFrames = 8,
  animSpeed = 1.0,
  showIntro = false,
  sequential = true,
): number[] {
  const isVertical = aspectRatio === '9:16'
  const { pageSize } = getLayout(isVertical, cardSize)
  const numCards = Math.min(rows.length, 12)
  if (numCards === 0) return []
  const intro = showIntro ? Math.max(1, Math.round(DEFAULT_TIMING.introFrames * animSpeed)) : 0
  const slide = Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * animSpeed))
  const t = { ...DEFAULT_TIMING, introFrames: intro, slideDuration: slide, fillStagger: Math.max(1, staggerFrames) }
  const fe = fillEndFn(numCards, pageSize, t, sequential)
  return Array.from({ length: numCards }, (_, i) => cardEnterFrame(i, fe, pageSize, t, sequential))
}

function cardEnterFrame(i: number, fe: number, pageSize: number, t: TimingConfig, sequential = false): number {
  if (i < pageSize) {
    if (sequential) return t.introFrames + i * cardDoneDuration(t)
    return t.introFrames + i * t.fillStagger
  }
  const s = i - pageSize
  return t.introFrames + fe + t.holdAfterFill + s * (t.scrollDuration + t.holdBetween)
}

function computeStripX(frame: number, numScrolls: number, fe: number, columnWidth: number, t: TimingConfig): number {
  if (numScrolls === 0) return 0
  let x = 0
  for (let s = 0; s < numScrolls; s++) {
    const start = t.introFrames + fe + t.holdAfterFill + s * (t.scrollDuration + t.holdBetween)
    const end = start + t.scrollDuration
    if (frame >= end) {
      x = -(s + 1) * columnWidth
    } else if (frame >= start) {
      x = interpolate(frame, [start, end], [-s * columnWidth, -(s + 1) * columnWidth], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      })
      break
    } else {
      break
    }
  }
  return x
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

// ─── Components ───────────────────────────────────────────────────────────────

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
  shapeAnim = 'none',
  idleStartFrame = 0,
  shadow = 'md',
  shadowSize = 1.0,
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
  const rawLen = stat.replace(/\s/g, '').length
  const baseStatFontSize =
    rawLen <= 2 ? size * 0.46 :
    rawLen === 3 ? size * 0.36 :
    rawLen === 4 ? size * 0.28 :
    rawLen <= 6 ? size * 0.22 :
    size * 0.16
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
        <span style={{
          color: typo.statColor,
          fontSize: statFontSize,
          fontWeight: 900,
          lineHeight: 1.0,
          letterSpacing: '-0.02em',
          fontFamily: fontFamilyStr,
        }}>
          {stat}
        </span>
        <span style={{
          color: typo.sublabelColor,
          fontSize: sublabelFontSize,
          fontWeight: 500,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          lineHeight: 1.25,
          wordBreak: 'break-word',
          fontFamily: fontFamilyStr,
        }}>
          {sublabel}
        </span>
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

function StatsCardsContent({
  rows,
  accentColor,
  title,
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
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const accentLight = hexLighten(accentColor, 0.22)
  const fontFamilyStr = resolveFontFamily(typo)
  const infoFadeDuration = Math.max(3, Math.round(15 * timing.slideDuration / DEFAULT_TIMING.slideDuration))

  const { pageSize, columnWidth, hexSection, hexSize } = getLayout(isVertical, cardSize, shapeAreaScale)
  const allRows = rows.slice(0, 12)
  const numCards = allRows.length
  const numScrolls = Math.max(0, numCards - pageSize)
  const sequential = anim.sequential ?? true
  const fe = fillEndFn(numCards, pageSize, timing, sequential)
  const stripX = computeStripX(frame, numScrolls, fe, columnWidth, timing)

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
        transform: `translateX(${stripX}px)`,
      }}>
        {allRows.map((row, i) => {
          const enterFrame = cardEnterFrame(i, fe, pageSize, timing, sequential)

          const slideProgress = interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })
          const cardTransform =
            anim.slideDirection === 'right' ? `translateX(${(1 - slideProgress) * 100}%)` :
            anim.slideDirection === 'left'  ? `translateX(${-(1 - slideProgress) * 100}%)` :
            anim.slideDirection === 'bottom' ? `translateY(${(1 - slideProgress) * 100}%)` :
            'none'
          const cardOpacity = anim.slideDirection === 'fade'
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

          return (
            <div key={i} style={{ width: columnWidth, height: '100%', flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'stretch', justifyContent: 'center', boxSizing: 'border-box', paddingTop: cardPaddingTop, paddingRight: cardPaddingRight, paddingBottom: cardPaddingBottom, paddingLeft: cardPaddingLeft }}>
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
                  height: hexSection,
                  flexShrink: 0,
                  background: (row.statBg ?? cardStatBg) ? (row.statBg ?? cardStatBg) : 'linear-gradient(180deg, #141414 0%, #080808 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: hasDivider ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  overflow: 'visible',
                }}>
                  <div style={{ transform: `translate(${shapeXOffset}px, ${shapeYOffset}px)` }}>
                    <HexStat
                      stat={displayStat}
                      sublabel={row.sublabel}
                      size={hexSize}
                      scale={hexScale}
                      accentColor={row.accentColor ?? accentColor}
                      gradId={`hg-${i}`}
                      shape={row.shape ?? cardShape}
                      shapeScale={shapeScale}
                      typo={typo}
                      shapeAnim={anim.shapeAnim ?? 'none'}
                      idleStartFrame={enterFrame + timing.slideDuration}
                      shadow={row.shadow ?? shapeShadow}
                      shadowSize={row.shadowSize ?? shadowSize}
                    />
                  </div>
                </div>

                {/* Accent separator */}
                <div style={{
                  height: 3,
                  flexShrink: 0,
                  background: `linear-gradient(90deg, transparent, ${row.accentColor ?? accentColor}, ${hexLighten(row.accentColor ?? accentColor, 0.22)}, transparent)`,
                  opacity: infoOpacity,
                }} />

                {/* Info section */}
                <div style={{
                  flex: 1,
                  background: (row.infoBg ?? cardInfoBg) ? (row.infoBg ?? cardInfoBg) : 'linear-gradient(180deg, #111111 0%, #0a0a0a 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  padding: isVertical ? '52px 64px 44px' : '28px 32px 24px',
                  gap: isVertical ? 20 : 12,
                  overflow: 'hidden',
                  borderRight: hasDivider ? '1px solid rgba(255,255,255,0.06)' : 'none',
                  opacity: infoOpacity,
                }}>
                  <div style={{
                    fontSize: (isVertical ? 72 : 52) * typo.titleFontScale,
                    fontWeight: 800,
                    color: typo.titleColor,
                    lineHeight: 1.15,
                    flexShrink: 0,
                    fontFamily: fontFamilyStr,
                  }}>
                    {row.title}
                  </div>
                  <div style={{
                    fontSize: (isVertical ? 38 : 24) * typo.descriptionFontScale,
                    color: typo.descriptionColor,
                    lineHeight: 1.6,
                    flexShrink: 0,
                    fontFamily: fontFamilyStr,
                  }}>
                    {row.description}
                  </div>
                  {row.imageUrl && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      paddingBottom: 10,
                      maxHeight: isVertical ? 400 : 200,
                    }}>
                      <Img
                        src={row.imageUrl}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                    </div>
                  )}
                </div>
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

  const naturalFrames = computeNaturalFrames(props.rows, props.aspectRatio, cardSize, anim.staggerFrames, animSpeed, showIntro)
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
  }
  const timing = targetFrames === naturalFrames
    ? baseTiming
    : scaleTimingFrom(baseTiming, targetFrames / naturalFrames, showIntro)

  return (
    <>
      {props.musicUrl && (
        <Audio
          src={props.musicUrl.startsWith('/') ? staticFile(props.musicUrl) : props.musicUrl}
          volume={props.musicVolume ?? 0.5}
          loop
        />
      )}
      <StatsCardsContent
        rows={props.rows}
        accentColor={accentColor}
        title={props.title}
        isVertical={isVertical}
        cardShape={props.cardShape ?? 'hex'}
        cardSize={cardSize}
        shapeAreaScale={props.shapeAreaScale ?? 1.0}
        shapeScale={props.shapeScale ?? 1.0}
        timing={timing}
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
      />
      {showIntro && timing.introFrames > 0 && (
        <TitleIntro title={props.title} accentColor={accentColor} timing={timing} />
      )}
    </>
  )
}
