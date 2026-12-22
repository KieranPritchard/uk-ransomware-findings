import { createTheme, type Theme } from 'react-data-table-component';
import type { SurfaceName } from './surfaces';

export function getDataTableTheme(surface: SurfaceName, isDark: boolean): Theme {
    const color = (shade: number) => `var(--color-${surface}-${shade})`;

    return createTheme(
        {
            text: {
                primary: color(isDark ? 300 : 700),
                secondary: color(isDark ? 400 : 500),
                disabled: isDark
                    ? 'rgba(203, 213, 225, 0.38)'
                    : 'rgba(15, 23, 42, 0.38)',
            },
            background: {
                default: isDark ? color(900) : '#ffffff',
            },
            context: {
                background: isDark ? 'rgba(255, 255, 255, 0.03)' : color(50),
                text: color(isDark ? 50 : 900),
            },
            divider: {
                default: color(isDark ? 800 : 200),
            },
            button: {
                default: color(isDark ? 300 : 700),
                focus: isDark
                    ? 'rgba(255, 255, 255, 0.24)'
                    : 'rgba(15, 23, 42, 0.24)',
                hover: isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(15, 23, 42, 0.12)',
                disabled: isDark
                    ? 'rgba(255, 255, 255, 0.38)'
                    : 'rgba(15, 23, 42, 0.38)',
            },
            selected: {
                default: isDark
                    ? 'rgba(203, 213, 225, 0.12)'
                    : 'rgba(51, 65, 85, 0.12)',
                text: color(isDark ? 50 : 900),
            },
            highlightOnHover: {
                default: isDark ? 'rgba(255, 255, 255, 0.03)' : color(50),
                text: color(isDark ? 300 : 700),
            },
            striped: {
                default: isDark ? 'rgba(255, 255, 255, 0.03)' : color(50),
                text: color(isDark ? 300 : 700),
            },
        },
        isDark ? 'dark' : 'light'
    );
}
