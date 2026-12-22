'use client';

import React, { useCallback, useMemo, useState } from 'react';
import DataTable, { type TableColumn } from 'react-data-table-component';
import { getCustomTableStyles } from '@/theme/dataTableStyles';
import { getDataTableTheme } from '@/theme/dataTableTheme';
import { useTheme } from '@/theme/ThemeProvider';
import { useIsDarkMode } from '@/components/charts/useIsDarkMode';

// Primitive types supported by the default sorting helper
type SortablePrimitive = string | number | boolean;
// Primitive types supported by CSV and JSON exports
type ExportPrimitive = string | number | boolean | null | undefined;
// Primitive types supported when seeding inline edit controls
type EditablePrimitive = string | number | boolean | null | undefined;

/**
 * Option shape for dropdown-based column filters and inline select editors.
 */
export interface ColumnFilterOption {
    /** Display text shown to the user */
    label: string;
    /** Underlying string value compared against row data */
    value: string;
}

/**
 * Configuration for a single table column.
 * Supports custom rendering, type-aware sorting, global/column filtering,
 * CSV/JSON exporting, and inline row editing.
 */
export interface Column<T> {
    /** Property name on the row object (also used as the column id) */
    key: string;
    /** Column header label displayed in the table head and exports */
    header: string;
    /** Custom cell renderer. Defaults to displaying row[key] */
    render?: (row: T) => React.ReactNode;
    /** Horizontal text alignment for the column */
    align?: 'left' | 'center' | 'right';

    /** Enable column sorting (defaults to true) */
    sortable?: boolean;
    /** Raw value used for sorting (e.g. numeric amount or timestamp instead of formatted text) */
    sortValue?: (row: T) => SortablePrimitive | Date | null | undefined;

    /** Include this column in global search (defaults to true) */
    searchable?: boolean;
    /** Enable a per-column filter control above the table */
    filterable?: boolean;
    /** Input type rendered for this column's filter control (defaults to 'text') */
    filterType?: 'text' | 'select' | 'number';
    /** Placeholder text (or default empty option label for 'select') */
    filterPlaceholder?: string;
    /** Options required when filterType is 'select' */
    filterOptions?: ColumnFilterOption[];
    /** Custom text/value extractor used for both global search and column filtering */
    filterValue?: (row: T) => string | number | null | undefined;

    /** Include this column in CSV/JSON exports (defaults to true) */
    exportable?: boolean;
    /** Clean value extractor used for CSV/JSON export instead of rendered JSX */
    exportValue?: (row: T) => ExportPrimitive | Date;

    /** Allow inline editing for this column when onRowSave is provided */
    editable?: boolean;
    /** Input type rendered when editing this cell (defaults to 'text') */
    editType?: 'text' | 'number' | 'select';
    /** Options required when editType is 'select' */
    editOptions?: ColumnFilterOption[];
    /** Placeholder text shown in text/number edit inputs */
    editPlaceholder?: string;
    /** Raw value used to seed the edit control (defaults to row[key]) */
    editValue?: (row: T) => EditablePrimitive;
    /** Return an error message string to block saving, or null/undefined if valid */
    validateEdit?: (value: string, row: T) => string | null | undefined;
}

/**
 * Props for the CustomDataTable component.
 */
interface TableProps<T> {
    /** Column definitions describing headers, rendering, and behaviors */
    columns: Column<T>[];
    /** Data rows to display in the table */
    rows: T[];
    /** Returns a unique, stable key for each row */
    getRowKey: (row: T) => string | number;
    /** Accessible label describing the table */
    caption?: string;
    /** Fallback content shown when rows is empty (before filtering) */
    empty?: React.ReactNode;
    /** Additional CSS classes applied to the outer wrapper */
    className?: string;

    /** Show the global search bar above the table (defaults to true) */
    searchable?: boolean;
    /** Placeholder text for the global search input */
    searchPlaceholder?: string;
    /** Controlled search query; omit to let the table manage its own state */
    searchQuery?: string;
    /** Change handler used alongside controlled searchQuery */
    onSearchQueryChange?: (query: string) => void;
    /** Custom predicate that overrides the default global + column filtering logic */
    filterRow?: (
        row: T,
        normalizedQuery: string,
        columnFilters: Record<string, string>
    ) => boolean;

    /** Horizontal alignment of the filter/search controls inside the toolbar */
    filterBarAlign?: 'left' | 'center' | 'right';

    /** Enable table pagination (defaults to true) */
    pagination?: boolean;
    /** Default number of rows shown per page (defaults to 10) */
    paginationPerPage?: number;
    /** Selectable page sizes in the pagination dropdown */
    paginationRowsPerPageOptions?: number[];
    /** Initial 1-based page index */
    paginationDefaultPage?: number;
    /** When true, skips client-side filtering and delegates paging to the server */
    paginationServer?: boolean;
    /** Total row count required when paginationServer is true */
    paginationTotalRows?: number;
    /** Callback fired when the active page changes */
    onChangePage?: (page: number, totalRows: number) => void;
    /** Callback fired when the rows-per-page selection changes */
    onChangeRowsPerPage?: (currentRowsPerPage: number, currentPage: number) => void;
    /** Automatically reset back to page 1 when filters/search change (defaults to true) */
    resetPaginationOnFilter?: boolean;

    /** Show export buttons in the toolbar (defaults to true) */
    exportable?: boolean;
    /** Export formats to expose as buttons (defaults to ['csv', 'json']) */
    exportFormats?: ('csv' | 'json')[];
    /** Base filename (without extension) for downloaded exports */
    exportFilename?: string;
    /** Export either the currently filtered rows or all rows (defaults to 'filtered') */
    exportScope?: 'filtered' | 'all';
    /** Include header names as the first row in CSV exports (defaults to true) */
    exportHeaders?: boolean;

    /**
     * Persist handler for inline edits.
     * Both this prop and at least one `editable: true` column are required
     * to render the inline Edit/Save/Cancel actions column.
     */
    onRowSave?: (
        rowKey: string,
        changes: Partial<T>,
        updatedRow: T,
        originalRow: T
    ) => Promise<void> | void;
    /** Optional callback fired when the user cancels editing a row */
    onRowCancel?: (row: T) => void;
    /** Header text for the auto-generated inline actions column */
    editActionHeader?: string;

    /** Initial column id to sort by */
    defaultSortFieldId?: string;
    /** Initial sort direction (defaults to true for ascending) */
    defaultSortAsc?: boolean;
}

// Internal row shape augmented with a stringified key for react-data-table-component
type KeyedRow<T> = T & { __rowKey: string };

/**
 * Normalizes raw cell values so sorting compares dates numerically,
 * strings case-insensitively, and null/undefined consistently.
 */
function normalizeSortValue(
    value: SortablePrimitive | Date | null | undefined
): SortablePrimitive {
    if (value == null) return '';
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string') return value.toLowerCase();
    return value;
}

/**
 * Type-aware comparator passed to react-data-table-component.
 * Always pushes empty/null values to the bottom in ascending order.
 */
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

/**
 * Extracts the value used when evaluating global search or column filters.
 * Converts Date instances to ISO strings so substring matching works reliably.
 */
function getColumnFilterRaw<T>(col: Column<T>, row: T): string | number | null | undefined {
    if (col.filterValue) return col.filterValue(row);
    const val = (row as Record<string, unknown>)[col.key];
    if (val instanceof Date) return val.toISOString();
    return val as string | number | null | undefined;
}

/**
 * Extracts the raw value to serialize during CSV/JSON exports.
 */
function getColumnExportRaw<T>(col: Column<T>, row: T): ExportPrimitive | Date {
    if (col.exportValue) return col.exportValue(row);
    return (row as Record<string, unknown>)[col.key] as ExportPrimitive | Date;
}

/**
 * Extracts the initial string value used to populate an inline edit input/select.
 */
function getColumnEditRaw<T>(col: Column<T>, row: T): string {
    const raw = col.editValue
        ? col.editValue(row)
        : ((row as Record<string, unknown>)[col.key] as EditablePrimitive);
    return raw == null ? '' : String(raw);
}

/**
 * Converts a string draft value from an HTML input back into the appropriate
 * runtime type based on the column's editType and the original cell value.
 */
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
    // Retained in signature for future per-column coercion hooks
    void colKey;
    return rawDraft;
}

/**
 * Formats a single CSV cell:
 * - Converts Date values to ISO strings
 * - Neutralizes spreadsheet formula injection (leading =, +, -, @)
 * - Escapes quotes, commas, and newlines per RFC 4180
 */
function escapeCsvCell(value: ExportPrimitive | Date): string {
    if (value == null) return '';
    const raw = value instanceof Date ? value.toISOString() : String(value);
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    if (/[",\r\n]/.test(safe)) {
        return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
}

/**
 * Triggers a browser file download from an in-memory string using a temporary Blob URL.
 */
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

/**
 * Reusable, theme-aware data table wrapping `react-data-table-component` with:
 * - Type-aware sorting
 * - Global search + per-column filters
 * - Client or server pagination with automatic page reset on filter change
 * - Safe CSV / JSON exporting
 * - Draft-based inline row editing with validation
 */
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
    // Pull theme tokens and dark-mode flag to style the underlying DataTable consistently
    const { s, surface } = useTheme();
    const isDark = useIsDarkMode();

    // Filtering state (supports controlled searchQuery or internal state)
    const [internalQuery, setInternalQuery] = useState('');
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});

    // Track filter signature and toggle flag to reset pagination back to page 1
    const [prevFilterSignature, setPrevFilterSignature] = useState('');
    const [resetPaginationToggle, setResetPaginationToggle] = useState(false);

    // Inline editing state: only one row can be edited at a time
    const [editingRowKey, setEditingRowKey] = useState<string | null>(null);
    const [draftValues, setDraftValues] = useState<Record<string, string>>({});
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [savingRowKey, setSavingRowKey] = useState<string | null>(null);

    // Resolve controlled vs. uncontrolled search query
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

    // Attach a stable string key to every row for react-data-table-component
    const keyedRows: KeyedRow<T>[] = useMemo(
        () => rows.map((row) => ({ ...row, __rowKey: String(getRowKey(row)) })),
        [rows, getRowKey]
    );

    // Partition columns by feature capability
    const editableColumns = useMemo(
        () => columns.filter((c) => c.editable),
        [columns]
    );

    // Inline editing UI is only active when both a save handler and editable columns exist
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

    // Serialized snapshot of all active filters to detect changes without a useEffect
    const activeFilterSignature = useMemo(
        () =>
            JSON.stringify({
                q: query.trim().toLowerCase(),
                cols: columnFilters,
            }),
        [query, columnFilters]
    );

    // Adjust pagination reset during render instead of calling setState inside useEffect
    // (avoids cascading renders and satisfies react-hooks/set-state-in-effect)
    if (
        resetPaginationOnFilter &&
        pagination &&
        !paginationServer &&
        activeFilterSignature !== prevFilterSignature
    ) {
        setPrevFilterSignature(activeFilterSignature);
        setResetPaginationToggle((prev) => !prev);
    }

    // Apply global search and per-column filters (skipped during server-side pagination)
    const filteredRows = useMemo(() => {
        if (paginationServer) return keyedRows;

        const q = query.trim().toLowerCase();
        const activeColEntries = Object.entries(columnFilters).filter(
            ([, v]) => v.trim() !== ''
        );

        // Short-circuit when no filters are active
        if (!q && activeColEntries.length === 0) return keyedRows;

        // Delegate to caller-provided predicate if supplied
        if (filterRow) {
            return keyedRows.filter((row) => filterRow(row, q, columnFilters));
        }

        return keyedRows.filter((row) => {
            // 1. Global search: must match at least one searchable column
            if (q) {
                const matchesGlobal = searchableColumns.some((col) => {
                    const raw = getColumnFilterRaw(col, row);
                    if (raw == null) return false;
                    return String(raw).toLowerCase().includes(q);
                });
                if (!matchesGlobal) return false;
            }

            // 2. Column filters: must satisfy every active column filter
            for (const [colKey, filterVal] of activeColEntries) {
                const col = columns.find((c) => c.key === colKey);
                if (!col) continue;
                const raw = getColumnFilterRaw(col, row);
                if (raw == null) return false;

                if (col.filterType === 'select') {
                    // Exact match for select dropdowns
                    if (String(raw) !== filterVal) return false;
                } else if (col.filterType === 'number') {
                    // Numeric equality for number filters
                    const target = Number(filterVal);
                    const actual = Number(raw);
                    if (Number.isNaN(target) || actual !== target) return false;
                } else {
                    // Case-insensitive substring match for text filters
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

    /**
     * Enters edit mode for a single row by seeding draftValues from each editable column.
     */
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

    /**
     * Discards draft changes for the active row and notifies the parent if provided.
     */
    const cancelEditing = useCallback(
        (row: KeyedRow<T>) => {
            setEditingRowKey((current) => (current === row.__rowKey ? null : current));
            setDraftValues({});
            setFieldErrors({});
            onRowCancel?.(row);
        },
        [onRowCancel]
    );

    /**
     * Validates drafts, computes a minimal changed-fields diff, and awaits `onRowSave`.
     * Keeps the row in edit mode if validation fails or if `onRowSave` throws/rejects.
     */
    const saveEditing = useCallback(
        async (row: KeyedRow<T>) => {
            if (!onRowSave) return;

            // Validate every editable column before attempting to persist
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

            // Build a partial diff containing only fields whose coerced value changed
            const changes: Record<string, unknown> = {};
            for (const col of editableColumns) {
                const originalVal = (row as Record<string, unknown>)[col.key];
                const draft = draftValues[col.key] ?? getColumnEditRaw(col, row);
                const coerced = coerceEditedValue(col.key, draft, originalVal, col.editType);
                if (coerced !== originalVal) {
                    changes[col.key] = coerced;
                }
            }

            // Strip internal __rowKey before passing rows back to caller
            const { __rowKey: rowKey, ...originalRow } = row;
            const updatedRow = {
                ...(originalRow as T),
                ...(changes as Partial<T>),
            };

            setSavingRowKey(rowKey);
            try {
                await onRowSave(rowKey, changes as Partial<T>, updatedRow, originalRow as T);
                // Only close edit mode when persistence succeeds
                setEditingRowKey(null);
                setDraftValues({});
                setFieldErrors({});
            } finally {
                // Always clear saving spinner/disabled state even on rejection
                setSavingRowKey(null);
            }
        },
        [draftValues, editableColumns, onRowSave]
    );

    // Map our Column<T> definitions into react-data-table-component TableColumn configs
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
                // Provide raw sort value for built-in fallback sorting/metadata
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

                    // Swap display cell for inline editor control while editing this row
                    if (isEditingRow && c.editable) {
                        const value = draftValues[c.key] ?? getColumnEditRaw(c, row);
                        const error = fieldErrors[c.key];

                        // Keyboard shortcuts: Escape cancels, Enter saves (except on selects)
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
                                            // Clear this field's validation error as soon as the user edits it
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
                                            // Clear this field's validation error as soon as the user edits it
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

                    // Normal read-only cell rendering
                    return c.render
                        ? c.render(row)
                        : ((row as Record<string, unknown>)[c.key] as React.ReactNode);
                },
            };
        });

        // Append trailing Edit / Save / Cancel column when inline editing is enabled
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
                            // Disable editing other rows while one row is already in edit mode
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

    // Memoize DataTable theme and custom style overrides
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

    // Select dataset to export based on exportScope
    const rowsToExport = exportScope === 'all' ? keyedRows : filteredRows;

    /**
     * Generates and downloads a UTF-8 BOM-prefixed CSV file (for Excel compatibility).
     */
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

    /**
     * Generates and downloads a pretty-printed JSON array containing exportable columns.
     */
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

    // Early return is placed after all hooks to satisfy react-hooks/rules-of-hooks
    if (rows.length === 0 && empty) return <>{empty}</>;

    const borderClasses =
        s?.tableBorder ??
        'border-slate-200 dark:border-slate-800 divide-slate-200 dark:divide-slate-800';

    // Show a filter-specific empty state when rows exist but none match the active filters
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
            {/* Top toolbar: search, per-column filters, clear button, and export controls */}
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

            {/* Table container */}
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
