import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion'
import { ThemeProvider, useTheme } from '../shared/ThemeProvider'

type BarChartRaceRow = { name: string; value: number; year: number }

export type BarChartRaceProps = {
  rows: BarChartRaceRow[]
  theme: string
  title: string
  aspectRatio: string
}

function BarChartRaceContent({ rows, title }: { rows: BarChartRaceRow[]; title: string }) {
  const frame = useCurrentFrame()
  const colors = useTheme()

  const years = [...new Set(rows.map((r) => Number(r.year)))].sort((a, b) => a - b)
  const FRAMES_PER_YEAR = 24
  const currentYearIdx = Math.min(Math.floor(frame / FRAMES_PER_YEAR), years.length - 1)
  const nextYearIdx = Math.min(currentYearIdx + 1, years.length - 1)
  const yearProgress = (frame % FRAMES_PER_YEAR) / FRAMES_PER_YEAR

  const currentYear = years[currentYearIdx]
  const nextYear = years[nextYearIdx]

  const currentData = Object.fromEntries(
    rows.filter((r) => Number(r.year) === currentYear).map((r) => [r.name, Number(r.value)])
  )
  const nextData = Object.fromEntries(
    rows.filter((r) => Number(r.year) === nextYear).map((r) => [r.name, Number(r.value)])
  )

  const names = [...new Set(rows.map((r) => r.name))]
  const interpolatedValues = names.map((name) => ({
    name,
    value: interpolate(
      yearProgress,
      [0, 1],
      [currentData[name] ?? 0, nextData[name] ?? currentData[name] ?? 0]
    ),
  }))

  const sorted = [...interpolatedValues].sort((a, b) => b.value - a.value).slice(0, 10)
  const maxVal = sorted[0]?.value || 1

  const displayYear = interpolate(
    frame,
    [0, years.length * FRAMES_PER_YEAR],
    [years[0], years[years.length - 1]],
    { extrapolateRight: 'clamp' }
  )

  const ACCENT_COLORS = [
    colors.accent,
    '#ff6b35',
    '#a855f7',
    '#fbbf24',
    '#00e87a',
    '#f43f5e',
    '#06b6d4',
    '#84cc16',
    '#fb923c',
    '#a78bfa',
  ]

  return (
    <AbsoluteFill
      style={{
        background: colors.background,
        padding: '60px 80px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 48 }}>
        <div style={{ color: colors.text, fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em' }}>
          {title}
        </div>
        <div
          style={{
            color: colors.accent,
            fontSize: 72,
            fontWeight: 800,
            fontFamily: 'monospace',
            opacity: 0.9,
          }}
        >
          {Math.round(displayYear)}
        </div>
      </div>

      {sorted.map((item, i) => {
        const barProgress = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })
        const barW = (item.value / maxVal) * 100 * barProgress
        const color = ACCENT_COLORS[i % ACCENT_COLORS.length]

        return (
          <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
            <span
              style={{
                color,
                fontSize: 22,
                width: 240,
                flexShrink: 0,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
              }}
            >
              {item.name}
            </span>
            <div
              style={{
                flex: 1,
                height: 36,
                background: colors.surface,
                overflow: 'hidden',
                borderRadius: 2,
              }}
            >
              <div
                style={{
                  width: `${barW}%`,
                  height: '100%',
                  background: color,
                  transition: 'none',
                }}
              />
            </div>
            <span
              style={{
                color,
                fontSize: 20,
                width: 140,
                textAlign: 'right',
                fontFamily: 'monospace',
                flexShrink: 0,
              }}
            >
              {Math.round(item.value).toLocaleString()}
            </span>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

export const BarChartRace: React.FC<BarChartRaceProps> = (props) => (
  <ThemeProvider slug={props.theme}>
    <BarChartRaceContent rows={props.rows} title={props.title} />
  </ThemeProvider>
)
