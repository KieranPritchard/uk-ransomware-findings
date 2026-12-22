"use client";

import React from "react";

export function EmptyState({
    message,
    className = "h-48",
}: {
    message: string;
    className?: string;
}): React.JSX.Element {
    return (
        <div
            className={`flex w-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500 ${className}`}
        >
            {message}
        </div>
    );
}
