"use client";

import React from "react";
import { redirect } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { FormProvider } from "@/context/FormContext";
import LoginForm from "@/components/auth/LoginForm";
import { loginSchema } from "@/schema/login.schema";

export default function Page():React.JSX.Element {
    // Stores the user
    const { user, loading } = useAuth();

    // Once user state is set (after login), redirect reactively.
    // This avoids the race where navigate() fires before setUser() commits.
    if (!loading && user) return redirect("/home");

    return (
        <main className="min-h-screen flex flex-col justify-center items-center bg-slate-50 px-4 py-12">
            <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-sm border border-slate-200/80">
                <FormProvider schema={loginSchema} initialValues={{email: "", password: ""}}>
                    <LoginForm />
                </FormProvider>
            </div>
        </main>
    )
}