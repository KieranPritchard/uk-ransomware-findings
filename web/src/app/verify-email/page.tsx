'use client';

import { useState } from "react";
import Link from "next/link";
import { isAxiosError } from "axios";
import Card from "@/components/ui/Card";
import { useTheme } from "@/theme/ThemeProvider";
import { api } from "@/lib/api";

type Status = "ready" | "sending" | "verified" | "invalid" | "failed";

const messages: Record<Status, { title: string; body: string }> = {
    ready: { title: "Verify your email", body: "Confirm your address to finish setting up your account." },
    sending: { title: "Verify your email", body: "Checking your link…" },
    verified: { title: "Email verified", body: "You can now log in." },
    invalid: { title: "Link not valid", body: "It may have expired or already been used." },
    failed: { title: "Couldn’t verify your email", body: "Something went wrong. Try again in a few minutes." },
};

export default function VerifyEmailPage(): React.JSX.Element {
    const { a, s } = useTheme();
    const [status, setStatus] = useState<Status>("ready");

    const verify = async (): Promise<void> => {
        // Reads the token from the URL fragment
        const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
        if (!token) {
            setStatus("invalid");
            return;
        }

        setStatus("sending");
        try {
            await api.post("/verify-email", { token });
            setStatus("verified");
        } catch (error) {
            const code = isAxiosError(error) ? error.response?.status : undefined;
            setStatus(code === 422 ? "invalid" : "failed");
        }
    };

    const { title, body } = messages[status];
    const button = `mt-6 inline-flex rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${a.fill} ${a.fillHover} ${a.outline}`;

    return (
        <main className={`flex min-h-screen items-center justify-center px-4 py-12 ${s.page}`}>
            <Card padded={false} className="w-full max-w-lg p-8 text-center">
                <h1 className={`text-2xl font-bold tracking-tight ${s.textPrimary}`}>{title}</h1>
                <p role="status" className={`mt-2 text-sm ${s.textSecondary}`}>{body}</p>

                {status === "verified" || status === "invalid" ? (
                    <Link href="/login" className={button}>Go to login</Link>
                ) : (
                    <button type="button" onClick={verify} disabled={status === "sending"} className={button}>
                        Verify email
                    </button>
                )}
            </Card>
        </main>
    );
}