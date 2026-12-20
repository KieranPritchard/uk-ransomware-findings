"use client";

import { useForm } from "../../context/FormContext";
import { useTheme } from "../../theme/ThemeProvider";
import FormField from "../forms/FormField";
import type React from "react";
import type { RegisterData } from "@/types/RegisterData";
import Link from "next/link";
import { useState } from "react";

// Defines the types for the components
export interface RegisterFormProps {
    onRegister: (data: RegisterData) => Promise<void>;
    loginHref: string;
}

export default function RegisterForm({ onRegister, loginHref }: RegisterFormProps): React.JSX.Element {
    // Brings in the functions and data handling needed
    const { validateAll } = useForm<RegisterData>();
    const { a } = useTheme();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    // Hanlde the submissions
    const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
        // Sets defaults up
        event.preventDefault();
        setError(null);

        // Validates the error
        const result = validateAll();
        if (!result.valid) return;

        // Handles submissions
        setSubmitting(true);
        try {
            await onRegister(result.data);
            setSuccess(true);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Unable to create your account.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <header className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Create account</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Get started with a new account.</p>
            </header>
            {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
            {success && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">Your account was created.</p>}

            <FormField name="name" label="Name" autoComplete="name" required />
            <FormField name="email" label="Email address" type="email" autoComplete="email" required />
            <FormField name="password" label="Password" type="password" autoComplete="new-password" required />
            <FormField name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" required />

            <button
                type="submit"
                disabled={submitting}
                className={`w-full rounded-lg px-4 py-2.5 font-medium shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${a.fill} ${a.fillHover}`}
            >
                {submitting ? 'Creating account…' : 'Create account'}
            </button>
            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                Already have an account?{' '}
                <Link href={loginHref} className={`font-semibold hover:underline ${a.text}`}>Sign in</Link>
            </p>
        </form>
    );
}