export const surfaceNames = [
  'slate', 'gray', 'zinc', 'neutral', 'stone',
] as const;

export type SurfaceName = (typeof surfaceNames)[number];

export interface SurfaceClasses {
  page: string;
  card: string;
  cardHeaderBorder: string;
  footer: string;
  muted: string;
  textPrimary: string;
  textSecondary: string;
  rail: string;
  navIdle: string;
  navHover: string;
  tableBorder: string;
  tableHead: string;
  tableRowHover: string;
}

export const surfaces: Record<SurfaceName, SurfaceClasses> = {
  slate: {
    page: 'bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100',
    card: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
    cardHeaderBorder: 'border-slate-200 dark:border-slate-800',
    footer: 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-white/[0.02]',
    muted: 'bg-slate-100 dark:bg-slate-800/60',
    textPrimary: 'text-slate-900 dark:text-white',
    textSecondary: 'text-slate-500 dark:text-slate-400',
    rail: 'bg-white border-slate-200 dark:bg-slate-950 dark:border-slate-800',
    navIdle: 'text-slate-500 dark:text-slate-400',
    navHover: 'hover:bg-slate-900/5 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-100',
    tableBorder: 'border-slate-200 dark:border-slate-800 divide-slate-200 dark:divide-slate-800',
    tableHead: 'bg-slate-50 text-slate-500 dark:bg-white/[0.03] dark:text-slate-400',
    tableRowHover: 'hover:bg-slate-50 dark:hover:bg-white/[0.03]',
  },
  gray: {
    page: 'bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100',
    card: 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900',
    cardHeaderBorder: 'border-gray-200 dark:border-gray-800',
    footer: 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]',
    muted: 'bg-gray-100 dark:bg-gray-800/60',
    textPrimary: 'text-gray-900 dark:text-white',
    textSecondary: 'text-gray-500 dark:text-gray-400',
    rail: 'bg-white border-gray-200 dark:bg-gray-950 dark:border-gray-800',
    navIdle: 'text-gray-500 dark:text-gray-400',
    navHover: 'hover:bg-gray-900/5 hover:text-gray-900 dark:hover:bg-white/5 dark:hover:text-gray-100',
    tableBorder: 'border-gray-200 dark:border-gray-800 divide-gray-200 dark:divide-gray-800',
    tableHead: 'bg-gray-50 text-gray-500 dark:bg-white/[0.03] dark:text-gray-400',
    tableRowHover: 'hover:bg-gray-50 dark:hover:bg-white/[0.03]',
  },
  zinc: {
    page: 'bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100',
    card: 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900',
    cardHeaderBorder: 'border-zinc-200 dark:border-zinc-800',
    footer: 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-white/[0.02]',
    muted: 'bg-zinc-100 dark:bg-zinc-800/60',
    textPrimary: 'text-zinc-900 dark:text-white',
    textSecondary: 'text-zinc-500 dark:text-zinc-400',
    rail: 'bg-white border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800',
    navIdle: 'text-zinc-500 dark:text-zinc-400',
    navHover: 'hover:bg-zinc-900/5 hover:text-zinc-900 dark:hover:bg-white/5 dark:hover:text-zinc-100',
    tableBorder: 'border-zinc-200 dark:border-zinc-800 divide-zinc-200 dark:divide-zinc-800',
    tableHead: 'bg-zinc-50 text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400',
    tableRowHover: 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]',
  },
  neutral: {
    page: 'bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100',
    card: 'border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900',
    cardHeaderBorder: 'border-neutral-200 dark:border-neutral-800',
    footer: 'border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-white/[0.02]',
    muted: 'bg-neutral-100 dark:bg-neutral-800/60',
    textPrimary: 'text-neutral-900 dark:text-white',
    textSecondary: 'text-neutral-500 dark:text-neutral-400',
    rail: 'bg-white border-neutral-200 dark:bg-neutral-950 dark:border-neutral-800',
    navIdle: 'text-neutral-500 dark:text-neutral-400',
    navHover: 'hover:bg-neutral-900/5 hover:text-neutral-900 dark:hover:bg-white/5 dark:hover:text-neutral-100',
    tableBorder: 'border-neutral-200 dark:border-neutral-800 divide-neutral-200 dark:divide-neutral-800',
    tableHead: 'bg-neutral-50 text-neutral-500 dark:bg-white/[0.03] dark:text-neutral-400',
    tableRowHover: 'hover:bg-neutral-50 dark:hover:bg-white/[0.03]',
  },
  stone: {
    page: 'bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100',
    card: 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900',
    cardHeaderBorder: 'border-stone-200 dark:border-stone-800',
    footer: 'border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-white/[0.02]',
    muted: 'bg-stone-100 dark:bg-stone-800/60',
    textPrimary: 'text-stone-900 dark:text-white',
    textSecondary: 'text-stone-500 dark:text-stone-400',
    rail: 'bg-white border-stone-200 dark:bg-stone-950 dark:border-stone-800',
    navIdle: 'text-stone-500 dark:text-stone-400',
    navHover: 'hover:bg-stone-900/5 hover:text-stone-900 dark:hover:bg-white/5 dark:hover:text-stone-100',
    tableBorder: 'border-stone-200 dark:border-stone-800 divide-stone-200 dark:divide-stone-800',
    tableHead: 'bg-stone-50 text-stone-500 dark:bg-white/[0.03] dark:text-stone-400',
    tableRowHover: 'hover:bg-stone-50 dark:hover:bg-white/[0.03]',
  },
};
