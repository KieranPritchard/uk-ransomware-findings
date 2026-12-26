"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/theme/ThemeProvider";
import type { SurfaceClasses } from "@/theme/surfaces";

type Props = { email: string; onDelete: (password: string) => Promise<void> };

const buttonBase =
    "inline-flex cursor-pointer items-center justify-center rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

// Danger stays red whatever accent is picked
const dangerButton = `${buttonBase} border-transparent bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600`;

export default function DeleteAccountDialog({ email, onDelete }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const { a, s } = useTheme();
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function open() {
        setPassword("");
        setError(null);
        dialog.current?.showModal();
    }

    async function remove() {
        setBusy(true);
        setError(null);
        try {
            await onDelete(password);
            dialog.current?.close();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Your account wasn’t deleted. Try again.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <button type="button" className={`${dangerButton} self-start`} onClick={open}>
                Delete account
            </button>
            <dialog
                ref={dialog}
                aria-labelledby="delete-title"
                onCancel={(e) => busy && e.preventDefault()}
                className="m-auto w-[min(28rem,calc(100%-2rem))] bg-transparent p-0 backdrop:bg-black/60"
            >
                <motion.div
                    className={cardClass(s)}
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.15 }}
                >
                    <h2 id="delete-title" className="text-lg font-semibold">
                        Delete your account?
                    </h2>
                    <p className={`mt-2 text-sm ${s.textSecondary}`}>
                        This can’t be undone. Enter the password for <strong className={s.textPrimary}>{email}</strong>{" "}
                        to confirm. Some records may be kept where the law requires it, as described in the privacy
                        notice.
                    </p>
                    <label className="mt-4 block text-sm">
                        Password
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`mt-1 w-full rounded-lg border bg-transparent px-3 py-2 ${s.cardHeaderBorder} ${s.textPrimary} ${a.focusField}`}
                        />
                    </label>
                    {error && (
                        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
                            {error}
                        </p>
                    )}
                    <div className="mt-5 flex justify-end gap-3">
                        <button
                            type="button"
                            className={`${buttonQuiet(s)} ${a.outline}`}
                            disabled={busy}
                            onClick={() => dialog.current?.close()}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className={dangerButton}
                            disabled={password.length === 0 || busy}
                            onClick={remove}
                        >
                            {busy ? "Deleting…" : "Delete account"}
                        </button>
                    </div>
                </motion.div>
            </dialog>
        </>
    );
}

function cardClass(s: SurfaceClasses): string {
    return `rounded-xl border p-6 shadow-xl ${s.card} ${s.textPrimary}`;
}

function buttonQuiet(s: SurfaceClasses): string {
    return `${buttonBase} ${s.card} ${s.textPrimary}`;
}