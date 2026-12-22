"use client";

import { useEffect, useState } from "react";

export const CARD_BG_HEX: Record<string, { light: string; dark: string }> = {
    slate: { light: "#ffffff", dark: "#0f172a" },
    gray: { light: "#ffffff", dark: "#111827" },
    zinc: { light: "#ffffff", dark: "#18181b" },
    neutral: { light: "#ffffff", dark: "#171717" },
    stone: { light: "#ffffff", dark: "#1c1917" },
};

export function useIsDarkMode(): boolean {
    const [isDark, setIsDark] = useState<boolean>(true); // default to dark to avoid white flash

    useEffect(() => {
        const root = document.documentElement;
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const update = () => {
            setIsDark(root.classList.contains("dark") || (!root.classList.contains("light") && mq.matches));
        };
        update();

        const observer = new MutationObserver(update);
        observer.observe(root, { attributes: true, attributeFilter: ["class"] });
        mq.addEventListener("change", update);
        return () => {
            observer.disconnect();
            mq.removeEventListener("change", update);
        };
    }, []);

    return isDark;
}
