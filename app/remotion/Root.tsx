import React from 'react'
import { Composition } from 'remotion'
import { Ranking } from './templates/Ranking'
import { Leaderboard } from './templates/Leaderboard'
import { Comparison } from './templates/Comparison'
import { BarChartRace } from './templates/BarChartRace'
import { Timeline } from './templates/Timeline'
import { StatsCards, calcStatsCardsDuration } from './templates/StatsCards'

const DEFAULT_PROPS = {
  rows: [],
  theme: 'default',
  title: 'Preview',
  aspectRatio: '16:9',
}

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="ranking"
      component={Ranking}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={180}
      defaultProps={DEFAULT_PROPS}
    />
    <Composition
      id="leaderboard"
      component={Leaderboard}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={180}
      defaultProps={DEFAULT_PROPS}
    />
    <Composition
      id="comparison"
      component={Comparison}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={180}
      defaultProps={DEFAULT_PROPS}
    />
    <Composition
      id="bar-chart-race"
      component={BarChartRace}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={300}
      defaultProps={DEFAULT_PROPS}
    />
    <Composition
      id="timeline"
      component={Timeline}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={360}
      defaultProps={DEFAULT_PROPS}
    />
    <Composition
      id="stats-cards"
      component={StatsCards}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={240}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => ({
        durationInFrames: calcStatsCardsDuration(props.rows),
      })}
    />
  </>
)
