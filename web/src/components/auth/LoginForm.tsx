'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from '../../context/FormContext';
import { useTheme } from '../../theme/ThemeProvider';
import FormField from '../forms/FormField';
import type { LoginData } from '../../types/LoginData';

// Defines the types for the login form props
export interface LoginFormProps {
    onLogin: (data: LoginData) => Promise<void>;
    forgotPasswordHref?: string;
    registerHref?: string;
}

export default function LoginForm({
    onLogin,
    forgotPasswordHref = '/forgot-password',
    registerHref = '/register',
}: LoginFormProps): React.JSX.Element {
    // Brings in all of the functions and data handling needed
    const { validateAll } = useForm<LoginData>();
    const { a } = useTheme();
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // Handles form submission events
    const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
        // Sets defaults
        event.preventDefault();
        setSubmitError(null);

        // Gets and validates the data
        const result = validateAll();
        if (!result.valid) return;

        // Handles the submission
        setSubmitting(true);
        try {
            await onLogin(result.data);
        } catch (reason) {
            setSubmitError(reason instanceof Error ? reason.message : 'Unable to sign in. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Enter your credentials to access your account.
                </p>
            </div>

            {submitError && (
                <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                    {submitError}
                </p>
            )}

            <div className="space-y-3">
                <FormField name="email" label="Email address" type="email" autoComplete="email" required />
                <div>
                    <FormField name="password" label="Password" type="password" autoComplete="current-password" required />
                    <div className="-mt-2 flex justify-end">
                        <Link
                            href={forgotPasswordHref}
                            className={`text-xs font-semibold transition-colors hover:underline ${a.text}`}
                        >
                            Forgot password?
                        </Link>
                    </div>
                </div>
            </div>

            <button
                type="submit"
                disabled={submitting}
                className={`mt-2 w-full rounded-lg px-4 py-2.5 font-medium shadow-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${a.fill} ${a.fillHover} ${a.outline}`}
            >
                {submitting ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="border-t border-slate-100 pt-3 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
                Don&apos;t have an account?{' '}
                <Link
                    href={registerHref}
                    className={`font-semibold transition-colors hover:underline ${a.text}`}
                >
                    Create account
                </Link>
            </p>
        </form>
    );
}