import type {
    Column,
    ColumnEditType,
    EditablePrimitive,
    ExportPrimitive,
    KeyedRow,
    SortablePrimitive,
} from './types';

// ---------------------------------------------------------------------------
// Row access
// ---------------------------------------------------------------------------

export function getRowField<T>(row: T, key: string): unknown {
    return (row as Record<string, unknown>)[key];
}

export function stripRowKey<T>(row: KeyedRow<T>): { rowKey: string; originalRow: T } {
    const { __rowKey: rowKey, ...rest } = row;
    return { rowKey, originalRow: rest as T };
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

export function getSortRawValue<T>(
    col: Column<T>,
    row: T
): SortablePrimitive | Date | null | undefined {
    if (col.sortValue) return col.sortValue(row);
    return getRowField(row, col.key) as SortablePrimitive | Date | null | undefined;
}

function normalizeSortValue(
    value: SortablePrimitive | Date | null | undefined
): SortablePrimitive {
    if (value == null) return '';
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'string') return value.toLowerCase();
    return value;
}

/**
 * Type-aware comparator that pushes empty/null values to the bottom in ascending order.
 */
export function compareByColumn<T>(col: Column<T>, rowA: T, rowB: T): number {
    const a = normalizeSortValue(getSortRawValue(col, rowA));
    const b = normalizeSortValue(getSortRawValue(col, rowB));

    if (a === b) return 0;
    if (a === '') return 1;
    if (b === '') return -1;
    return a > b ? 1 : -1;
}

// ---------------------------------------------------------------------------
// Filtering & global search
// ---------------------------------------------------------------------------

function getFilterRawValue<T>(col: Column<T>, row: T): string | number | null | undefined {
    if (col.filterValue) return col.filterValue(row);
    const val = getRowField(row, col.key);
    if (val instanceof Date) return val.toISOString();
    return val as string | number | null | undefined;
}

function matchesColumnFilter<T>(col: Column<T>, row: T, filterVal: string): boolean {
    const raw = getFilterRawValue(col, row);
    if (raw == null) return false;

    if (col.filterType === 'select') {
        return String(raw) === filterVal;
    }

    if (col.filterType === 'number') {
        const target = Number(filterVal);
        const actual = Number(raw);
        return !Number.isNaN(target) && actual === target;
    }

    return String(raw).toLowerCase().includes(filterVal.trim().toLowerCase());
}

export function filterTableRows<T>(
    rows: KeyedRow<T>[],
    options: {
        query: string;
        columnFilters: Record<string, string>;
        searchableColumns: Column<T>[];
        columnByKey: Map<string, Column<T>>;
        filterRow?: (
            row: T,
            normalizedQuery: string,
            columnFilters: Record<string, string>
        ) => boolean;
    }
): KeyedRow<T>[] {
    const { query, columnFilters, searchableColumns, columnByKey, filterRow } = options;

    const normalizedQuery = query.trim().toLowerCase();
    const activeColEntries = Object.entries(columnFilters).filter(
        ([, value]) => value.trim() !== ''
    );

    if (!normalizedQuery && activeColEntries.length === 0) return rows;

    if (filterRow) {
        return rows.filter((row) => filterRow(row, normalizedQuery, columnFilters));
    }

    return rows.filter((row) => {
        if (normalizedQuery) {
            const matchesGlobal = searchableColumns.some((col) => {
                const raw = getFilterRawValue(col, row);
                return raw != null && String(raw).toLowerCase().includes(normalizedQuery);
            });
            if (!matchesGlobal) return false;
        }

        for (const [colKey, filterVal] of activeColEntries) {
            const col = columnByKey.get(colKey);
            if (col && !matchesColumnFilter(col, row, filterVal)) {
                return false;
            }
        }

        return true;
    });
}

// ---------------------------------------------------------------------------
// Inline editing values
// ---------------------------------------------------------------------------

export function getEditInitialValue<T>(col: Column<T>, row: T): string {
    const raw = col.editValue
        ? col.editValue(row)
        : (getRowField(row, col.key) as EditablePrimitive);
    return raw == null ? '' : String(raw);
}

/**
 * Converts a string draft back into a runtime value based on editType and original type.
 */
export function coerceEditedValue(
    rawDraft: string,
    originalValue: unknown,
    editType?: ColumnEditType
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

    return rawDraft;
}

// ---------------------------------------------------------------------------
// CSV & JSON exports
// ---------------------------------------------------------------------------

function getExportRawValue<T>(col: Column<T>, row: T): ExportPrimitive | Date {
    if (col.exportValue) return col.exportValue(row);
    return getRowField(row, col.key) as ExportPrimitive | Date;
}

/**
 * Formats a CSV cell with ISO dates, formula-injection neutralization, and RFC 4180 quoting.
 */
export function escapeCsvCell(value: ExportPrimitive | Date): string {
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

export function exportRowsToCsv<T>(
    rows: T[],
    columns: Column<T>[],
    filename: string,
    includeHeaders: boolean
): void {
    const lines: string[] = [];
    if (includeHeaders) {
        lines.push(columns.map((col) => escapeCsvCell(col.header)).join(','));
    }
    for (const row of rows) {
        lines.push(columns.map((col) => escapeCsvCell(getExportRawValue(col, row))).join(','));
    }
    // Leading UTF-8 BOM improves character handling in Excel
    downloadBlob(`\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8;', `${filename}.csv`);
}

export function exportRowsToJson<T>(
    rows: T[],
    columns: Column<T>[],
    filename: string
): void {
    const payload = rows.map((row) => {
        const record: Record<string, unknown> = {};
        for (const col of columns) {
            const val = getExportRawValue(col, row);
            record[col.key] = val instanceof Date ? val.toISOString() : val;
        }
        return record;
    });
    downloadBlob(
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8;',
        `${filename}.json`
    );
}

