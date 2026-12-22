'use client';

import React from 'react';
import type { Column, ExportFormat } from './types';

const INPUT_CLASSES =
    'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';

const BUTTON_CLASSES =
    'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

const ALIGN_CLASSES = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
} as const;

interface TableToolbarProps<T> {
    caption?: string;
    search: {
        enabled: boolean;
        placeholder: string;
        query: string;
        onChange: (next: string) => void;
    };
    filters: {
        columns: Column<T>[];
        values: Record<string, string>;
        onChange: (colKey: string, value: string) => void;
        hasActive: boolean;
        onClear: () => void;
        align: 'left' | 'center' | 'right';
    };
    exporting: {
        enabled: boolean;
        formats: ExportFormat[];
        disabled: boolean;
        onCsv: () => void;
        onJson: () => void;
    };
}

export default function TableToolbar<T>({
    caption,
    search,
    filters,
    exporting,
}: TableToolbarProps<T>): React.JSX.Element {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div
                className={`flex flex-1 flex-wrap items-center gap-2 ${ALIGN_CLASSES[filters.align]}`}
            >
                {search.enabled && (
                    <input
                        type="search"
                        value={search.query}
                        onChange={(e) => search.onChange(e.target.value)}
                        placeholder={search.placeholder}
                        aria-label={caption ? `Filter ${caption}` : 'Filter table rows'}
                        className={`w-full max-w-xs ${INPUT_CLASSES}`}
                    />
                )}

                {filters.columns.map((col) => {
                    const value = filters.values[col.key] ?? '';

                    if (col.filterType === 'select' && col.filterOptions) {
                        return (
                            <select
                                key={col.key}
                                value={value}
                                onChange={(e) => filters.onChange(col.key, e.target.value)}
                                aria-label={`Filter by ${col.header}`}
                                className={INPUT_CLASSES}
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
                            value={value}
                            onChange={(e) => filters.onChange(col.key, e.target.value)}
                            placeholder={col.filterPlaceholder ?? col.header}
                            aria-label={`Filter by ${col.header}`}
                            className={`w-40 ${INPUT_CLASSES}`}
                        />
                    );
                })}

                {filters.hasActive && (
                    <button type="button" onClick={filters.onClear} className={BUTTON_CLASSES}>
                        Clear filters
                    </button>
                )}
            </div>

            {exporting.enabled && (
                <div className="flex items-center gap-2">
                    {exporting.formats.includes('csv') && (
                        <button
                            type="button"
                            onClick={exporting.onCsv}
                            disabled={exporting.disabled}
                            className={BUTTON_CLASSES}
                        >
                            Export CSV
                        </button>
                    )}
                    {exporting.formats.includes('json') && (
                        <button
                            type="button"
                            onClick={exporting.onJson}
                            disabled={exporting.disabled}
                            className={BUTTON_CLASSES}
                        >
                            Export JSON
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
