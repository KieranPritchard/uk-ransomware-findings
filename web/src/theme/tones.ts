/*
  Status colours (not the accent). They stay the same whichever accent is active.
  Full class strings so Tailwind can find them.
*/
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const tones: Record<Tone, { badge: string; alert: string; icon: string }> = {
    neutral: {
        badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        alert: 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200',
        icon: 'text-slate-500 dark:text-slate-400',
    },
    info: {
        badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
        alert: 'border-sky-500/30 bg-sky-500/10 text-sky-900 dark:text-sky-100',
        icon: 'text-sky-600 dark:text-sky-400',
    },
    success: {
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        alert: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100',
        icon: 'text-emerald-600 dark:text-emerald-400',
    },
    warning: {
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
        alert: 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100',
        icon: 'text-amber-600 dark:text-amber-400',
    },
    danger: {
        badge: 'bg-red-500/10 text-red-700 dark:text-red-300',
        alert: 'border-red-500/30 bg-red-500/10 text-red-900 dark:text-red-100',
        icon: 'text-red-600 dark:text-red-400',
    },
};