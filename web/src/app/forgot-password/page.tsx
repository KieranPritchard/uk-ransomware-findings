"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { FormProvider } from "@/context/FormContext";
import AuthPageLayout from "@/layout/AuthPageLayout";
import Spinner from "@/components/ui/Spinner";
import ResetPasswordForm, {
    type ResetPasswordFormValues,
} from "@/components/auth/ForgotPasswordForm";
import { forgotPasswordSchema } from "@/schema/forgotPassword.schema";

// Defines the props for the page
export interface ForgotPasswordPageProps {
    redirectTo?: string;
    loginHref?: string;
}

export default function ForgotPasswordPage({
    redirectTo = "/login",
    loginHref = "/login",
}: ForgotPasswordPageProps): React.JSX.Element {
    // Sets up routing and auth
    const router = useRouter();
    const auth = useAuth<unknown>() as unknown as {
        user: unknown;
        loading: boolean;
        resetPassword: (
            email: string,
            password: string,
            confirmPassword: string,
        ) => Promise<void>;
    };
    const { user, loading, resetPassword } = auth;

    // Handles password resets
    async function handleResetPassword(values: ResetPasswordFormValues): Promise<void> {
        await resetPassword(values.email, values.password, values.confirmPassword);
    }

    // Loads a user if loggedin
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
            <FormProvider
                schema={forgotPasswordSchema}
                initialValues={{ email: "", password: "", confirmPassword: "" }}
            >
                <ResetPasswordForm
                    onResetPassword={handleResetPassword}
                    loginHref={loginHref}
                />
            </FormProvider>
        </AuthPageLayout>
    );
}
