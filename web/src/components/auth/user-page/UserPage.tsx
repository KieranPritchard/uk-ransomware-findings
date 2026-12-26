"use client";

import { useTheme } from "@/theme/ThemeProvider";
import DeleteAccountDialog from "./DeleteAccountDialog";
import DownloadDataButton from "./DownloadDataButton";
import PrivacyNotice from "./PrivacyNotice";
import { cardClass } from "./styles";
import type { PrivacyInfo, User } from "./types";
import UserDetails from "./UserDetails";

type Props = {
    user: User;
    privacy: PrivacyInfo;
    onDownloadData: () => Promise<void>;
    onDeleteAccount: (password: string) => Promise<void>;
};

export default function UserPage({ user, privacy, onDownloadData, onDeleteAccount }: Props) {
    const { s } = useTheme();

    return (
        <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
            <UserDetails user={user} />
            <PrivacyNotice privacy={privacy} />
            <section className={cardClass(s)}>
                <h2 className="text-lg font-semibold">Your data and account</h2>
                <div className="mt-4 flex flex-wrap items-start gap-3">
                    <DownloadDataButton onDownload={onDownloadData} />
                    <DeleteAccountDialog email={user.email} onDelete={onDeleteAccount} />
                </div>
            </section>
        </div>
    );
}
