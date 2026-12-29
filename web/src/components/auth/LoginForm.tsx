'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from '../../context/FormContext';
import { useTheme } from '../../theme/ThemeProvider';
import FormField from '../forms/FormField';
import type { LoginData } from '../../types/LoginData';
import Button from '../ui/Button';

// Defines the types for the login form props
export interface LoginFormProps {
    onLogin: (data: LoginData) => Promise<void>;
    forgotPasswordHref?: string;
    registerHref?: string;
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
    const mountedRef = useRef(true);

    // Handles form submission events
    const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
        // Sets defaults and prevents duplicate submissions
        event.preventDefault();
        if (submitting) return;
        setSubmitError(null);

        // Gets and validates the data
        const result = validateAll();
        if (!result.valid) return;

        // Handles the submission
        setSubmitting(true);
        try {
            await onLogin(result.data);
        } catch (reason) {
            if (mountedRef.current) {
                setSubmitError(getErrorMessage(reason));
            }
        } finally {
            if (mountedRef.current) {
                setSubmitting(false);
            }
        }
    };

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Sign in</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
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

            <Button
                type="submit"
                disabled={submitting}
                fullWidth={true}
            >
                {submitting ? 'Signing in…' : 'Sign in'}
            </Button>

            <p className="border-t border-gray-100 pt-3 text-center text-sm text-gray-600 dark:border-gray-800 dark:text-gray-400">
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