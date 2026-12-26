import type { SurfaceClasses } from "@/theme/surfaces";

export const button =
    "inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const dangerButton = `${button} bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-500`;

export function cardClass(s: SurfaceClasses): string {
    return `rounded-xl border p-6 shadow-xs ${s.card} ${s.textPrimary}`;
}
