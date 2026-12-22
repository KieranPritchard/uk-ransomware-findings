'use client';

import React, { useMemo } from 'react';
import DataTable, { type TableColumn } from 'react-data-table-component';
import { getCustomTableStyles } from '@/theme/dataTableStyles';
import { getDataTableTheme } from '@/theme/dataTableTheme';
import { useTheme } from '@/theme/ThemeProvider';
import { useIsDarkMode } from '@/components/charts/useIsDarkMode';

export interface Column<T> {
    key: string;
    header: string;
    /** Custom cell. Defaults to row[key] */
    render?: (row: T) => React.ReactNode;
    align?: 'left' | 'center' | 'right';
}

interface TableProps<T> {
    columns: Column<T>[];
    rows: T[];
    getRowKey: (row: T) => string | number;
    caption?: string;
    /** Shown instead of the body when there are no rows */
    empty?: React.ReactNode;
    className?: string;
}

export default function CustomDataTable<T>({
    columns,
    rows,
    getRowKey,
    caption,
    empty,
    className = '',
}: TableProps<T>): React.JSX.Element {
    const { s, surface } = useTheme();
    const isDark = useIsDarkMode();

    const keyedRows = useMemo(
        () => rows.map((row) => ({ ...row, __rowKey: String(getRowKey(row)) })),
        [rows, getRowKey]
    );

    const rdtColumns: TableColumn<(typeof keyedRows)[number]>[] = useMemo(
        () =>
            columns.map((c) => ({
                id: c.key,
                name: c.header,
                right: c.align === 'right',
                center: c.align === 'center',
                selector: (row) => String((row as Record<string, unknown>)[c.key] ?? ''),
                cell: c.render ? (row) => c.render!(row) : undefined,
            })),
        [columns]
    );

    const customStyles = useMemo(
        () => getCustomTableStyles(isDark, surface),
        [isDark, surface]
    );
    const tableTheme = useMemo(
        () => getDataTableTheme(surface, isDark),
        [surface, isDark]
    );

    if (rows.length === 0 && empty) return <>{empty}</>;

    const borderClasses =
        s?.tableBorder ??
        'border-slate-200 dark:border-slate-800 divide-slate-200 dark:divide-slate-800';

    return (
        <div
            className={`workspace-rdt overflow-x-auto rounded-xl border ${borderClasses} ${className}`}
            aria-label={caption}
        >
            <DataTable
                columns={rdtColumns}
                data={keyedRows}
                keyField="__rowKey"
                theme={tableTheme}
                customStyles={customStyles}
                highlightOnHover
                responsive
                noDataComponent={empty ?? undefined}
            />
        </div>
    );
}
