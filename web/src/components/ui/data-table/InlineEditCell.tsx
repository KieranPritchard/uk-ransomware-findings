'use client';

import React from 'react';
import type { Column } from './types';

const EDIT_INPUT_CLASSES =
    'w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

interface InlineEditCellProps<T> {
    column: Column<T>;
    value: string;
    error?: string;
    disabled: boolean;
    onChange: (nextValue: string) => void;
    onSave: () => void;
    onCancel: () => void;
}

export function InlineEditCell<T>({
    column,
    value,
    error,
    disabled,
    onChange,
    onSave,
    onCancel,
}: InlineEditCellProps<T>): React.JSX.Element {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
        } else if (e.key === 'Enter' && column.editType !== 'select') {
            e.preventDefault();
            onSave();
        }
    };

    return (
        <div className="w-full py-1">
            {column.editType === 'select' && column.editOptions ? (
                <select
                    value={value}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-label={`Edit ${column.header}`}
                    className={EDIT_INPUT_CLASSES}
                >
                    {column.editOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    type={column.editType === 'number' ? 'number' : 'text'}
                    value={value}
                    disabled={disabled}
                    placeholder={column.editPlaceholder ?? column.header}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-label={`Edit ${column.header}`}
                    className={`${EDIT_INPUT_CLASSES} ${
                        error ? 'border-rose-500 dark:border-rose-500' : ''
                    }`}
                />
            )}
            {error && (
                <p className="mt-0.5 text-[11px] text-rose-600 dark:text-rose-400">{error}</p>
            )}
        </div>
    );
}

interface InlineRowActionsProps {
    isEditing: boolean;
    isSaving: boolean;
    disableEditButton: boolean;
    onEdit: () => void;
    onSave: () => void;
    onCancel: () => void;
}

export function InlineRowActions({
    isEditing,
    isSaving,
    disableEditButton,
    onEdit,
    onSave,
    onCancel,
}: InlineRowActionsProps): React.JSX.Element {
    if (isEditing) {
        return (
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={isSaving}
                    onClick={onSave}
                    className="rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                    {isSaving ? 'Saving...' : 'Save'}
                </button>
                <button
                    type="button"
                    disabled={isSaving}
                    onClick={onCancel}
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
            disabled={disableEditButton}
            onClick={onEdit}
            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
            Edit
        </button>
    );
}

