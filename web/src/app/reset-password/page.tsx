// app/reset-password/page.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FormProvider } from "@/context/FormContext";
import AuthPageLayout from "@/layout/AuthPageLayout";;
import { resetPasswordSchema } from "@/schema/resetPassword.schema";
import { api } from "@/lib/api";
import ResetPasswordForm, { ResetPasswordFormValues } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage(): React.JSX.Element {
    const router = useRouter();
    const token = useRef("");

    // Reads the token from the link, then removes it from the address bar
    useEffect(() => {
        const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
        if (value) {
            token.current = value;
            window.history.replaceState(null, "", window.location.pathname);
        }
    }, []);

    // Handles password resets
    async function onResetPassword(values: ResetPasswordFormValues): Promise<void> {
        if (!token.current) throw new Error("Open the link from your email again.");

        await api.post("/reset-password", {
            token: token.current,
            password: values.password,
            confirmPassword: values.confirmPassword,
        });
        router.replace("/login");
    }

    return (
        <AuthPageLayout>
            <FormProvider schema={resetPasswordSchema} initialValues={{ password: "", confirmPassword: "" }}>
                <ResetPasswordForm onResetPassword={onResetPassword} />
            </FormProvider>
        </AuthPageLayout>
    );
}