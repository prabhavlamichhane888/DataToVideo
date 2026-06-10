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
}

export type CardShape = 'hex' | 'circle' | 'diamond' | 'square' | 'pentagon' | 'star'
export type FontFamily = 'system' | 'serif' | 'mono' | 'condensed'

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

// Default timing at 30fps — tweak these to change animation feel
const DEFAULT_TIMING: TimingConfig = {
  introFrames: 48,     // title intro
  countUpDuration: 45, // stat count-up
  fillStagger: 52,     // stagger between cards
  slideDuration: 38,   // card slide-in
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
  durationSecs?: number
  typography?: Partial<TypographyConfig>
}

// ─── Font family map ──────────────────────────────────────────────────────────

const FONT_FAMILY_MAP: Record<FontFamily, string> = {
  system: 'system-ui, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Courier New", Courier, monospace',
  condensed: '"Arial Narrow", Arial, sans-serif',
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
  return `${cx},${cy - r} ${cx + r * 0.82},${cy} ${cx},${cy + r} ${cx - r * 0.82},${cy}`
}

function starPoints(r: number, cx: number, cy: number) {
  const inner = r * 0.42
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const radius = i % 2 === 0 ? r : inner
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`
  }).join(' ')
}

function ShapeElement({
  shape,
  size,
  gradId,
  accentLight,
}: {
  shape: CardShape
  size: number
  gradId: string
  accentLight: string
}) {
  const r = size * 0.46
  const cx = size / 2
  const cy = size / 2
  const fill = `url(#${gradId})`
  const filter = `url(#${gradId}-sh)`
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

function scaleTiming(scale: number): TimingConfig {
  return {
    introFrames: Math.max(1, Math.round(DEFAULT_TIMING.introFrames * scale)),
    countUpDuration: Math.max(1, Math.round(DEFAULT_TIMING.countUpDuration * scale)),
    fillStagger: Math.max(1, Math.round(DEFAULT_TIMING.fillStagger * scale)),
    slideDuration: Math.max(1, Math.round(DEFAULT_TIMING.slideDuration * scale)),
    holdAfterFill: Math.max(1, Math.round(DEFAULT_TIMING.holdAfterFill * scale)),
    scrollDuration: Math.max(1, Math.round(DEFAULT_TIMING.scrollDuration * scale)),
    holdBetween: Math.max(1, Math.round(DEFAULT_TIMING.holdBetween * scale)),
    tailFrames: Math.max(1, Math.round(DEFAULT_TIMING.tailFrames * scale)),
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

function getLayout(isVertical: boolean, cardSize = 1.0) {
  const s = Math.max(0.5, Math.min(1.5, cardSize))
  return isVertical
    ? { pageSize: V_PAGE_SIZE, columnWidth: V_COLUMN_WIDTH, hexSection: Math.round(V_HEX_SECTION * s), hexSize: Math.round(V_HEX_SIZE * s) }
    : { pageSize: H_PAGE_SIZE, columnWidth: H_COLUMN_WIDTH, hexSection: Math.round(H_HEX_SECTION * s), hexSize: Math.round(H_HEX_SIZE * s) }
}

function fillEndFn(numCards: number, pageSize: number, t: TimingConfig): number {
  return (Math.min(numCards, pageSize) - 1) * t.fillStagger + t.slideDuration
}

function computeNaturalFrames(rows: { stat?: string }[], aspectRatio = '16:9', cardSize = 1.0): number {
  const isVertical = aspectRatio === '9:16'
  const { pageSize } = getLayout(isVertical, cardSize)
  const numCards = Math.min(rows.length, 12)
  if (numCards === 0) return 120
  const t = DEFAULT_TIMING
  const fe = fillEndFn(numCards, pageSize, t)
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
): number {
  if (durationSecs && durationSecs > 0) return Math.round(durationSecs * 30)
  return computeNaturalFrames(rows, aspectRatio, cardSize)
}

export function calcNaturalDurationSecs(
  rows: { stat?: string }[],
  aspectRatio?: string,
  cardSize?: number,
): number {
  return Math.round((computeNaturalFrames(rows, aspectRatio, cardSize) / 30) * 10) / 10
}

function cardEnterFrame(i: number, fe: number, pageSize: number, t: TimingConfig): number {
  if (i < pageSize) return t.introFrames + i * t.fillStagger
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
  typo,
}: {
  stat: string
  sublabel: string
  size: number
  scale: number
  accentColor: string
  gradId: string
  shape?: CardShape
  typo: TypographyConfig
}) {
  const accentLight = hexLighten(accentColor, 0.22)
  const rawLen = stat.replace(/\s/g, '').length
  const baseStatFontSize =
    rawLen <= 2 ? size * 0.46 :
    rawLen === 3 ? size * 0.36 :
    rawLen === 4 ? size * 0.28 :
    rawLen <= 6 ? size * 0.22 :
    size * 0.16
  const statFontSize = baseStatFontSize * typo.statFontScale
  const sublabelFontSize = size * 0.088 * typo.sublabelFontScale
  const fontFamilyStr = FONT_FAMILY_MAP[typo.fontFamily]

  return (
    <div style={{ width: size, height: size, position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center' }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hexLighten(accentColor, 0.22)} />
            <stop offset="100%" stopColor={accentColor} />
          </linearGradient>
          <filter id={`${gradId}-sh`}>
            <feDropShadow dx="0" dy="8" stdDeviation="16" floodColor="#000" floodOpacity="0.7" />
          </filter>
        </defs>
        <ShapeElement shape={shape} size={size} gradId={gradId} accentLight={accentLight} />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '12% 4%',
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
  const fadeIn = Math.max(2, Math.round(12 * timing.introFrames / DEFAULT_TIMING.introFrames))
  const scaleIn = Math.max(2, Math.round(14 * timing.introFrames / DEFAULT_TIMING.introFrames))
  const fadeOut = Math.max(2, Math.round(10 * timing.introFrames / DEFAULT_TIMING.introFrames))

  const opacity = interpolate(frame, [0, fadeIn, timing.introFrames - fadeOut, timing.introFrames], [0, 1, 1, 0], {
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
  timing,
  typo,
}: {
  rows: StatsCardRow[]
  accentColor: string
  title: string
  isVertical: boolean
  cardShape: CardShape
  cardSize: number
  timing: TimingConfig
  typo: TypographyConfig
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const accentLight = hexLighten(accentColor, 0.22)
  const fontFamilyStr = FONT_FAMILY_MAP[typo.fontFamily]
  const infoFadeDuration = Math.max(3, Math.round(15 * timing.slideDuration / DEFAULT_TIMING.slideDuration))

  const { pageSize, columnWidth, hexSection, hexSize } = getLayout(isVertical, cardSize)
  const allRows = rows.slice(0, 12)
  const numCards = allRows.length
  const numScrolls = Math.max(0, numCards - pageSize)
  const fe = fillEndFn(numCards, pageSize, timing)
  const stripX = computeStripX(frame, numScrolls, fe, columnWidth, timing)

  return (
    <AbsoluteFill style={{ background: '#050505', fontFamily: fontFamilyStr, overflow: 'hidden' }}>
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
          const enterFrame = cardEnterFrame(i, fe, pageSize, timing)

          const cardX = interpolate(frame, [enterFrame, enterFrame + timing.slideDuration], [100, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })

          const hexScale = spring({
            frame: frame - (enterFrame + timing.slideDuration),
            fps,
            config: { damping: 12, stiffness: 180, mass: 0.8 },
          })

          const displayStat = animateStat(frame, row.stat, enterFrame + timing.slideDuration, timing)

          const infoOpacity = interpolate(
            frame,
            [enterFrame + timing.slideDuration, enterFrame + timing.slideDuration + infoFadeDuration],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )

          const hasDivider = !isVertical && i < numCards - 1

          return (
            <div key={i} style={{ width: columnWidth, height: '100%', flexShrink: 0, overflow: 'hidden' }}>
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transform: `translateX(${cardX}%)`,
              }}>
                {/* Stat shape section */}
                <div style={{
                  height: hexSection,
                  flexShrink: 0,
                  background: 'linear-gradient(180deg, #141414 0%, #080808 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: hasDivider ? '1px solid rgba(255,255,255,0.08)' : 'none',
                }}>
                  <HexStat
                    stat={displayStat}
                    sublabel={row.sublabel}
                    size={hexSize}
                    scale={hexScale}
                    accentColor={accentColor}
                    gradId={`hg-${i}`}
                    shape={cardShape}
                    typo={typo}
                  />
                </div>

                {/* Accent separator */}
                <div style={{
                  height: 3,
                  flexShrink: 0,
                  background: `linear-gradient(90deg, transparent, ${accentColor}, ${accentLight}, transparent)`,
                  opacity: infoOpacity,
                }} />

                {/* Info section */}
                <div style={{
                  flex: 1,
                  background: 'linear-gradient(180deg, #111111 0%, #0a0a0a 100%)',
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
                      flex: 1,
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      paddingBottom: 10,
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

  const naturalFrames = computeNaturalFrames(props.rows, props.aspectRatio, cardSize)
  const targetFrames = props.durationSecs && props.durationSecs > 0
    ? Math.round(props.durationSecs * 30)
    : naturalFrames
  const timing = targetFrames === naturalFrames ? DEFAULT_TIMING : scaleTiming(targetFrames / naturalFrames)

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
        timing={timing}
        typo={typo}
      />
    </>
  )
}
