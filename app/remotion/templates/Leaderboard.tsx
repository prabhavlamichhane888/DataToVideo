import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion'
import { ThemeProvider, useTheme } from '../shared/ThemeProvider'

type LeaderboardRow = { rank: number; name: string; score: number; category: string }

export type LeaderboardProps = {
  rows: LeaderboardRow[]
  theme: string
  title: string
  aspectRatio: string
}

function LeaderboardContent({ rows, title }: { rows: LeaderboardRow[]; title: string }) {
  const frame = useCurrentFrame()
  const colors = useTheme()
  const top3 = rows.slice(0, 3)
  const rest = rows.slice(3, 10)
  const maxScore = Math.max(...rows.map((r) => Number(r.score)))

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })

  const PODIUM_ORDER = [top3[1], top3[0], top3[2]].filter(Boolean)
  const PODIUM_HEIGHTS = [140, 200, 100]
  const PODIUM_COLORS = ['#7a94b0', '#fbbf24', '#cd7f32']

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

      {/* Podium */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 24,
          marginBottom: 48,
        }}
      >
        {PODIUM_ORDER.map((row, i) => {
          if (!row) return null
          const realIdx = i === 0 ? 1 : i === 1 ? 0 : 2
          const delay = 20 + realIdx * 8
          const heightProgress = interpolate(frame, [delay, delay + 24], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.back(1.2)),
          })
          const blockH = PODIUM_HEIGHTS[i] * heightProgress
          const color = PODIUM_COLORS[i]
          const rankLabels = ['2nd', '1st', '3rd']

          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <span style={{ color, fontSize: 20, fontFamily: 'monospace' }}>
                {Number(row.score).toLocaleString()}
              </span>
              <span style={{ color: colors.textMuted, fontSize: 18 }}>{row.name}</span>
              <div
                style={{
                  width: 80,
                  height: blockH,
                  background: `${color}22`,
                  border: `2px solid ${color}55`,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  paddingBottom: 8,
                  borderRadius: '2px 2px 0 0',
                }}
              >
                <span style={{ color, fontSize: 16, fontWeight: 700 }}>{rankLabels[i]}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Rest of leaderboard */}
      {rest.map((row, i) => {
        const delay = 50 + i * 5
        const opacity = interpolate(frame, [delay, delay + 10], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
        const barW = (Number(row.score) / maxScore) * 100

        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20, opacity }}>
            <span style={{ color: colors.textMuted, fontSize: 22, width: 40, textAlign: 'right' }}>
              {row.rank}
            </span>
            <span style={{ color: colors.text, fontSize: 22, width: 240, flexShrink: 0 }}>{row.name}</span>
            <div style={{ flex: 1, height: 28, background: colors.surface, overflow: 'hidden', borderRadius: 2 }}>
              <div style={{ width: `${barW}%`, height: '100%', background: `${colors.accent}55` }} />
            </div>
            <span style={{ color: colors.textMuted, fontSize: 20, width: 120, textAlign: 'right', fontFamily: 'monospace' }}>
              {Number(row.score).toLocaleString()}
            </span>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

export const Leaderboard: React.FC<LeaderboardProps> = (props) => (
  <ThemeProvider slug={props.theme}>
    <LeaderboardContent rows={props.rows} title={props.title} />
  </ThemeProvider>
)
