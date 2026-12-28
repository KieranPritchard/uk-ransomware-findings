"use client";

import type React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { RegisterData } from "@/types/RegisterData";
import RegisterForm from "@/components/auth/RegisterForm";
import { FormProvider } from "@/context/FormContext";
import AuthPageLayout from "@/layout/AuthPageLayout";
import { registerSchema } from "@/schema/register.schema";

export default function RegisterPage(): React.JSX.Element {
    // Sets up routing
    const router = useRouter();

    // Handles registering
    async function onRegister(data: RegisterData): Promise<void> {
        await api.post("/register", {
            name: data.name,
            email: data.email,
            password: data.password,
            confirmPassword: data.confirmPassword
        });
        router.replace("/login");
    }

    return (
        <AuthPageLayout>
            <FormProvider
                schema={registerSchema}
                initialValues={{ name: '', email: '', password: '', confirmPassword: '' }}
            >
                <RegisterForm onRegister={onRegister} loginHref="/login" />
            </FormProvider>
        </AuthPageLayout>
    );
}