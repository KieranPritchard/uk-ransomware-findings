'use client';

import { useCallback, useState } from 'react';
import {
    coerceEditedValue,
    getEditInitialValue,
    getRowField,
    stripRowKey,
} from './tableUtils';
import type { Column, EditingOptions, KeyedRow } from './types';

interface UseInlineRowEditOptions<T> {
    editableColumns: Column<T>[];
    editing?: EditingOptions<T>;
}

export interface InlineRowEditState<T> {
    enabled: boolean;
    editingRowKey: string | null;
    savingRowKey: string | null;
    draftValues: Record<string, string>;
    fieldErrors: Record<string, string>;
    startEditing: (row: KeyedRow<T>) => void;
    cancelEditing: (row: KeyedRow<T>) => void;
    updateDraft: (colKey: string, value: string) => void;
    saveEditing: (row: KeyedRow<T>) => Promise<void>;
}

/**
 * Manages single-row inline edit drafts, validation errors, and async save lifecycle.
 */
export function useInlineRowEdit<T>({
    editableColumns,
    editing,
}: UseInlineRowEditOptions<T>): InlineRowEditState<T> {
    const onRowSave = editing?.onSave;
    const onRowCancel = editing?.onCancel;
    const [editingRowKey, setEditingRowKey] = useState<string | null>(null);
    const [draftValues, setDraftValues] = useState<Record<string, string>>({});
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [savingRowKey, setSavingRowKey] = useState<string | null>(null);

    const enabled = Boolean(onRowSave) && editableColumns.length > 0;

    const resetEditState = useCallback(() => {
        setEditingRowKey(null);
        setDraftValues({});
        setFieldErrors({});
    }, []);

    const startEditing = useCallback(
        (row: KeyedRow<T>) => {
            const initialDraft: Record<string, string> = {};
            for (const col of editableColumns) {
                initialDraft[col.key] = getEditInitialValue(col, row);
            }
            setEditingRowKey(row.__rowKey);
            setDraftValues(initialDraft);
            setFieldErrors({});
        },
        [editableColumns]
    );

    const cancelEditing = useCallback(
        (row: KeyedRow<T>) => {
            const { rowKey, originalRow } = stripRowKey(row);
            setEditingRowKey((current) => (current === rowKey ? null : current));
            setDraftValues({});
            setFieldErrors({});
            onRowCancel?.(originalRow);
        },
        [onRowCancel]
    );

    const updateDraft = useCallback((colKey: string, value: string) => {
        setDraftValues((prev) => ({ ...prev, [colKey]: value }));
        setFieldErrors((prev) => {
            if (!(colKey in prev)) return prev;
            const next = { ...prev };
            delete next[colKey];
            return next;
        });
    }, []);

    const saveEditing = useCallback(
        async (row: KeyedRow<T>) => {
            if (!onRowSave) return;

            const nextErrors: Record<string, string> = {};
            for (const col of editableColumns) {
                const draft = draftValues[col.key] ?? getEditInitialValue(col, row);
                const error = col.validateEdit?.(draft, row);
                if (error) nextErrors[col.key] = error;
            }

            if (Object.keys(nextErrors).length > 0) {
                setFieldErrors(nextErrors);
                return;
            }

            const changes: Record<string, unknown> = {};
            for (const col of editableColumns) {
                const originalVal = getRowField(row, col.key);
                const draft = draftValues[col.key] ?? getEditInitialValue(col, row);
                const coerced = coerceEditedValue(draft, originalVal, col.editType);
                if (coerced !== originalVal) {
                    changes[col.key] = coerced;
                }
            }

            const { rowKey, originalRow } = stripRowKey(row);
            const updatedRow = { ...originalRow, ...(changes as Partial<T>) };

            setSavingRowKey(rowKey);
            try {
                await onRowSave(rowKey, changes as Partial<T>, updatedRow, originalRow);
                resetEditState();
            } finally {
                setSavingRowKey(null);
            }
        },
        [draftValues, editableColumns, onRowSave, resetEditState]
    );

    return {
        enabled,
        editingRowKey,
        savingRowKey,
        draftValues,
        fieldErrors,
        startEditing,
        cancelEditing,
        updateDraft,
        saveEditing,
    };
}

