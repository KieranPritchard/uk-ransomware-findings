"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

export default function DownloadDataButton({ onDownload }: { onDownload: () => Promise<void> }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(false);

    async function download() {
        setBusy(true);
        setError(false);
        try {
            await onDownload();
        } catch {
            setError(true);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div>
            <Button variant="secondary" disabled={busy} onClick={download}>
                {busy ? "Preparing…" : "Download my data"}
            </Button>
            {error && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                    Your data couldn’t be downloaded. Try again.
                </p>
            )}
        </div>
    );
}
