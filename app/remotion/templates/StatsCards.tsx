import React from 'react'
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
  Img,
  spring,
  useVideoConfig,
} from 'remotion'
import { getTheme } from '../../lib/themes'

type StatsCardRow = {
  stat: string
  sublabel: string
  title: string
  description: string
  imageUrl?: string
}

export type StatsCardsProps = {
  rows: StatsCardRow[]
  theme: string
  title: string
  aspectRatio: string
}

// ─── Theme ───────────────────────────────────────────────────────────────────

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

// ─── Hex shape ───────────────────────────────────────────────────────────────

function hexPoints(r: number, cx: number, cy: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(' ')
}

// ─── Count-up animation ───────────────────────────────────────────────────────

function animateStat(frame: number, stat: string, startFrame: number, duration: number): string {
  const match = stat.match(/^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/)
  if (!match) return stat
  const [, prefix, numStr, suffix] = match
  const target = parseFloat(numStr)
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0
  return prefix + (target * progress).toFixed(decimals) + suffix
}

// ─── Layout constants ─────────────────────────────────────────────────────────

const INTRO_FRAMES = 48
const COUNT_UP_DURATION = 45

// Horizontal (16:9)
const H_PAGE_SIZE = 4
const H_COLUMN_WIDTH = 480
const H_HEX_SECTION = 440
const H_HEX_SIZE = 310

// Vertical (9:16)
const V_PAGE_SIZE = 1
const V_COLUMN_WIDTH = 1080
const V_HEX_SECTION = 1000
const V_HEX_SIZE = 480

// Timing (shared)
const FILL_STAGGER = 52
const SLIDE_DURATION = 38
const HOLD_AFTER_FILL = 45
const SCROLL_DURATION = 55
const HOLD_BETWEEN = 38
const TAIL_FRAMES = 50

function getLayout(isVertical: boolean) {
  return isVertical
    ? { pageSize: V_PAGE_SIZE, columnWidth: V_COLUMN_WIDTH, hexSection: V_HEX_SECTION, hexSize: V_HEX_SIZE }
    : { pageSize: H_PAGE_SIZE, columnWidth: H_COLUMN_WIDTH, hexSection: H_HEX_SECTION, hexSize: H_HEX_SIZE }
}

function fillEndFn(numCards: number, pageSize: number): number {
  return (Math.min(numCards, pageSize) - 1) * FILL_STAGGER + SLIDE_DURATION
}

export function calcStatsCardsDuration(rows: { stat?: string }[], aspectRatio?: string): number {
  const isVertical = aspectRatio === '9:16'
  const { pageSize } = getLayout(isVertical)
  const numCards = Math.min(rows.length, 12)
  if (numCards === 0) return 120
  const fe = fillEndFn(numCards, pageSize)
  const numScrolls = Math.max(0, numCards - pageSize)
  const contentEnd =
    numScrolls === 0
      ? fe
      : fe + HOLD_AFTER_FILL + (numScrolls - 1) * (SCROLL_DURATION + HOLD_BETWEEN) + SCROLL_DURATION
  return INTRO_FRAMES + contentEnd + TAIL_FRAMES
}

function cardEnterFrame(i: number, fe: number, pageSize: number): number {
  if (i < pageSize) return INTRO_FRAMES + i * FILL_STAGGER
  const s = i - pageSize
  return INTRO_FRAMES + fe + HOLD_AFTER_FILL + s * (SCROLL_DURATION + HOLD_BETWEEN)
}

function computeStripX(frame: number, numScrolls: number, fe: number, columnWidth: number): number {
  if (numScrolls === 0) return 0
  let x = 0
  for (let s = 0; s < numScrolls; s++) {
    const start = INTRO_FRAMES + fe + HOLD_AFTER_FILL + s * (SCROLL_DURATION + HOLD_BETWEEN)
    const end = start + SCROLL_DURATION
    const fromX = -s * columnWidth
    const toX = -(s + 1) * columnWidth
    if (frame >= end) {
      x = toX
    } else if (frame >= start) {
      x = interpolate(frame, [start, end], [fromX, toX], {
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

// ─── Components ───────────────────────────────────────────────────────────────

function HexStat({
  stat,
  sublabel,
  size,
  scale,
  accentColor,
  gradId,
}: {
  stat: string
  sublabel: string
  size: number
  scale: number
  accentColor: string
  gradId: string
}) {
  const accentLight = hexLighten(accentColor, 0.22)
  const rawLen = stat.replace(/\s/g, '').length
  const statFontSize =
    rawLen <= 2 ? size * 0.46 :
    rawLen === 3 ? size * 0.36 :
    rawLen === 4 ? size * 0.28 :
    rawLen <= 6 ? size * 0.22 :
    size * 0.16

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
            <stop offset="0%" stopColor={accentLight} />
            <stop offset="100%" stopColor={accentColor} />
          </linearGradient>
          <filter id={`${gradId}-sh`}>
            <feDropShadow dx="0" dy="8" stdDeviation="16" floodColor="#000" floodOpacity="0.7" />
          </filter>
        </defs>
        <polygon
          points={hexPoints(size * 0.46, size / 2, size / 2)}
          fill={`url(#${gradId})`}
          filter={`url(#${gradId}-sh)`}
          stroke={accentLight}
          strokeWidth="2"
        />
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
          color: '#ffffff',
          fontSize: statFontSize,
          fontWeight: 900,
          lineHeight: 1.0,
          letterSpacing: '-0.02em',
        }}>
          {stat}
        </span>
        <span style={{
          color: 'rgba(255,255,255,0.82)',
          fontSize: size * 0.088,
          fontWeight: 500,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          lineHeight: 1.25,
          wordBreak: 'break-word',
        }}>
          {sublabel}
        </span>
      </div>
    </div>
  )
}

function TitleIntro({ title, accentColor }: { title: string; accentColor: string }) {
  const frame = useCurrentFrame()
  const accentLight = hexLighten(accentColor, 0.3)

  const opacity = interpolate(frame, [0, 12, INTRO_FRAMES - 10, INTRO_FRAMES], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const scale = interpolate(frame, [0, 14], [0.92, 1], {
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
}: {
  rows: StatsCardRow[]
  accentColor: string
  title: string
  isVertical: boolean
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const accentLight = hexLighten(accentColor, 0.22)

  const { pageSize, columnWidth, hexSection, hexSize } = getLayout(isVertical)

  const allRows = rows.slice(0, 12)
  const numCards = allRows.length
  const numScrolls = Math.max(0, numCards - pageSize)
  const fe = fillEndFn(numCards, pageSize)
  const stripX = computeStripX(frame, numScrolls, fe, columnWidth)

  return (
    <AbsoluteFill style={{ background: '#050505', fontFamily: 'system-ui, sans-serif', overflow: 'hidden' }}>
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
          const enterFrame = cardEnterFrame(i, fe, pageSize)

          const cardX = interpolate(frame, [enterFrame, enterFrame + SLIDE_DURATION], [100, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })

          const hexScale = spring({
            frame: frame - (enterFrame + SLIDE_DURATION),
            fps,
            config: { damping: 12, stiffness: 180, mass: 0.8 },
          })

          const displayStat = animateStat(frame, row.stat, enterFrame + SLIDE_DURATION, COUNT_UP_DURATION)

          const infoOpacity = interpolate(
            frame,
            [enterFrame + SLIDE_DURATION, enterFrame + SLIDE_DURATION + 15],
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
                {/* Hex stat section */}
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
                    fontSize: isVertical ? 72 : 52,
                    fontWeight: 800,
                    color: '#ffffff',
                    lineHeight: 1.15,
                    flexShrink: 0,
                  }}>
                    {row.title}
                  </div>
                  <div style={{
                    fontSize: isVertical ? 38 : 24,
                    color: 'rgba(255,255,255,0.6)',
                    lineHeight: 1.6,
                    flexShrink: 0,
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

      {frame < INTRO_FRAMES && title && (
        <TitleIntro title={title} accentColor={accentColor} />
      )}
    </AbsoluteFill>
  )
}

export const StatsCards: React.FC<StatsCardsProps> = (props) => {
  const accentColor = resolveAccent(props.theme)
  const isVertical = props.aspectRatio === '9:16'
  return (
    <StatsCardsContent
      rows={props.rows}
      accentColor={accentColor}
      title={props.title}
      isVertical={isVertical}
    />
  )
}
