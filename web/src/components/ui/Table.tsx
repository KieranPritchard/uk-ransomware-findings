import { motion } from 'framer-motion';
import React from 'react';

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
}

const align = { left: 'text-left', center: 'text-center', right: 'text-right' } as const;

export default function Table<T>({ columns, rows, getRowKey, caption, empty }: TableProps<T>): React.JSX.Element {
    if (rows.length === 0 && empty) return <>{empty}</>;
    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
                {caption && <caption className="sr-only">{caption}</caption>}
                <thead className="bg-slate-50 dark:bg-white/[0.03]">
                    <tr>
                        {columns.map((c) => (
                            <th key={c.key} scope="col" className={`px-4 py-3 text-xs font-medium text-slate-500 dark:text-slate-400 ${align[c.align ?? 'left']}`}>
                                {c.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {rows.map((row, i) => (
                        <motion.tr
                            key={getRowKey(row)}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(i, 10) * 0.03, duration: 0.2 }}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                            {columns.map((c) => (
                                <td key={c.key} className={`px-4 py-3 text-slate-700 dark:text-slate-300 ${align[c.align ?? 'left']}`}>
                                    {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '')}
                                </td>
                            ))}
                        </motion.tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}