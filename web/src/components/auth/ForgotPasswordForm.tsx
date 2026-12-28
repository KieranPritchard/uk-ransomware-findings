"use client";

import { useForm } from "../../context/FormContext";
import FormField from "../forms/FormField";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle, CircleX } from "lucide-react";
import { useTheme } from "../../theme/ThemeProvider";
import Button from "../ui/Button";

// Defines the types for the form values of the forgot password form
export interface ForgotPasswordFormValues extends Record<string, unknown> {
    email: string;
}

// Defines the types for the forgot password form props
export interface ForgotPasswordFormProps {
    onForgotPassword: (values: ForgotPasswordFormValues) => Promise<void>;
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
    return 'Unable to send email. Please try again.';
}

export default function ForgotPasswordForm({
    onForgotPassword,
    loginHref = "/login",
}: ForgotPasswordFormProps): React.JSX.Element {
    // Brings in the needed functions and components to make the form work
    const { validateAll } = useForm<ForgotPasswordFormValues>();
    const { a } = useTheme();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);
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

        // Sets submitting to true and requests the reset link
        setSubmitting(true);
        try {
            await onForgotPassword({ email: result.data.email });
        } catch (reason) {
            if (mountedRef.current) {
                setError(getErrorMessage(reason));
            }
        } finally {
            if (mountedRef.current) {
                setSubmitting(false);
                setSent(true);   
            }
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            {/* Form header */}
            <header className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Forgot your password?</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Enter your email and we&apos;ll send you a reset link.
                </p>
            </header>

            {/* Displays errors and form completes */}
            {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                    <CircleX aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{error}</p>
                </div>
            )}
            {sent && (
                <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                    <CheckCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>If that account exists, we&apos;ve sent a reset link.</p>
                </div>
            )}

            {/* Form fields */}
            <FormField name="email" label="Email address" type="email" autoComplete="email" required />

            <Button type="submit" disabled={submitting || sent} fullWidth={true}>
                {submitting ? "Sending…" : "Send reset link"}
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