import React, { createContext, useContext } from 'react'
import { getTheme, ThemeColors } from '@/app/lib/themes'

const ThemeContext = createContext<ThemeColors>(getTheme('default'))

export const useTheme = () => useContext(ThemeContext)

export const ThemeProvider: React.FC<{ slug: string; children: React.ReactNode }> = ({
  slug,
  children,
}) => {
  const colors = getTheme(slug)
  return <ThemeContext.Provider value={colors}>{children}</ThemeContext.Provider>
}
