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

}