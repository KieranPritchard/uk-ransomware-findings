"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { FormProvider } from "@/context/FormContext";
import AuthPageLayout from "@/layout/AuthPageLayout";
import Spinner from "@/components/ui/Spinner";
import ForgotPasswordForm, {
    type ForgotPasswordFormValues,
} from "@/components/auth/ForgotPasswordForm";
import { forgotPasswordSchema } from "@/schema/forgotPassword.schema";
import { api } from "@/lib/api";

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
    };
    const { user, loading } = auth;

    // Requests a password reset link
    async function onForgotPassword(values: ForgotPasswordFormValues): Promise<void> {
        await api.post("/forgot-password", { email: values.email });
    }

    // Loads a user if logged in
    useEffect(() => {
        if (!loading && user) router.replace(redirectTo);
    }, [loading, redirectTo, router, user]);

    // Wait for session restoration before exposing the password reset form.
    if (loading || user) {
        return (
            <AuthPageLayout>
                <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                    <Spinner />
                    <span>Please wait…</span>
                </div>
            </AuthPageLayout>
        );
    }

    return (
        <AuthPageLayout>
            <FormProvider schema={forgotPasswordSchema} initialValues={{ email: "" }}>
                <ForgotPasswordForm onForgotPassword={onForgotPassword} loginHref={loginHref} />
            </FormProvider>
        </AuthPageLayout>
    );
}