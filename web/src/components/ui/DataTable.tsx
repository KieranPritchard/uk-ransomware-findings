import { getCustomTableStyles } from "@/theme/dataTableStyles";
import { useTheme } from "@/theme/ThemeProvider";
import { useMemo } from "react";
import DataTable, { TableColumn } from "react-data-table-component";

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

export default function Table<T>({
    columns,
    rows,
    getRowKey,
    caption,
    empty,
    className = '',
}: TableProps<T>): React.JSX.Element {
    // Stores wheter dark mode is active or not.
    const { isDark = false } = useTheme() as { isDark?: boolean };

    // Aligns columns based on what is defined by the user
    const rdtColumns: TableColumn<T>[] = useMemo(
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

    // Brings in the custom styles
    const customStyles = useMemo(() => getCustomTableStyles(isDark), [isDark]);

    // Checks if any rows were provided
    if (rows.length === 0 && empty) return <>{empty}</>;

    return (
        <div className={className} aria-label={caption}>
            <DataTable
                columns={rdtColumns}
                data={rows}
                keyField={undefined} // Handled via custom row id below if needed
                theme={isDark ? 'custom-dark' : 'custom-light'}
                customStyles={customStyles}
                highlightOnHover
                responsive
                noDataComponent={empty ?? undefined}
                // Optional: map getRowKey to an `id` property if your rows don't already have one
                data-get-row-key={getRowKey}
            />
        </div>
    );
}