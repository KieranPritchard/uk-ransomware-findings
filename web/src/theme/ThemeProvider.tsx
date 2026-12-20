'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { accents, type AccentName, type AccentClasses } from './accents';

export type Theme = AccentName;

interface ThemeContextValue {
    accent: AccentName;
    a: AccentClasses;
}

const defaultTheme: ThemeContextValue = { accent: 'blue', a: accents.blue };
const ThemeContext = createContext<ThemeContextValue>(defaultTheme);

export function ThemeProvider({
    accent = 'blue',
    children,
}: {
    accent?: Theme;
    children: React.ReactNode;
}): React.JSX.Element {
    const value = useMemo(() => ({ accent, a: accents[accent] }), [accent]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
    return useContext(ThemeContext);
}