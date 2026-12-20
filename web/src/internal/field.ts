import type { AccentClasses } from '../theme/accents';

// Shared by Input, Textarea and Select so every field looks the same
export const labelClass = 'text-sm font-medium text-slate-700 dark:text-slate-300';
export const errorClass = 'mt-1 text-xs font-medium text-red-500 dark:text-red-400';

export const fieldClass = (error: string | undefined, a: AccentClasses): string =>
    `w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-hidden transition-all duration-150 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 ${
        error
            ? 'border-red-400 focus:ring-2 focus:ring-red-500/20'
            : `border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600 ${a.focusField}`
    }`;

export const focusRing = (a: AccentClasses): string =>
    `focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 ${a.outline}`;