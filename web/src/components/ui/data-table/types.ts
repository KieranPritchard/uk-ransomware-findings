import type React from 'react';

export type SortablePrimitive = string | number | boolean;
export type ExportPrimitive = string | number | boolean | null | undefined;
export type EditablePrimitive = string | number | boolean | null | undefined;

export type ColumnFilterType = 'text' | 'select' | 'number';
export type ColumnEditType = 'text' | 'number' | 'select';
export type ExportFormat = 'csv' | 'json';

export interface ColumnFilterOption {
    label: string;
    value: string;
}

/**
 * Configuration for a single table column.
 */
export interface Column<T> {
    key: string;
    header: string;
    render?: (row: T) => React.ReactNode;
    align?: 'left' | 'center' | 'right';

    // Sorting
    sortable?: boolean;
    sortValue?: (row: T) => SortablePrimitive | Date | null | undefined;

    // Searching & filtering
    searchable?: boolean;
    filterable?: boolean;
    filterType?: ColumnFilterType;
    filterPlaceholder?: string;
    filterOptions?: ColumnFilterOption[];
    filterValue?: (row: T) => string | number | null | undefined;

    // Exporting
    exportable?: boolean;
    exportValue?: (row: T) => ExportPrimitive | Date;

    // Inline editing (requires onRowSave on CustomDataTable)
    editable?: boolean;
    editType?: ColumnEditType;
    editOptions?: ColumnFilterOption[];
    editPlaceholder?: string;
    editValue?: (row: T) => EditablePrimitive;
    validateEdit?: (value: string, row: T) => string | null | undefined;
}

export interface SearchOptions<T> {
    placeholder?: string;
    query?: string;
    onQueryChange?: (query: string) => void;
    filterRow?: (
        row: T,
        normalizedQuery: string,
        columnFilters: Record<string, string>
    ) => boolean;
    align?: 'left' | 'center' | 'right';
}

export interface PaginationOptions {
    perPage?: number;
    perPageOptions?: number[];
    defaultPage?: number;
    server?: boolean;
    totalRows?: number;
    onPageChange?: (page: number, totalRows: number) => void;
    onPerPageChange?: (currentRowsPerPage: number, currentPage: number) => void;
    resetOnFilter?: boolean;
}

export interface ExportOptions {
    formats?: ExportFormat[];
    filename?: string;
    scope?: 'filtered' | 'all';
    headers?: boolean;
}

export interface EditingOptions<T> {
    onSave: (
        rowKey: string,
        changes: Partial<T>,
        updatedRow: T,
        originalRow: T
    ) => Promise<void> | void;
    onCancel?: (row: T) => void;
    actionHeader?: string;
}

export interface DefaultSortOptions {
    fieldId: string;
    asc?: boolean;
}

export interface TableProps<T> {
    columns: Column<T>[];
    rows: T[];
    getRowKey: (row: T) => string | number;
    caption?: string;
    empty?: React.ReactNode;
    className?: string;

    /** Global search & filter bar options. Pass `false` to hide search. */
    search?: boolean | SearchOptions<T>;
    /** Pagination options. Pass `false` to disable pagination. */
    pagination?: boolean | PaginationOptions;
    /** CSV/JSON export options. Pass `false` to hide export buttons. */
    exporting?: boolean | ExportOptions;
    /** Enables inline row editing when provided alongside `editable` columns. */
    editing?: EditingOptions<T>;
    /** Initial sort column and direction. */
    defaultSort?: DefaultSortOptions;
}

/** Internal row augmented with a stringified key for react-data-table-component. */
export type KeyedRow<T> = T & { __rowKey: string };

