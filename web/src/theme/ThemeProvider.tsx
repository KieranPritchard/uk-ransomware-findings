'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { accents, type AccentName, type AccentClasses } from './accents';
import { surfaces, type SurfaceName, type SurfaceClasses } from './surfaces';

interface ThemeContextValue {
  accent: AccentName;
  a: AccentClasses;
  surface: SurfaceName;
  s: SurfaceClasses;
}

const defaultTheme: ThemeContextValue = {
  accent: 'blue',
  a: accents.blue,
  surface: 'slate',
  s: surfaces.slate,
};

const ThemeContext = createContext<ThemeContextValue>(defaultTheme);

export function ThemeProvider({
  accent = 'blue',
  surface = 'slate',
  children,
}: {
  accent?: AccentName;
  surface?: SurfaceName;
  children: React.ReactNode;
}): React.JSX.Element {
  const value = useMemo(() => {
    const safeAccent: AccentName = accent in accents ? accent : 'blue';
    const safeSurface: SurfaceName = surface in surfaces ? surface : 'slate';
    return {
      accent: safeAccent,
      a: accents[safeAccent],
      surface: safeSurface,
      s: surfaces[safeSurface],
    };
  }, [accent, surface]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
