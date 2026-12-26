"use client";

import type { ReactNode } from "react";
import { useTheme } from "@/theme/ThemeProvider";

export default function PrivacySection({ title, children }: { title: string; children: ReactNode }) {
    const { s } = useTheme();

    return (
        <details className={`border-t py-3 ${s.cardHeaderBorder}`}>
            <summary className={`cursor-pointer text-sm font-medium ${s.textPrimary}`}>{title}</summary>
            <div className={`pt-2 text-sm leading-relaxed ${s.textSecondary}`}>{children}</div>
        </details>
    );
}
