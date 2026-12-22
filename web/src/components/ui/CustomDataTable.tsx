'use client';

import React, { useCallback, useMemo, useState } from 'react';
import DataTable, { type TableColumn } from 'react-data-table-component';
import { getCustomTableStyles } from '@/theme/dataTableStyles';
import { getDataTableTheme } from '@/theme/dataTableTheme';
import { useTheme } from '@/theme/ThemeProvider';
import { useIsDarkMode } from '@/components/charts/useIsDarkMode';
import { InlineEditCell, InlineRowActions } from './data-table/InlineEditCell';
import TableToolbar from './data-table/TableToolbar';
import {
    compareByColumn,
    exportRowsToCsv,
    exportRowsToJson,
    filterTableRows,
    getEditInitialValue,
    getRowField,
    getSortRawValue,
} from './data-table/tableUtils';
import type {
    Column,
    ColumnFilterOption,
    DefaultSortOptions,
    EditingOptions,
    ExportFormat,
    ExportOptions,
    KeyedRow,
    PaginationOptions,
    SearchOptions,
    TableProps,
} from './data-table/types';
import { useInlineRowEdit } from './data-table/useInlineRowEdit';

export type {
    Column,
    ColumnFilterOption,
    DefaultSortOptions,
    EditingOptions,
    ExportOptions,
    PaginationOptions,
    SearchOptions,
    TableProps,
};

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_EXPORT_FORMATS: ExportFormat[] = ['csv', 'json'];
const DEFAULT_BORDER_CLASSES =
    'border-slate-200 dark:border-slate-800 divide-slate-200 dark:divide-slate-800';

/**
 * Normalizes a `boolean | Options` feature prop into `null` (disabled) or an options object.
 */
function resolveFeature<T extends object>(prop: boolean | T | undefined): T | null {
    if (prop === false) return null;
    if (typeof prop === 'object' && prop !== null) return prop;
    return {} as T;
}

/**
 * Theme-aware wrapper around `react-data-table-component` supporting sorting,
 * global/per-column filtering, client or server pagination, CSV/JSON export,
 * and single-row inline editing.
 */
export default function CustomDataTable<T>({
    columns,
    rows,
    getRowKey,
    caption,
    empty,
    className = '',
    search = true,
    pagination = true,
    exporting = true,
    editing,
    defaultSort,
}: TableProps<T>): React.JSX.Element {
    const { s, surface } = useTheme();
    const isDark = useIsDarkMode();

    // Resolve optional feature configs (`false` disables, `true`/undefined uses defaults)
    const searchConfig = resolveFeature(search);
    const paginationConfig = resolveFeature(pagination);
    const exportConfig = resolveFeature(exporting);

    const isSearchEnabled = searchConfig !== null;
    const isPaginationEnabled = paginationConfig !== null;
    const isServerPagination = Boolean(paginationConfig?.server);
    const resetPaginationOnFilter = paginationConfig?.resetOnFilter ?? true;

    const exportFormats = exportConfig?.formats ?? DEFAULT_EXPORT_FORMATS;
    const exportFilename = exportConfig?.filename ?? 'table-export';
    const exportScope = exportConfig?.scope ?? 'filtered';
    const exportHeaders = exportConfig?.headers ?? true;

    const onSearchQueryChange = searchConfig?.onQueryChange;
    const filterRow = searchConfig?.filterRow;
    const editActionHeader = editing?.actionHeader ?? 'Actions';

    // Filtering state (search supports controlled or uncontrolled usage)
    const [internalQuery, setInternalQuery] = useState('');
    const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
    const query = searchConfig?.query ?? internalQuery;

    const handleQueryChange = useCallback(
        (next: string) => {
            if (onSearchQueryChange) {
                onSearchQueryChange(next);
            } else {
                setInternalQuery(next);
            }
        },
        [onSearchQueryChange]
    );

    const handleColumnFilterChange = useCallback((colKey: string, value: string) => {
        setColumnFilters((prev) => ({ ...prev, [colKey]: value }));
    }, []);

    const clearAllFilters = useCallback(() => {
        handleQueryChange('');
        setColumnFilters({});
    }, [handleQueryChange]);

    // Track active filter changes during render to avoid setState inside useEffect
    const [prevFilterSignature, setPrevFilterSignature] = useState('');
    const [resetPaginationToggle, setResetPaginationToggle] = useState(false);

    const activeFilterSignature = useMemo(
        () => JSON.stringify({ q: query.trim().toLowerCase(), cols: columnFilters }),
        [query, columnFilters]
    );

    if (
        resetPaginationOnFilter &&
        isPaginationEnabled &&
        !isServerPagination &&
        activeFilterSignature !== prevFilterSignature
    ) {
        setPrevFilterSignature(activeFilterSignature);
        setResetPaginationToggle((prev) => !prev);
    }

    // Derive keyed rows and column capability subsets once per input change
    const keyedRows = useMemo<KeyedRow<T>[]>(
        () => rows.map((row) => ({ ...row, __rowKey: String(getRowKey(row)) })),
        [rows, getRowKey]
    );

    const columnByKey = useMemo(
        () => new Map(columns.map((col) => [col.key, col])),
        [columns]
    );
    const searchableColumns = useMemo(
        () => columns.filter((col) => col.searchable !== false),
        [columns]
    );
    const filterableColumns = useMemo(
        () => columns.filter((col) => col.filterable),
        [columns]
    );
    const exportableColumns = useMemo(
        () => columns.filter((col) => col.exportable !== false),
        [columns]
    );
    const editableColumns = useMemo(
        () => columns.filter((col) => col.editable),
        [columns]
    );

    const filteredRows = useMemo(() => {
        if (isServerPagination) return keyedRows;
        return filterTableRows(keyedRows, {
            query,
            columnFilters,
            searchableColumns,
            columnByKey,
            filterRow,
        });
    }, [isServerPagination, keyedRows, query, columnFilters, searchableColumns, columnByKey, filterRow]);

    const {
        enabled: hasInlineEditing,
        editingRowKey,
        savingRowKey,
        draftValues,
        fieldErrors,
        startEditing,
        cancelEditing,
        updateDraft,
        saveEditing,
    } = useInlineRowEdit({ editableColumns, editing });

    // Map column configs for react-data-table-component
    const rdtColumns = useMemo<TableColumn<KeyedRow<T>>[]>(() => {
        const mapped: TableColumn<KeyedRow<T>>[] = columns.map((col) => {
            const isSortable = col.sortable ?? true;
            return {
                id: col.key,
                name: col.header,
                right: col.align === 'right',
                center: col.align === 'center',
                sortable: isSortable,
                selector: (row) => {
                    const val = getSortRawValue(col, row);
                    if (val instanceof Date) return val.getTime();
                    return val ?? '';
                },
                sortFunction: isSortable
                    ? (rowA, rowB) => compareByColumn(col, rowA, rowB)
                    : undefined,
                cell: (row) => {
                    const isEditingCell =
                        hasInlineEditing && editingRowKey === row.__rowKey && col.editable;

                    if (isEditingCell) {
                        return (
                            <InlineEditCell
                                column={col}
                                value={draftValues[col.key] ?? getEditInitialValue(col, row)}
                                error={fieldErrors[col.key]}
                                disabled={savingRowKey === row.__rowKey}
                                onChange={(nextValue) => updateDraft(col.key, nextValue)}
                                onSave={() => void saveEditing(row)}
                                onCancel={() => cancelEditing(row)}
                            />
                        );
                    }

                    return col.render
                        ? col.render(row)
                        : (getRowField(row, col.key) as React.ReactNode);
                },
            };
        });

        if (hasInlineEditing) {
            mapped.push({
                id: '__inline_actions',
                name: editActionHeader,
                right: true,
                sortable: false,
                cell: (row) => (
                    <InlineRowActions
                        isEditing={editingRowKey === row.__rowKey}
                        isSaving={savingRowKey === row.__rowKey}
                        disableEditButton={
                            editingRowKey !== null && editingRowKey !== row.__rowKey
                        }
                        onEdit={() => startEditing(row)}
                        onSave={() => void saveEditing(row)}
                        onCancel={() => cancelEditing(row)}
                    />
                ),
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
        startEditing,
        cancelEditing,
        updateDraft,
        saveEditing,
    ]);

    const customStyles = useMemo(
        () => getCustomTableStyles(isDark, surface),
        [isDark, surface]
    );
    const tableTheme = useMemo(
        () => getDataTableTheme(surface, isDark),
        [surface, isDark]
    );

    const rowsToExport = exportScope === 'all' ? keyedRows : filteredRows;

    const handleExportCsv = useCallback(() => {
        exportRowsToCsv(rowsToExport, exportableColumns, exportFilename, exportHeaders);
    }, [rowsToExport, exportableColumns, exportFilename, exportHeaders]);

    const handleExportJson = useCallback(() => {
        exportRowsToJson(rowsToExport, exportableColumns, exportFilename);
    }, [rowsToExport, exportableColumns, exportFilename]);

    // Early return placed after all hooks to satisfy rules-of-hooks
    if (rows.length === 0 && empty) return <>{empty}</>;

    const hasActiveFilters =
        Boolean(query.trim()) ||
        Object.values(columnFilters).some((value) => value.trim() !== '');

    const showFilters = isSearchEnabled || filterableColumns.length > 0;
    const showExports =
        exportConfig !== null && exportFormats.length > 0 && exportableColumns.length > 0;
    const borderClasses = s?.tableBorder ?? DEFAULT_BORDER_CLASSES;

    const noDataComponent = hasActiveFilters ? (
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching rows for the current filters.
        </div>
    ) : (
        empty ?? undefined
    );

    return (
        <div className={`space-y-3 ${className}`}>
            {(showFilters || showExports) && (
                <TableToolbar
                    caption={caption}
                    search={{
                        enabled: isSearchEnabled,
                        placeholder: searchConfig?.placeholder ?? 'Search...',
                        query,
                        onChange: handleQueryChange,
                    }}
                    filters={{
                        columns: filterableColumns,
                        values: columnFilters,
                        onChange: handleColumnFilterChange,
                        hasActive: hasActiveFilters,
                        onClear: clearAllFilters,
                        align: searchConfig?.align ?? 'left',
                    }}
                    exporting={{
                        enabled: showExports,
                        formats: exportFormats,
                        disabled: rowsToExport.length === 0,
                        onCsv: handleExportCsv,
                        onJson: handleExportJson,
                    }}
                />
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
                    defaultSortFieldId={defaultSort?.fieldId}
                    defaultSortAsc={defaultSort?.asc ?? true}
                    pagination={isPaginationEnabled}
                    paginationPerPage={paginationConfig?.perPage ?? 10}
                    paginationRowsPerPageOptions={
                        paginationConfig?.perPageOptions ?? DEFAULT_PAGE_SIZE_OPTIONS
                    }
                    paginationDefaultPage={paginationConfig?.defaultPage ?? 1}
                    paginationServer={isServerPagination}
                    paginationTotalRows={paginationConfig?.totalRows}
                    onChangePage={paginationConfig?.onPageChange}
                    onChangeRowsPerPage={paginationConfig?.onPerPageChange}
                    paginationResetDefaultPage={resetPaginationToggle}
                    highlightOnHover
                    responsive
                    noDataComponent={noDataComponent}
                />
            </div>
        </div>
    );
}
