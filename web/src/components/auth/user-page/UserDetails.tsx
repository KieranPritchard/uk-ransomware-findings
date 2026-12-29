"use client";

import Avatar from "@/components/ui/Avatar";
import FormField from "@/components/forms/FormField";
import { useAuth } from "@/context/AuthContext";
import { FormProvider } from "@/context/FormContext";
import { api } from "@/lib/api";
import { emailSchema, nameSchema } from "@/schema/account.schema";
import { useTheme } from "@/theme/ThemeProvider";
import AccountForm from "./AccountForm";
import { cardClass } from "./styles";
import { User } from "./types";

export default function UserDetails({ user }: { user: User }) {
    const { a, s } = useTheme();
    const { refreshUser } = useAuth();
    const details = [
        ["Name", user.name],
        ["Email", user.email],
        ["Username", user.username],
        ["Member since", user.joined],
    ].filter(([, value]) => value);

    const saveName = async (data: { name: string }) => {
        await api.patch("/account", data);
        await refreshUser();
        return "Name updated.";
    };

    const saveEmail = async (data: { email: string; password: string }) => {
        await api.post("/account/email", data);
        return "If that address is available, we've sent a confirmation link.";
    };

    return (
        <section className={cardClass(s)}>
            <div className="flex items-center gap-4">
                <Avatar name={user.name} src={user.avatarUrl} accent={a.fill} />
                <h1 className={`break-words text-2xl font-semibold ${s.textPrimary}`}>{user.name}</h1>
            </div>
            <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
                {details.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className={s.textSecondary}>{label}</dt>
                        <dd className="break-words">{value}</dd>
                    </div>
                ))}
            </dl>

            <h2 className={`mt-8 mb-3 text-lg font-semibold ${s.textPrimary}`}>Change name</h2>
            <FormProvider schema={nameSchema} initialValues={{ name: user.name }}>
                <AccountForm submitLabel="Save name" onSave={saveName}>
                    <FormField name="name" label="Name" type="text" autoComplete="name" required />
                </AccountForm>
            </FormProvider>

            <h2 className={`mt-8 mb-3 text-lg font-semibold ${s.textPrimary}`}>Change email</h2>
            <FormProvider schema={emailSchema} initialValues={{ email: "", password: "" }}>
                <AccountForm submitLabel="Send confirmation link" onSave={saveEmail}>
                    <FormField name="email" label="New email address" type="email" autoComplete="email" required />
                    <FormField name="password" label="Current password" type="password" autoComplete="current-password" required />
                </AccountForm>
            </FormProvider>
        </section>
    );
}