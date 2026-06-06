import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion'
import { ThemeProvider, useTheme } from '../shared/ThemeProvider'

type RankingRow = { rank: number; name: string; value: number; unit: string }

export type RankingProps = {
  rows: RankingRow[]
  theme: string
  title: string
  aspectRatio: string
}

const DURATION_PER_ROW = 6
const TITLE_FRAMES = 20

function RankingContent({ rows, title }: { rows: RankingRow[]; title: string }) {
  const frame = useCurrentFrame()
  const colors = useTheme()
  const displayRows = rows.slice(0, 10)
  const maxVal = Math.max(...displayRows.map((r) => Number(r.value)))

  const titleOpacity = interpolate(frame, [0, TITLE_FRAMES], [0, 1], { extrapolateRight: 'clamp' })

  return (
    <AbsoluteFill
      style={{
        background: colors.background,
        padding: '72px 80px',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}
    >
      <div
        style={{
          color: colors.text,
          fontSize: 52,
          fontWeight: 800,
          marginBottom: 56,
          opacity: titleOpacity,
          letterSpacing: '-0.02em',
        }}
      >
        {title}
      </div>

      {displayRows.map((row, i) => {
        const delay = TITLE_FRAMES + i * DURATION_PER_ROW
        const progress = interpolate(frame, [delay, delay + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        })
        const rowOpacity = interpolate(frame, [delay, delay + 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
        const barWidth = (Number(row.value) / maxVal) * 100 * progress
        const isFirst = i === 0

        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              marginBottom: 28,
              opacity: rowOpacity,
            }}
          >
            <span
              style={{
                color: isFirst ? '#fbbf24' : colors.textMuted,
                fontSize: 28,
                width: 48,
                textAlign: 'right',
                flexShrink: 0,
                fontWeight: 700,
              }}
            >
              {row.rank}
            </span>
            <span
              style={{
                color: colors.text,
                fontSize: 28,
                width: 280,
                flexShrink: 0,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
              }}
            >
              {row.name}
            </span>
            <div
              style={{
                flex: 1,
                height: 40,
                background: colors.surface,
                position: 'relative',
                overflow: 'hidden',
                borderRadius: 2,
              }}
            >
              <div
                style={{
                  width: `${barWidth}%`,
                  height: '100%',
                  background: isFirst ? colors.accent : `${colors.accent}66`,
                  transition: 'none',
                }}
              />
            </div>
            <span
              style={{
                color: isFirst ? colors.accent : colors.textMuted,
                fontSize: 24,
                width: 160,
                textAlign: 'right',
                flexShrink: 0,
                fontFamily: 'monospace',
              }}
            >
              {Number(row.value).toLocaleString()} {row.unit}
            </span>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

export const Ranking: React.FC<RankingProps> = (props) => (
  <ThemeProvider slug={props.theme}>
    <RankingContent rows={props.rows} title={props.title} />
  </ThemeProvider>
)
