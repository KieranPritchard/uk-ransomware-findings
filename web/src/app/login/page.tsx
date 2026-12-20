'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { FormProvider } from '@/context/FormContext';
import Spinner from '@/components/ui/Spinner';
import LoginForm from '@/components/auth/LoginForm';
import AuthPageLayout from '@/layout/AuthPageLayout';
import { loginSchema } from '@/schema/login.schema';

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
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

    useEffect(() => {
        if (!loading && user) router.replace(redirectTo);
    }, [loading, redirectTo, router, user]);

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
                    forgotPasswordHref={forgotPasswordHref}
                    registerHref={registerHref}
                />
            </FormProvider>
        </AuthPageLayout>
    );
}