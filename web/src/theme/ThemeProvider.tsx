'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { accents, type AccentName, type AccentClasses } from './accents';
import { surfaces, type SurfaceName, type SurfaceClasses } from './surfaces';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'theme-mode';

interface ThemeContextValue {
  accent: AccentName;
  a: AccentClasses;
  surface: SurfaceName;
  s: SurfaceClasses;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setThemeMode: (mode: ThemeMode) => void;
}

const defaultTheme: ThemeContextValue = {
  accent: 'blue',
  a: accents.blue,
  surface: 'slate',
  s: surfaces.slate,
  themeMode: 'system',
  resolvedTheme: 'dark',
  setThemeMode: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(defaultTheme);

let memoryThemeMode: ThemeMode | null = null;
const themeListeners = new Set<() => void>();

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readStoredThemeMode(fallback: ThemeMode): ThemeMode {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isThemeMode(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return memoryThemeMode ?? fallback;
}

function subscribeThemeMode(listener: () => void): () => void {
  themeListeners.add(listener);
  const onStorage = (event: StorageEvent): void => {
    if (event.key === STORAGE_KEY) {
      memoryThemeMode = null;
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function subscribeSystemTheme(listener: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', listener);
  return () => mq.removeEventListener('change', listener);
}

function applyThemeClass(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
}

export function ThemeProvider({
  accent = 'blue',
  surface = 'slate',
  defaultThemeMode = 'system',
  children,
}: {
  accent?: AccentName;
  surface?: SurfaceName;
  defaultThemeMode?: ThemeMode;
  children: React.ReactNode;
}): React.JSX.Element {
  const getThemeModeSnapshot = useCallback(
    () => readStoredThemeMode(defaultThemeMode),
    [defaultThemeMode],
  );
  const getThemeModeServerSnapshot = useCallback(
    () => defaultThemeMode,
    [defaultThemeMode],
  );

  const themeMode = useSyncExternalStore(
    subscribeThemeMode,
    getThemeModeSnapshot,
    getThemeModeServerSnapshot,
  );
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemTheme,
    () => 'dark' as ResolvedTheme,
  );

  const resolvedTheme: ResolvedTheme =
    themeMode === 'system' ? systemTheme : themeMode;

  // Applies the theme from the browser, not the server snapshot
  useEffect(() => {
    const mode = readStoredThemeMode(defaultThemeMode);
    applyThemeClass(mode === 'system' ? getSystemTheme() : mode);
  }, [resolvedTheme, defaultThemeMode]);

  const setThemeMode = useCallback((mode: ThemeMode): void => {
    memoryThemeMode = mode;
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors
    }
    const nextResolved = mode === 'system' ? getSystemTheme() : mode;
    applyThemeClass(nextResolved);
    themeListeners.forEach((listener) => listener());
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const safeAccent: AccentName = accent in accents ? accent : 'blue';
    const safeSurface: SurfaceName = surface in surfaces ? surface : 'slate';
    return {
      accent: safeAccent,
      a: accents[safeAccent],
      surface: safeSurface,
      s: surfaces[safeSurface],
      themeMode,
      resolvedTheme,
      setThemeMode,
    };
  }, [accent, surface, themeMode, resolvedTheme, setThemeMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

/**
 * Drop into <head> in app/layout.tsx to apply the saved/system theme class
 * before first paint and avoid a flash of unstyled theme.
 */
export function ThemeScript(): React.JSX.Element {
  const script = `
    (function () {
      try {
        var mode = localStorage.getItem('${STORAGE_KEY}') || 'system';
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        var resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
        var root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(resolved);
        root.style.colorScheme = resolved;
      } catch (_) {}
    })();
  `;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}