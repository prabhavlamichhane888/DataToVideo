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

const DEFAULT_HEX = '#8b2020'

function resolveHexColor(theme: string): string {
  return /^#[0-9a-f]{6}$/i.test(theme) ? theme : DEFAULT_HEX
}

function hexLighten(hex: string, pct: number): string {
  const c = parseInt(hex.slice(1), 16)
  const r = Math.min(255, ((c >> 16) & 0xff) + Math.round(255 * pct))
  const g = Math.min(255, ((c >> 8) & 0xff) + Math.round(255 * pct))
  const b = Math.min(255, (c & 0xff) + Math.round(255 * pct))
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

function hexPoints(r: number, cx: number, cy: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(' ')
}

function HexStat({
  stat,
  sublabel,
  size,
  scale,
  hexColor,
  gradId,
}: {
  stat: string
  sublabel: string
  size: number
  scale: number
  hexColor: string
  gradId: string
}) {
  const hexLight = hexLighten(hexColor, 0.22)
  const statFontSize =
    stat.length <= 2 ? size * 0.46 :
    stat.length === 3 ? size * 0.36 :
    stat.length === 4 ? size * 0.28 :
    size * 0.22

  return (
    <div
      style={{
        width: size,
        height: size,
        position: 'relative',
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hexLight} />
            <stop offset="100%" stopColor={hexColor} />
          </linearGradient>
          <filter id={`${gradId}-shadow`}>
            <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#000" floodOpacity="0.6" />
          </filter>
        </defs>
        <polygon
          points={hexPoints(size * 0.46, size / 2, size / 2)}
          fill={`url(#${gradId})`}
          filter={`url(#${gradId}-shadow)`}
          stroke={hexLight}
          strokeWidth="2"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '12% 4%',
          gap: 4,
        }}
      >
        <span style={{ color: '#ffffff', fontSize: statFontSize, fontWeight: 900, lineHeight: 1.0, letterSpacing: '-0.02em' }}>
          {stat}
        </span>
        <span style={{ color: 'rgba(255,255,255,0.82)', fontSize: size * 0.088, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.25, wordBreak: 'break-word' }}>
          {sublabel}
        </span>
      </div>
    </div>
  )
}

// ─── Timing constants (all in frames @ 30fps) ─────────────────────────────────
const PAGE_SIZE = 4
const COLUMN_WIDTH = 480    // 1920 / 4
const FILL_STAGGER = 52     // gap between each card entering during fill phase
const SLIDE_DURATION = 38   // how long one card takes to slide in
const HOLD_AFTER_FILL = 45  // pause after all fill cards visible
const SCROLL_DURATION = 55  // strip scroll per step — slow and smooth
const HOLD_BETWEEN = 38     // pause between scroll steps
const TAIL_FRAMES = 50      // hold at end

function fillEnd(numCards: number): number {
  const fillCards = Math.min(numCards, PAGE_SIZE)
  return (fillCards - 1) * FILL_STAGGER + SLIDE_DURATION
}

export function calcStatsCardsDuration(rows: { stat?: string }[]): number {
  const numCards = Math.min(rows.length, 8)
  if (numCards === 0) return 120
  const fe = fillEnd(numCards)
  const numScrolls = Math.max(0, numCards - PAGE_SIZE)
  if (numScrolls === 0) return fe + TAIL_FRAMES
  const lastScrollEnd = fe + HOLD_AFTER_FILL + (numScrolls - 1) * (SCROLL_DURATION + HOLD_BETWEEN) + SCROLL_DURATION
  return lastScrollEnd + TAIL_FRAMES
}

// Card enter frame for card at index i
function cardEnterFrame(i: number, fe: number): number {
  if (i < PAGE_SIZE) return i * FILL_STAGGER
  const s = i - PAGE_SIZE
  return fe + HOLD_AFTER_FILL + s * (SCROLL_DURATION + HOLD_BETWEEN)
}

// Strip translateX based on current frame — smooth step for each scroll event
function computeStripX(frame: number, numScrolls: number, fe: number): number {
  if (numScrolls === 0) return 0
  let x = 0
  for (let s = 0; s < numScrolls; s++) {
    const start = fe + HOLD_AFTER_FILL + s * (SCROLL_DURATION + HOLD_BETWEEN)
    const end = start + SCROLL_DURATION
    const fromX = -s * COLUMN_WIDTH
    const toX = -(s + 1) * COLUMN_WIDTH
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

function StatsCardsContent({ rows, hexColor }: { rows: StatsCardRow[]; hexColor: string }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const allRows = rows.slice(0, 8)
  const numCards = allRows.length
  const numScrolls = Math.max(0, numCards - PAGE_SIZE)
  const fe = fillEnd(numCards)
  const stripX = computeStripX(frame, numScrolls, fe)

  return (
    <AbsoluteFill style={{ background: '#000000', fontFamily: 'system-ui, sans-serif', overflow: 'hidden' }}>
      {/* Sliding strip — all cards in one row */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: '100%',
          width: numCards * COLUMN_WIDTH,
          display: 'flex',
          transform: `translateX(${stripX}px)`,
        }}
      >
        {allRows.map((row, i) => {
          const enterFrame = cardEnterFrame(i, fe)

          // Card slides in from right within its column
          const cardX = interpolate(frame, [enterFrame, enterFrame + SLIDE_DURATION], [100, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })

          // Hex pops after card settles
          const hexScale = spring({
            frame: frame - (enterFrame + SLIDE_DURATION),
            fps,
            config: { damping: 12, stiffness: 180, mass: 0.8 },
          })

          // Image slides in after card is in
          const imgStart = enterFrame + SLIDE_DURATION + 5
          const imgX = interpolate(frame, [imgStart, imgStart + 35], [90, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })

          const hasDivider = i < numCards - 1

          return (
            // Column clips horizontal card slide — invisible until card enters
            <div key={i} style={{ width: COLUMN_WIDTH, height: '100%', flexShrink: 0, overflow: 'hidden' }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transform: `translateX(${cardX}%)`,
                }}
              >
                {/* Dark top — hex stat */}
                <div
                  style={{
                    height: 440,
                    flexShrink: 0,
                    background: 'linear-gradient(180deg, #141414 0%, #080808 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRight: hasDivider ? '1px solid rgba(255,255,255,0.12)' : 'none',
                  }}
                >
                  <HexStat
                    stat={row.stat}
                    sublabel={row.sublabel}
                    size={310}
                    scale={hexScale}
                    hexColor={hexColor}
                    gradId={`hg-${i}`}
                  />
                </div>

                {/* Light bottom — title + description + image */}
                <div
                  style={{
                    flex: 1,
                    background: '#d6d6d6',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '28px 32px 24px',
                    gap: 12,
                    overflow: 'hidden',
                    borderRight: hasDivider ? '1px solid rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  <div style={{ fontSize: 52, fontWeight: 800, color: '#111111', lineHeight: 1.15, flexShrink: 0 }}>
                    {row.title}
                  </div>
                  <div style={{ fontSize: 24, color: '#555555', lineHeight: 1.6, flexShrink: 0 }}>
                    {row.description}
                  </div>
                  {row.imageUrl && (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                        transform: `translateX(${imgX}px)`,
                        overflow: 'hidden',
                        paddingBottom: 10,
                      }}
                    >
                      <Img src={row.imageUrl} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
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
  const hexColor = resolveHexColor(props.theme)
  return <StatsCardsContent rows={props.rows} hexColor={hexColor} />
}
