import axios from "axios";
import { api } from "../api";

export interface AccountUser {
    id: string;
    name: string;
    email: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface AccountExport {
    exportedAt: string;
    account: AccountUser;
}

export async function downloadAccountData(): Promise<void> {
    const { data } = await api.get<AccountExport>("/account/export");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "account-data.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export async function deleteAccount(password: string): Promise<void> {
    try {
        await api.delete("/account", { data: { password } });
    } catch (error) {
        if (axios.isAxiosError<{ errors?: { password?: string[] }; message?: string }>(error)) {
            const message =
                error.response?.data?.errors?.password?.[0] ??
                error.response?.data?.message ??
                "Your account wasn’t deleted. Try again.";
            throw new Error(message);
        }
        throw error;
    }
}
