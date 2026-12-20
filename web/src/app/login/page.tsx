'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { FormProvider } from '@/context/FormContext';
import Spinner from '@/components/ui/Spinner';
import LoginForm from '@/components/auth/LoginForm';
import AuthPageLayout from '@/layout/AuthPageLayout';
import { loginSchema } from '@/schema/login.schema';
import type { LoginData } from '@/types/LoginData';

// Defines the props for the page
export interface LoginPageProps {
    redirectTo?: string;
    forgotPasswordHref?: string;
    registerHref?: string;
}

export default function LoginPage({
    redirectTo = '/dashboard',
    forgotPasswordHref,
    registerHref,
}: LoginPageProps): React.JSX.Element {
    // Brings in the routing and auth
    const router = useRouter();
    const { user, loading, login } = useAuth<unknown>();

    // Handles logins
    async function onLogin(data: LoginData): Promise<void> {
        await login(data.email, data.password);
    }

    // Loads a user
    useEffect(() => {
        if (!loading && user) router.replace(redirectTo);
    }, [loading, redirectTo, router, user]);

    // Displays a loading screen
    if (user) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
                <div role="status" className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                    <Spinner />
                    <span>Redirecting…</span>
                </div>
            </main>
        );
    }

    return (
        <AuthPageLayout>
            <FormProvider schema={loginSchema} initialValues={{ email: '', password: '' }}>
                <LoginForm
                    onLogin={onLogin}
                    forgotPasswordHref={forgotPasswordHref}
                    registerHref={registerHref}
                />
            </FormProvider>
        </AuthPageLayout>
    );
}