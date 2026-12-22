'use client';

import React, { useCallback, useMemo, useState } from 'react';
import DataTable, { type TableColumn } from 'react-data-table-component';
import { getCustomTableStyles } from '@/theme/dataTableStyles';
import { getDataTableTheme } from '@/theme/dataTableTheme';
import { useTheme } from '@/theme/ThemeProvider';
import { useIsDarkMode } from '@/components/charts/useIsDarkMode';

type SortablePrimitive = string | number | boolean;
type ExportPrimitive = string | number | boolean | null | undefined;
type EditablePrimitive = string | number | boolean | null | undefined;

export interface ColumnFilterOption {
    label: string;
    value: string;
}

export interface Column<T> {
    key: string;
    header: string;
    /** Custom cell. Defaults to row[key] */
    render?: (row: T) => React.ReactNode;
    align?: 'left' | 'center' | 'right';
    /** Enable column sorting (defaults to true) */
    sortable?: boolean;
    /** Raw value used for sorting (e.g. numeric amount or timestamp instead of formatted text) */
    sortValue?: (row: T) => SortablePrimitive | Date | null | undefined;
    /** Include this column in global search (defaults to true) */
    searchable?: boolean;
    /** Enable a per-column filter control above the table */
    filterable?: boolean;
    filterType?: 'text' | 'select' | 'number';
    filterPlaceholder?: string;
    filterOptions?: ColumnFilterOption[];
    /** Custom text/value used for searching & filtering this column */
    filterValue?: (row: T) => string | number | null | undefined;
    /** Include this column in exports (defaults to true) */
    exportable?: boolean;
    /** Clean value used for CSV/JSON export instead of rendered JSX */
    exportValue?: (row: T) => ExportPrimitive | Date;
    /** Allow inline editing for this column */
    editable?: boolean;
    editType?: 'text' | 'number' | 'select';
    editOptions?: ColumnFilterOption[];
    editPlaceholder?: string;
    /** Raw value used to seed the edit control (defaults to row[key]) */
    editValue?: (row: T) => EditablePrimitive;
    /** Return an error message to block saving, or null/undefined if valid */
    validateEdit?: (value: string, row: T) => string | null | undefined;
}

interface TableProps<T> {
    columns: Column<T>[];
    rows: T[];
    getRowKey: (row: T) => string | number;
    caption?: string;
    /** Shown instead of the body when there are no rows */
    empty?: React.ReactNode;
    className?: string;

    /** Show the search bar above the table (defaults to true) */
    searchable?: boolean;
    searchPlaceholder?: string;
    /** Controlled search query; omit for internal state */
    searchQuery?: string;
    onSearchQueryChange?: (query: string) => void;
    /** Custom predicate overriding default filtering */
    filterRow?: (
        row: T,
        normalizedQuery: string,
        columnFilters: Record<string, string>
    ) => boolean;

    /** Alignment of the filter/search bar above the table */
    filterBarAlign?: 'left' | 'center' | 'right';

    /** Enable pagination (defaults to true) */
    pagination?: boolean;
    paginationPerPage?: number;
    paginationRowsPerPageOptions?: number[];
    paginationDefaultPage?: number;
    paginationServer?: boolean;
    paginationTotalRows?: number;
    onChangePage?: (page: number, totalRows: number) => void;
    onChangeRowsPerPage?: (currentRowsPerPage: number, currentPage: number) => void;
    resetPaginationOnFilter?: boolean;

    /** Export toolbar controls */
    exportable?: boolean;
    exportFormats?: ('csv' | 'json')[];
    exportFilename?: string;
    exportScope?: 'filtered' | 'all';
    exportHeaders?: boolean;

    /** Inline editing callbacks */
    onRowSave?: (
        rowKey: string,
        changes: Partial<T>,
        updatedRow: T,
        originalRow: T
    ) => Promise<void> | void;
    onRowCancel?: (row: T) => void;
    editActionHeader?: string;

    /** Initial sort column key */
    defaultSortFieldId?: string;
    defaultSortAsc?: boolean;
}

type KeyedRow<T> = T & { __rowKey: string };

function normalizeSortValue(
    value: SortablePrimitive | Date | null | undefined
): SortablePrimitive {
    if (value == null) return '';
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string') return value.toLowerCase();
    return value;
}

function defaultSort<T>(
    col: Column<T>,
    rowA: KeyedRow<T>,
    rowB: KeyedRow<T>
): number {
    const rawA = col.sortValue
        ? col.sortValue(rowA)
        : ((rowA as Record<string, unknown>)[col.key] as SortablePrimitive | null | undefined);
    const rawB = col.sortValue
        ? col.sortValue(rowB)
        : ((rowB as Record<string, unknown>)[col.key] as SortablePrimitive | null | undefined);

    const a = normalizeSortValue(rawA);
    const b = normalizeSortValue(rawB);

    if (a === b) return 0;
    if (a === '') return 1;
    if (b === '') return -1;
    return a > b ? 1 : -1;
}

function getColumnFilterRaw<T>(col: Column<T>, row: T): string | number | null | undefined {
    if (col.filterValue) return col.filterValue(row);
    const val = (row as Record<string, unknown>)[col.key];
    if (val instanceof Date) return val.toISOString();
    return val as string | number | null | undefined;
}

function getColumnExportRaw<T>(col: Column<T>, row: T): ExportPrimitive | Date {
    if (col.exportValue) return col.exportValue(row);
    return (row as Record<string, unknown>)[col.key] as ExportPrimitive | Date;
}

function getColumnEditRaw<T>(col: Column<T>, row: T): string {
    const raw = col.editValue
        ? col.editValue(row)
        : ((row as Record<string, unknown>)[col.key] as EditablePrimitive);
    return raw == null ? '' : String(raw);
}

function coerceEditedValue(
    colKey: string,
    rawDraft: string,
    originalValue: unknown,
    editType?: 'text' | 'number' | 'select'
): unknown {
    if (editType === 'number') {
        if (rawDraft.trim() === '') return null;
        const parsed = Number(rawDraft);
        return Number.isNaN(parsed) ? rawDraft : parsed;
    }
    if (typeof originalValue === 'boolean') {
        return rawDraft === 'true';
    }
    if (typeof originalValue === 'number' && editType !== 'text') {
        const parsed = Number(rawDraft);
        return Number.isNaN(parsed) ? rawDraft : parsed;
    }
    void colKey;
    return rawDraft;
}

function escapeCsvCell(value: ExportPrimitive | Date): string {
    if (value == null) return '';
    const raw = value instanceof Date ? value.toISOString() : String(value);
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    if (/[",\r\n]/.test(safe)) {
        return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
}

function downloadBlob(content: string, mimeType: string, filename: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}

export default function CustomDataTable<T>({
    columns,
    rows,
    getRowKey,
    caption,
    empty,
    className = '',
    searchable = true,
    searchPlaceholder = 'Search...',
    searchQuery,
    onSearchQueryChange,
    filterRow,
    filterBarAlign = 'left',
    pagination = true,
    paginationPerPage = 10,
    paginationRowsPerPageOptions = [10, 25, 50, 100],
    paginationDefaultPage = 1,
    paginationServer = false,
    paginationTotalRows,
    onChangePage,
    onChangeRowsPerPage,
    resetPaginationOnFilter = true,
    exportable = true,
    exportFormats = ['csv', 'json'],
    exportFilename = 'table-export',
    exportScope = 'filtered',
    exportHeaders = true,
    onRowSave,
    onRowCancel,
    editActionHeader = 'Actions',
    defaultSortFieldId,
    defaultSortAsc = true,
}: TableProps<T>): React.JSX.Element {
    const { s, surface } = useTheme();
    const isDark = useIsDarkMode();

    const [internalQuery, setInternalQuery] = useState('');
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
    const [prevFilterSignature, setPrevFilterSignature] = useState('');
    const [resetPaginationToggle, setResetPaginationToggle] = useState(false);

    const [editingRowKey, setEditingRowKey] = useState<string | null>(null);
    const [draftValues, setDraftValues] = useState<Record<string, string>>({});
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [savingRowKey, setSavingRowKey] = useState<string | null>(null);

    const query = searchQuery ?? internalQuery;
    const setQuery = useCallback(
        (next: string) => {
            if (onSearchQueryChange) {
                onSearchQueryChange(next);
            } else {
                setInternalQuery(next);
            }
        },
        [onSearchQueryChange]
    );

    const keyedRows: KeyedRow<T>[] = useMemo(
        () => rows.map((row) => ({ ...row, __rowKey: String(getRowKey(row)) })),
        [rows, getRowKey]
    );

    const editableColumns = useMemo(
        () => columns.filter((c) => c.editable),
        [columns]
    );

    const hasInlineEditing = Boolean(onRowSave) && editableColumns.length > 0;

    const searchableColumns = useMemo(
        () => columns.filter((c) => c.searchable !== false),
        [columns]
    );

    const filterableColumns = useMemo(
        () => columns.filter((c) => c.filterable),
        [columns]
    );

    const exportableColumns = useMemo(
        () => columns.filter((c) => c.exportable !== false),
        [columns]
    );

    const activeFilterSignature = useMemo(
        () =>
            JSON.stringify({
                q: query.trim().toLowerCase(),
                cols: columnFilters,
            }),
        [query, columnFilters]
    );

    // Adjust pagination reset during render instead of calling setState inside useEffect
    if (
        resetPaginationOnFilter &&
        pagination &&
        !paginationServer &&
        activeFilterSignature !== prevFilterSignature
    ) {
        setPrevFilterSignature(activeFilterSignature);
        setResetPaginationToggle((prev) => !prev);
    }

    const filteredRows = useMemo(() => {
        if (paginationServer) return keyedRows;

        const q = query.trim().toLowerCase();
        const activeColEntries = Object.entries(columnFilters).filter(
            ([, v]) => v.trim() !== ''
        );

        if (!q && activeColEntries.length === 0) return keyedRows;

        if (filterRow) {
            return keyedRows.filter((row) => filterRow(row, q, columnFilters));
        }

        return keyedRows.filter((row) => {
            if (q) {
                const matchesGlobal = searchableColumns.some((col) => {
                    const raw = getColumnFilterRaw(col, row);
                    if (raw == null) return false;
                    return String(raw).toLowerCase().includes(q);
                });
                if (!matchesGlobal) return false;
            }

            for (const [colKey, filterVal] of activeColEntries) {
                const col = columns.find((c) => c.key === colKey);
                if (!col) continue;
                const raw = getColumnFilterRaw(col, row);
                if (raw == null) return false;

                if (col.filterType === 'select') {
                    if (String(raw) !== filterVal) return false;
                } else if (col.filterType === 'number') {
                    const target = Number(filterVal);
                    const actual = Number(raw);
                    if (Number.isNaN(target) || actual !== target) return false;
                } else {
                    if (!String(raw).toLowerCase().includes(filterVal.trim().toLowerCase())) {
                        return false;
                    }
                }
            }

            return true;
        });
    }, [
        paginationServer,
        keyedRows,
        query,
        columnFilters,
        filterRow,
        searchableColumns,
        columns,
    ]);

    const startEditing = useCallback(
        (row: KeyedRow<T>) => {
            const initialDraft: Record<string, string> = {};
            for (const col of editableColumns) {
                initialDraft[col.key] = getColumnEditRaw(col, row);
            }
            setEditingRowKey(row.__rowKey);
            setDraftValues(initialDraft);
            setFieldErrors({});
        },
        [editableColumns]
    );

    const cancelEditing = useCallback(
        (row: KeyedRow<T>) => {
            setEditingRowKey((current) => (current === row.__rowKey ? null : current));
            setDraftValues({});
            setFieldErrors({});
            onRowCancel?.(row);
        },
        [onRowCancel]
    );

    const saveEditing = useCallback(
        async (row: KeyedRow<T>) => {
            if (!onRowSave) return;

            const nextErrors: Record<string, string> = {};
            for (const col of editableColumns) {
                const draft = draftValues[col.key] ?? getColumnEditRaw(col, row);
                const err = col.validateEdit?.(draft, row);
                if (err) nextErrors[col.key] = err;
            }

            if (Object.keys(nextErrors).length > 0) {
                setFieldErrors(nextErrors);
                return;
            }

            const changes: Record<string, unknown> = {};
            for (const col of editableColumns) {
                const originalVal = (row as Record<string, unknown>)[col.key];
                const draft = draftValues[col.key] ?? getColumnEditRaw(col, row);
                const coerced = coerceEditedValue(col.key, draft, originalVal, col.editType);
                if (coerced !== originalVal) {
                    changes[col.key] = coerced;
                }
            }

            const { __rowKey: rowKey, ...originalRow } = row;
            const updatedRow = {
                ...(originalRow as T),
                ...(changes as Partial<T>),
            };

            setSavingRowKey(rowKey);
            try {
                await onRowSave(rowKey, changes as Partial<T>, updatedRow, originalRow as T);
                setEditingRowKey(null);
                setDraftValues({});
                setFieldErrors({});
            } finally {
                setSavingRowKey(null);
            }
        },
        [draftValues, editableColumns, onRowSave]
    );

    const rdtColumns: TableColumn<KeyedRow<T>>[] = useMemo(() => {
        const editInputClasses =
            'w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

        const mapped: TableColumn<KeyedRow<T>>[] = columns.map((c) => {
            const isSortable = c.sortable ?? true;
            return {
                id: c.key,
                name: c.header,
                right: c.align === 'right',
                center: c.align === 'center',
                sortable: isSortable,
                selector: (row) => {
                    const val = c.sortValue
                        ? c.sortValue(row)
                        : (row as Record<string, unknown>)[c.key];
                    if (val instanceof Date) return val.getTime();
                    return (val as string | number | boolean | null | undefined) ?? '';
                },
                sortFunction: isSortable
                    ? (rowA, rowB) => defaultSort(c, rowA, rowB)
                    : undefined,
                cell: (row) => {
                    const isEditingRow = hasInlineEditing && editingRowKey === row.__rowKey;

                    if (isEditingRow && c.editable) {
                        const value = draftValues[c.key] ?? getColumnEditRaw(c, row);
                        const error = fieldErrors[c.key];

                        const handleKeyDown = (
                            e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>
                        ) => {
                            if (e.key === 'Escape') {
                                e.preventDefault();
                                cancelEditing(row);
                            } else if (e.key === 'Enter' && c.editType !== 'select') {
                                e.preventDefault();
                                void saveEditing(row);
                            }
                        };

                        return (
                            <div className="w-full py-1">
                                {c.editType === 'select' && c.editOptions ? (
                                    <select
                                        value={value}
                                        disabled={savingRowKey === row.__rowKey}
                                        onChange={(e) => {
                                            const nextVal = e.target.value;
                                            setDraftValues((prev) => ({
                                                ...prev,
                                                [c.key]: nextVal,
                                            }));
                                            setFieldErrors((prev) => {
                                                const copy = { ...prev };
                                                delete copy[c.key];
                                                return copy;
                                            });
                                        }}
                                        onKeyDown={handleKeyDown}
                                        aria-label={`Edit ${c.header}`}
                                        className={editInputClasses}
                                    >
                                        {c.editOptions.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type={c.editType === 'number' ? 'number' : 'text'}
                                        value={value}
                                        disabled={savingRowKey === row.__rowKey}
                                        placeholder={c.editPlaceholder ?? c.header}
                                        onChange={(e) => {
                                            const nextVal = e.target.value;
                                            setDraftValues((prev) => ({
                                                ...prev,
                                                [c.key]: nextVal,
                                            }));
                                            setFieldErrors((prev) => {
                                                const copy = { ...prev };
                                                delete copy[c.key];
                                                return copy;
                                            });
                                        }}
                                        onKeyDown={handleKeyDown}
                                        aria-label={`Edit ${c.header}`}
                                        className={`${editInputClasses} ${
                                            error ? 'border-rose-500 dark:border-rose-500' : ''
                                        }`}
                                    />
                                )}
                                {error && (
                                    <p className="mt-0.5 text-[11px] text-rose-600 dark:text-rose-400">
                                        {error}
                                    </p>
                                )}
                            </div>
                        );
                    }

                    return c.render
                        ? c.render(row)
                        : ((row as Record<string, unknown>)[c.key] as React.ReactNode);
                },
            };
        });

        if (hasInlineEditing) {
            mapped.push({
                id: '__inline_actions',
                name: editActionHeader,
                right: true,
                sortable: false,
                cell: (row) => {
                    const isEditingRow = editingRowKey === row.__rowKey;
                    const isSaving = savingRowKey === row.__rowKey;

                    if (isEditingRow) {
                        return (
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => void saveEditing(row)}
                                    className="rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                                >
                                    {isSaving ? 'Saving...' : 'Save'}
                                </button>
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => cancelEditing(row)}
                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>
                            </div>
                        );
                    }

                    return (
                        <button
                            type="button"
                            disabled={editingRowKey !== null && editingRowKey !== row.__rowKey}
                            onClick={() => startEditing(row)}
                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Edit
                        </button>
                    );
                },
            });
        }

        return mapped;
    }, [
        columns,
        hasInlineEditing,
        editActionHeader,
        editingRowKey,
        savingRowKey,
        draftValues,
        fieldErrors,
        cancelEditing,
        saveEditing,
        startEditing,
    ]);

    const customStyles = useMemo(
        () => getCustomTableStyles(isDark, surface),
        [isDark, surface]
    );
    const tableTheme = useMemo(
        () => getDataTableTheme(surface, isDark),
        [surface, isDark]
    );

    const hasActiveFilters =
        Boolean(query.trim()) ||
        Object.values(columnFilters).some((v) => v.trim() !== '');

    const clearAllFilters = useCallback(() => {
        setQuery('');
        setColumnFilters({});
    }, [setQuery]);

    const rowsToExport = exportScope === 'all' ? keyedRows : filteredRows;

    const handleExportCsv = useCallback(() => {
        const lines: string[] = [];
        if (exportHeaders) {
            lines.push(exportableColumns.map((col) => escapeCsvCell(col.header)).join(','));
        }
        for (const row of rowsToExport) {
            const cells = exportableColumns.map((col) =>
                escapeCsvCell(getColumnExportRaw(col, row))
            );
            lines.push(cells.join(','));
        }
        downloadBlob(
            `\uFEFF${lines.join('\r\n')}`,
            'text/csv;charset=utf-8;',
            `${exportFilename}.csv`
        );
    }, [exportHeaders, exportableColumns, rowsToExport, exportFilename]);

    const handleExportJson = useCallback(() => {
        const payload = rowsToExport.map((row) => {
            const record: Record<string, unknown> = {};
            for (const col of exportableColumns) {
                const val = getColumnExportRaw(col, row);
                record[col.key] = val instanceof Date ? val.toISOString() : val;
            }
            return record;
        });
        downloadBlob(
            JSON.stringify(payload, null, 2),
            'application/json;charset=utf-8;',
            `${exportFilename}.json`
        );
    }, [rowsToExport, exportableColumns, exportFilename]);

    if (rows.length === 0 && empty) return <>{empty}</>;

    const borderClasses =
        s?.tableBorder ??
        'border-slate-200 dark:border-slate-800 divide-slate-200 dark:divide-slate-800';

    const noMatchesComponent = hasActiveFilters ? (
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching rows for the current filters.
        </div>
    ) : (
        empty ?? undefined
    );

    const showFilters = searchable || filterableColumns.length > 0;
    const showExports = exportable && exportFormats.length > 0 && exportableColumns.length > 0;
    const showToolbar = showFilters || showExports;

    const inputClasses =
        'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';

    const buttonClasses =
        'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

    const alignClass =
        filterBarAlign === 'right'
            ? 'justify-end'
            : filterBarAlign === 'center'
              ? 'justify-center'
              : 'justify-start';

    return (
        <div className={`space-y-3 ${className}`}>
            {showToolbar && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`flex flex-1 flex-wrap items-center gap-2 ${alignClass}`}>
                        {searchable && (
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                aria-label={caption ? `Filter ${caption}` : 'Filter table rows'}
                                className={`w-full max-w-xs ${inputClasses}`}
                            />
                        )}

                        {filterableColumns.map((col) => {
                            const val = columnFilters[col.key] ?? '';
                            if (col.filterType === 'select' && col.filterOptions) {
                                return (
                                    <select
                                        key={col.key}
                                        value={val}
                                        onChange={(e) =>
                                            setColumnFilters((prev) => ({
                                                ...prev,
                                                [col.key]: e.target.value,
                                            }))
                                        }
                                        aria-label={`Filter by ${col.header}`}
                                        className={inputClasses}
                                    >
                                        <option value="">
                                            {col.filterPlaceholder ?? `All ${col.header}`}
                                        </option>
                                        {col.filterOptions.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                );
                            }

                            return (
                                <input
                                    key={col.key}
                                    type={col.filterType === 'number' ? 'number' : 'text'}
                                    value={val}
                                    onChange={(e) =>
                                        setColumnFilters((prev) => ({
                                            ...prev,
                                            [col.key]: e.target.value,
                                        }))
                                    }
                                    placeholder={col.filterPlaceholder ?? col.header}
                                    aria-label={`Filter by ${col.header}`}
                                    className={`w-40 ${inputClasses}`}
                                />
                            );
                        })}

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearAllFilters}
                                className={buttonClasses}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    {showExports && (
                        <div className="flex items-center gap-2">
                            {exportFormats.includes('csv') && (
                                <button
                                    type="button"
                                    onClick={handleExportCsv}
                                    disabled={rowsToExport.length === 0}
                                    className={buttonClasses}
                                >
                                    Export CSV
                                </button>
                            )}
                            {exportFormats.includes('json') && (
                                <button
                                    type="button"
                                    onClick={handleExportJson}
                                    disabled={rowsToExport.length === 0}
                                    className={buttonClasses}
                                >
                                    Export JSON
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            <div
                className={`workspace-rdt overflow-x-auto rounded-xl border ${borderClasses}`}
                aria-label={caption}
            >
                <DataTable
                    columns={rdtColumns}
                    data={filteredRows}
                    keyField="__rowKey"
                    theme={tableTheme}
                    customStyles={customStyles}
                    defaultSortFieldId={defaultSortFieldId}
                    defaultSortAsc={defaultSortAsc}
                    pagination={pagination}
                    paginationPerPage={paginationPerPage}
                    paginationRowsPerPageOptions={paginationRowsPerPageOptions}
                    paginationDefaultPage={paginationDefaultPage}
                    paginationServer={paginationServer}
                    paginationTotalRows={paginationTotalRows}
                    onChangePage={onChangePage}
                    onChangeRowsPerPage={onChangeRowsPerPage}
                    paginationResetDefaultPage={resetPaginationToggle}
                    highlightOnHover
                    responsive
                    noDataComponent={noMatchesComponent}
                />
            </div>
        </div>
    );
}