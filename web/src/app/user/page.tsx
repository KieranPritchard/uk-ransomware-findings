"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import UserPage from "@/components/auth/user-page/UserPage";
import { privacyNotice } from "@/components/auth/user-page/privacy";
import type { User } from "@/components/auth/user-page/types";
import Spinner from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { deleteAccount, downloadAccountData, type AccountUser } from "@/lib/api/account";

function memberSince(createdAt?: string): string | undefined {
    if (!createdAt) return undefined;
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return undefined;
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(date);
}

export default function AccountPage(): React.JSX.Element {
    const router = useRouter();
    const { user, loading, logout } = useAuth<AccountUser>();

    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    const profile = useMemo<User | null>(() => {
        if (!user) return null;
        return {
            name: user.name,
            email: user.email,
            joined: memberSince(user.createdAt),
        };
    }, [user]);

    async function onDeleteAccount(password: string): Promise<void> {
        await deleteAccount(password);
        try {
            await logout();
        } catch {
            // The account and its sessions are already gone. Logout still clears the local token.
        }
        router.replace("/login");
    }

    if (loading || !profile) {
        return (
            <div className="flex min-h-full items-center justify-center">
                <div role="status" className="flex items-center gap-3 text-sm">
                    <Spinner />
                    <span>Loading your account…</span>
                </div>
            </div>
        );
    }

    return (
        <UserPage
            user={profile}
            privacy={privacyNotice}
            onDownloadData={downloadAccountData}
            onDeleteAccount={onDeleteAccount}
        />
    );
}
