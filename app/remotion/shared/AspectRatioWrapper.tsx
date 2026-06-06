import React from 'react'
import { AbsoluteFill } from 'remotion'
import { useTheme } from './ThemeProvider'

export const AspectRatioWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme()
  return (
    <AbsoluteFill style={{ background: theme.background, fontFamily: 'sans-serif' }}>
      {children}
    </AbsoluteFill>
  )
}
