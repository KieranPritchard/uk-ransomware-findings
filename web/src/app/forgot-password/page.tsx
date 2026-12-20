"use client";

import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { FormProvider } from "@/context/FormContext";
import AuthPageLayout from "@/layout/AuthPageLayout";
import { forgotPasswordSchema } from "@/schema/forgotPassword.schema";
import React from "react";

export interface ForgotPasswordPageProps {
    onSubmit: (values: { email: string }) => Promise<void>;
    loginHref?: string;
}

export default function ForgotPasswordPage({
    onSubmit,
    loginHref = '/login',
}: ForgotPasswordPageProps): React.JSX.Element {
    return (
        <AuthPageLayout>
            <FormProvider schema={forgotPasswordSchema} initialValues={{ email: '' }}>
                <ForgotPasswordForm onSubmit={onSubmit} loginHref={loginHref} />
            </FormProvider>
        </AuthPageLayout>
    );
}