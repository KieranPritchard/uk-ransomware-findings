"use client";

import Image from "next/image";
import { useState } from "react";

type Props = { name: string; src?: string; accent?: string };

export default function Avatar({ name, src, accent = "bg-indigo-600" }: Props) {
    const [failedSrc, setFailedSrc] = useState<string>();
    const initials = name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    const shape = "h-20 w-20 shrink-0 rounded-full";

    if (src && src !== failedSrc) {
        return <Image src={src} alt={`${name}’s avatar`} onError={() => setFailedSrc(src)} className={`${shape} object-cover`} />;
    }

    return (
        <div aria-hidden className={`${shape} ${accent} flex items-center justify-center text-2xl font-semibold text-white`}>
        {initials}
        </div>
    );
}