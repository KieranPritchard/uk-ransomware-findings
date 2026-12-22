'use client';

import { createTheme, type Theme } from 'react-data-table-component';

export interface TableThemeTokens {
    tableBorder?: string;
    tableHeadBg?: string;
    tableHeadText?: string;
    tableRowHover?: string;
    tableBackground?: string;
    textSecondary?: string;
    textPrimary?: string;
}

/**
 * Registers light and dark custom themes matching your Table component's slate palette.
 * Call this once on app/provider mount or pass overrides from useTheme().
 */
export function registerDataTableThemes(tokens?: {
    light?: TableThemeTokens;
    dark?: TableThemeTokens;
}) {
    // Matches: border-slate-200, bg-slate-50, text-slate-500, text-slate-700
    createTheme(
        'custom-light',
        {
            text: {
                primary: tokens?.light?.textSecondary ?? '#334155',   // slate-700
                secondary: tokens?.light?.tableHeadText ?? '#64748b', // slate-500
                disabled: 'rgba(15, 23, 42, 0.38)',
            },
            background: {
                default: tokens?.light?.tableBackground ?? '#ffffff',
            },
            context: {
                background: tokens?.light?.tableHeadBg ?? '#f8fafc',  // slate-50
                text: tokens?.light?.textPrimary ?? '#0f172a',        // slate-900
            },
            divider: {
                default: tokens?.light?.tableBorder ?? '#e2e8f0',     // slate-200
            },
            action: {
                button: 'rgba(15, 23, 42, 0.54)',
                hover: tokens?.light?.tableRowHover ?? '#f8fafc',     // slate-50
                disabled: 'rgba(15, 23, 42, 0.12)',
            },
            button: {
                default: '#334155',
                focus: 'rgba(15, 23, 42, 0.24)',
                hover: 'rgba(15, 23, 42, 0.12)',
                disabled: 'rgba(15, 23, 42, 0.38)',
            },
            selected: {
                default: 'rgba(51, 65, 85, 0.12)',
                text: '#0f172a',
            },
            highlightOnHover: {
                default: tokens?.light?.tableRowHover ?? '#f8fafc',   // slate-50
                text: tokens?.light?.textSecondary ?? '#334155',      // slate-700
            },
            striped: {
                default: '#f8fafc',
                text: tokens?.light?.textSecondary ?? '#334155',
            },
        } as Theme,
        'light'
    );

    // Matches: border-slate-800, bg-white/[0.03], text-slate-400, text-slate-300
    createTheme(
        'custom-dark',
        {
            text: {
                primary: tokens?.dark?.textSecondary ?? '#cbd5e1',    // slate-300
                secondary: tokens?.dark?.tableHeadText ?? '#94a3b8',  // slate-400
                disabled: 'rgba(203, 213, 225, 0.38)',
            },
            background: {
                default: tokens?.dark?.tableBackground ?? '#0f172a',  // slate-900
            },
            context: {
                background: tokens?.dark?.tableHeadBg ?? 'rgba(255, 255, 255, 0.03)',
                text: tokens?.dark?.textPrimary ?? '#f8fafc',         // slate-50
            },
            divider: {
                default: tokens?.dark?.tableBorder ?? '#1e293b',      // slate-800
            },
            action: {
                button: 'rgba(255, 255, 255, 0.54)',
                hover: tokens?.dark?.tableRowHover ?? 'rgba(255, 255, 255, 0.03)',
                disabled: 'rgba(255, 255, 255, 0.18)',
            },
            button: {
                default: '#cbd5e1',
                focus: 'rgba(255, 255, 255, 0.24)',
                hover: 'rgba(255, 255, 255, 0.12)',
                disabled: 'rgba(255, 255, 255, 0.38)',
            },
            selected: {
                default: 'rgba(203, 213, 225, 0.12)',
                text: '#f8fafc',
            },
            highlightOnHover: {
                default: tokens?.dark?.tableRowHover ?? 'rgba(255, 255, 255, 0.03)',
                text: tokens?.dark?.textSecondary ?? '#cbd5e1',       // slate-300
            },
            striped: {
                default: 'rgba(255, 255, 255, 0.03)',
                text: tokens?.dark?.textSecondary ?? '#cbd5e1',
            },
        } as Theme,
        'dark'
    );
}
