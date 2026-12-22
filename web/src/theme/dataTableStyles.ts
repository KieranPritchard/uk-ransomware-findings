import type { TableStyles } from 'react-data-table-component';

export function getCustomTableStyles(isDark: boolean): TableStyles {
    const borderColor = isDark ? '#1e293b' : '#e2e8f0'; // slate-800 / slate-200
    const headBg = isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc';
    const headText = isDark ? '#94a3b8' : '#64748b';    // slate-400 / slate-500

    return {
        tableWrapper: {
            style: {
                borderRadius: '0.75rem', // rounded-xl
                border: `1px solid ${borderColor}`,
                overflow: 'hidden',
            },
        },
        headRow: {
            style: {
                backgroundColor: headBg,
                borderBottomColor: borderColor,
                minHeight: '40px',
            },
        },
        headCells: {
            style: {
                fontSize: '0.75rem', // text-xs
                fontWeight: 500,     // font-medium
                color: headText,
                paddingLeft: '1rem', // px-4
                paddingRight: '1rem',
                paddingTop: '0.75rem', // py-3
                paddingBottom: '0.75rem',
            },
        },
        rows: {
            style: {
                fontSize: '0.875rem', // text-sm
                minHeight: '44px',
                transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: borderColor,
            },
        },
        cells: {
            style: {
                paddingLeft: '1rem',  // px-4
                paddingRight: '1rem',
                paddingTop: '0.75rem', // py-3
                paddingBottom: '0.75rem',
            },
        },
    };
}
