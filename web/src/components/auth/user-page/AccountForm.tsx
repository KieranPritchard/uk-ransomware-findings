"use client";

import React, { useState } from "react";
import { isAxiosError } from "axios";
import { useForm } from "@/context/FormContext";
import { useTheme } from "@/theme/ThemeProvider";
import Button from "@/components/ui/Button";

// Gets the first message from the API's error shapes
function getErrorMessage(reason: unknown): string {
    if (isAxiosError(reason)) {
        const data = reason.response?.data;
        const fieldMessage = Object.values(data?.errors ?? {}).flat()[0];
        const message = fieldMessage ?? data?.message;
        if (typeof message === "string") return message;
    }
    return "Unable to save. Please try again.";
}

interface AccountFormProps<T> {
    submitLabel: string;
    // Resolves to the success message
    onSave: (data: T) => Promise<string>;
    children: React.ReactNode;
}

export default function AccountForm<T extends Record<string, unknown>>({ submitLabel, onSave, children }: AccountFormProps<T>): React.JSX.Element {
    const { validateAll } = useForm<T>();
    const { s } = useTheme();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault();
        if (submitting) return;
        setError(null);
        setSuccess(null);

        const result = validateAll();
        if (!result.valid) return;

        setSubmitting(true);
        try {
            setSuccess(await onSave(result.data));
        } catch (reason) {
            setError(getErrorMessage(reason));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={onSubmit} className="space-y-3">
            {children}
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {success && <p role="status" className={`text-sm ${s.textSecondary}`}>{success}</p>}
            <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : submitLabel}
            </Button>
        </form>
    );
}