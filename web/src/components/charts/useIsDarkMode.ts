"use client";

import { useEffect, useState } from "react";

export function useIsDarkMode(override?: boolean): boolean {
    const [isDark, setIsDark] = useState<boolean>(override ?? true);

    useEffect(() => {
        if (override !== undefined || typeof document === "undefined") return;
        const root = document.documentElement;
        const mq = window.matchMedia("(prefers-color-scheme: dark)");

        const update = () => {
            setIsDark(
                root.classList.contains("dark") ||
                    (!root.classList.contains("light") && mq.matches),
            );
        };
        update();

        const observer = new MutationObserver(update);
        observer.observe(root, { attributes: true, attributeFilter: ["class"] });
        mq.addEventListener("change", update);

        return () => {
            observer.disconnect();
            mq.removeEventListener("change", update);
        };
    }, [override]);

    return override ?? isDark;
}
