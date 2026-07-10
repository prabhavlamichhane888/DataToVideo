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
      calculateMetadata={({ props }) => {
        const io = props.introOutro
        const introActive = !!io?.introEnabled && io?.introMode === 'text'
        const outroActive = !!io?.outroEnabled && io?.outroMode === 'text'
        const customIntroFrames = introActive ? Math.max(1, Math.round((io?.introDurationSecs ?? 3) * 30)) : 0
        const outroFrames = outroActive ? Math.max(1, Math.round((io?.outroDurationSecs ?? 3) * 30)) : 0

        return {
          // Was: staggerFrames/animSpeed/showIntro/scrollSpeed hardcoded to `undefined`
          // instead of the project's real animation config — only bit in "auto duration"
          // mode, silently falling back to defaults and diverging from what the
          // composition itself actually renders. Fixed here to forward the real values,
          // now also needed for intro/outro's own duration math to be correct.
          durationInFrames: calcStatsCardsDuration(
            props.rows, props.aspectRatio, props.cardSize, props.durationSecs,
            props.animation?.staggerFrames, props.animation?.animSpeed, props.animation?.showIntro,
            props.animation?.sequential, props.animation?.scrollSpeed, props.layoutMode,
            customIntroFrames, outroFrames, props.animation?.slideDirection === 'conveyor',
          ),
          width: props.aspectRatio === '9:16' ? 1080 : 1920,
          height: props.aspectRatio === '9:16' ? 1920 : 1080,
        }
      }}
    />
  </>
)
