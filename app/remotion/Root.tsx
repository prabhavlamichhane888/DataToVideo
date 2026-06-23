import React from 'react'
import { Composition } from 'remotion'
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
      id="stats-cards"
      component={StatsCards}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={240}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => ({
        durationInFrames: calcStatsCardsDuration(props.rows, props.aspectRatio, props.cardSize, props.durationSecs, undefined, undefined, undefined, props.animation?.sequential, undefined, props.layoutMode),
        width: props.aspectRatio === '9:16' ? 1080 : 1920,
        height: props.aspectRatio === '9:16' ? 1920 : 1080,
      })}
    />
  </>
)
