"use client";

import { useForm } from "../../context/FormContext";
import FormField from "../forms/FormField";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle, CircleX } from "lucide-react";
import { useTheme } from "../../theme/ThemeProvider";
import Button from "../ui/Button";

// Defines the types for the form values of the reset password form
export interface ResetPasswordFormValues extends Record<string, unknown> {
    password: string;
    confirmPassword: string;
}

// Defines the types for the reset password form props
export interface ResetPasswordFormProps {
    onResetPassword: (values: ResetPasswordFormValues) => Promise<void>;
    loginHref?: string;
}

// Extracts a readable error message from Error instances or API error shapes
function getErrorMessage(reason: unknown): string {
    if (reason instanceof Error && reason.message) return reason.message;
    if (typeof reason === 'object' && reason !== null) {
        const record = reason as { message?: unknown; response?: { data?: { message?: unknown } } };
        const apiMessage = record.response?.data?.message ?? record.message;
        if (typeof apiMessage === 'string' && apiMessage.trim()) return apiMessage;
    }
    return 'Unable to sign in. Please try again.';
}

export default function ResetPasswordForm({
    onResetPassword,
    loginHref = "/login",
}: ResetPasswordFormProps): React.JSX.Element {
    // Brings in the needed functions and components to make the form work
    const { validateAll } = useForm<ResetPasswordFormValues>();
    const { a } = useTheme();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resetComplete, setResetComplete] = useState(false);
    const mountedRef = useRef(true);

    // Creates a submit event
    const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
        // Stops it defaulting and sets the errors to none
        event.preventDefault();
        if (submitting) return
        setError(null);

        // Stores and checks the result
        const result = validateAll();
        if (!result.valid) return;

        // Extracts the data from the result of the validation
        const { password, confirmPassword } = result.data;
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        // Sets submitting to true and handles resetting the password
        setSubmitting(true);
        try {
            await onResetPassword({ password, confirmPassword });
            
        } catch (reason) {
            if (mountedRef.current) {
                setError(getErrorMessage(reason));
            }
        } finally {
            if (mountedRef.current) {
                setSubmitting(false);
                setResetComplete(true);
            }
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            {/* Form header */}
            <header className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Choose a new password</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Use at least 15 characters.
                </p>
            </header>

            {/* Displays errors and form completes */}
            {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                    <CircleX aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{error}</p>
                </div>
            )}
            {resetComplete && (
                <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                    <CheckCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>Your password has been reset. You can now sign in.</p>
                </div>
            )}

            {/* Form fields */}
            <FormField name="password" label="New password" type="password" autoComplete="new-password" required />
            <FormField name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" required />

            <Button type="submit" disabled={submitting || resetComplete} fullWidth={true}>
                {submitting ? "Resetting…" : "Reset password"}
            </Button>

            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                Remembered your password?{" "}
                <Link href={loginHref} className={`font-semibold hover:underline ${a.text}`}>
                    Sign in
                </Link>
            </p>
        </form>
    );
}