import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion'
import { ThemeProvider, useTheme } from '../shared/ThemeProvider'

type ComparisonRow = { name: string; metric_1: number; metric_2: number; metric_3: number }

export type ComparisonProps = {
  rows: ComparisonRow[]
  theme: string
  title: string
  aspectRatio: string
}

const METRIC_COLORS = ['#00d4ff', '#a855f7', '#fbbf24']
const METRIC_LABELS = ['Metric 1', 'Metric 2', 'Metric 3']

function ComparisonContent({ rows, title }: { rows: ComparisonRow[]; title: string }) {
  const frame = useCurrentFrame()
  const colors = useTheme()
  const displayRows = rows.slice(0, 10)

  const allValues = displayRows.flatMap((r) => [
    Number(r.metric_1),
    Number(r.metric_2),
    Number(r.metric_3),
  ])
  const maxVal = Math.max(...allValues)

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })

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
          marginBottom: 40,
          opacity: titleOpacity,
          letterSpacing: '-0.02em',
        }}
      >
        {title}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 32, marginBottom: 40 }}>
        {METRIC_LABELS.map((label, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 16, height: 16, background: METRIC_COLORS[i], borderRadius: 2 }} />
            <span style={{ color: colors.textMuted, fontSize: 18 }}>{label}</span>
          </div>
        ))}
      </div>

      {displayRows.map((row, i) => {
        const delay = 20 + i * 8
        const rowOpacity = interpolate(frame, [delay, delay + 12], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })

        return (
          <div key={i} style={{ marginBottom: 32, opacity: rowOpacity }}>
            <div style={{ color: colors.text, fontSize: 24, fontWeight: 600, marginBottom: 10 }}>
              {row.name}
            </div>
            {(['metric_1', 'metric_2', 'metric_3'] as const).map((metric, mi) => {
              const val = Number(row[metric])
              const barDelay = delay + mi * 4
              const barProgress = interpolate(frame, [barDelay, barDelay + 18], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              })
              return (
                <div key={mi} style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                  <div
                    style={{
                      flex: 1,
                      height: 28,
                      background: colors.surface,
                      overflow: 'hidden',
                      borderRadius: 2,
                    }}
                  >
                    <div
                      style={{
                        width: `${(val / maxVal) * 100 * barProgress}%`,
                        height: '100%',
                        background: METRIC_COLORS[mi],
                      }}
                    />
                  </div>
                  <span
                    style={{
                      color: METRIC_COLORS[mi],
                      fontSize: 20,
                      width: 120,
                      textAlign: 'right',
                      fontFamily: 'monospace',
                    }}
                  >
                    {val.toLocaleString()}
                  </span>
                </div>
              )
            })}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

export const Comparison: React.FC<ComparisonProps> = (props) => (
  <ThemeProvider slug={props.theme}>
    <ComparisonContent rows={props.rows} title={props.title} />
  </ThemeProvider>
)
