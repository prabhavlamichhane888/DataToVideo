import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion'
import { ThemeProvider, useTheme } from '../shared/ThemeProvider'

type TimelineRow = { year: number; event: string; description: string }

export type TimelineProps = {
  rows: TimelineRow[]
  theme: string
  title: string
  aspectRatio: string
}

const FRAMES_PER_EVENT = 30
const TITLE_FRAMES = 20

function TimelineContent({ rows, title }: { rows: TimelineRow[]; title: string }) {
  const frame = useCurrentFrame()
  const colors = useTheme()
  const displayRows = rows.slice(0, 10)

  const visibleCount = Math.min(
    Math.floor((frame - TITLE_FRAMES) / FRAMES_PER_EVENT) + 1,
    displayRows.length
  )

  const titleOpacity = interpolate(frame, [0, TITLE_FRAMES], [0, 1], { extrapolateRight: 'clamp' })

  return (
    <AbsoluteFill
      style={{
        background: colors.background,
        padding: '60px 80px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          color: colors.text,
          fontSize: 52,
          fontWeight: 800,
          marginBottom: 48,
          opacity: titleOpacity,
          letterSpacing: '-0.02em',
        }}
      >
        {title}
      </div>

      <div style={{ position: 'relative', paddingLeft: 48 }}>
        {/* Vertical line */}
        <div
          style={{
            position: 'absolute',
            left: 12,
            top: 8,
            width: 2,
            height: `${visibleCount * 120}px`,
            background: `${colors.accent}44`,
          }}
        />

        {displayRows.map((row, i) => {
          if (i >= visibleCount) return null

          const delay = TITLE_FRAMES + i * FRAMES_PER_EVENT
          const opacity = interpolate(frame, [delay, delay + 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          const translateX = interpolate(frame, [delay, delay + 16], [-20, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          })

          return (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 32,
                marginBottom: 40,
                opacity,
                transform: `translateX(${translateX}px)`,
              }}
            >
              {/* Dot */}
              <div
                style={{
                  position: 'absolute',
                  left: 6,
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: colors.accent,
                  border: `3px solid ${colors.background}`,
                  marginTop: 4,
                }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 20, alignItems: 'baseline' }}>
                  <span
                    style={{
                      color: colors.accent,
                      fontSize: 24,
                      fontWeight: 700,
                      fontFamily: 'monospace',
                    }}
                  >
                    {row.year}
                  </span>
                  <span style={{ color: colors.text, fontSize: 26, fontWeight: 600 }}>
                    {row.event}
                  </span>
                </div>
                <p
                  style={{
                    color: colors.textMuted,
                    fontSize: 20,
                    margin: 0,
                    lineHeight: 1.5,
                    maxWidth: 800,
                  }}
                >
                  {row.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

export const Timeline: React.FC<TimelineProps> = (props) => (
  <ThemeProvider slug={props.theme}>
    <TimelineContent rows={props.rows} title={props.title} />
  </ThemeProvider>
)
