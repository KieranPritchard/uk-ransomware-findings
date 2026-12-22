import type { TableStyles } from 'react-data-table-component';
import type { SurfaceName } from './surfaces';

export function getCustomTableStyles(
    isDark: boolean,
    surface: SurfaceName = 'slate'
): TableStyles {
    const color = (shade: number) => `var(--color-${surface}-${shade})`;
    const borderColor = color(isDark ? 800 : 200);
    const headBg = isDark ? 'rgba(255, 255, 255, 0.03)' : color(50);
    const headText = color(isDark ? 400 : 500);
    const rowBg = isDark ? color(900) : '#ffffff';
    const rowText = color(isDark ? 300 : 700);
    const hoverBg = isDark ? 'rgba(255, 255, 255, 0.03)' : color(50);

    return {
        table: {
            style: {
                backgroundColor: rowBg,
                color: rowText,
            },
        },
        tableWrapper: {
            style: {
                backgroundColor: rowBg,
                overflowX: 'auto',
            },
        },
        headRow: {
            style: {
                backgroundColor: headBg,
                color: headText,
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: borderColor,
                minHeight: '44px',
            },
        },
        headCells: {
            style: {
                backgroundColor: 'transparent',
                color: headText,
                fontSize: '0.75rem', // text-xs
                fontWeight: 500, // font-medium
                paddingLeft: '1rem', // px-4
                paddingRight: '1rem',
                paddingTop: '0.75rem', // py-3
                paddingBottom: '0.75rem',
            },
        },
        rows: {
            style: {
                backgroundColor: rowBg,
                color: rowText,
                fontSize: '0.875rem', // text-sm
                minHeight: '48px',
                transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: borderColor,
            },
            highlightOnHoverStyle: {
                backgroundColor: hoverBg,
                color: rowText,
                borderBottomColor: borderColor,
                outline: 'none',
            },
        },
        cells: {
            style: {
                backgroundColor: 'transparent',
                color: 'inherit',
                paddingLeft: '1rem', // px-4
                paddingRight: '1rem',
                paddingTop: '0.75rem', // py-3
                paddingBottom: '0.75rem',
            },
        },
    };
}
