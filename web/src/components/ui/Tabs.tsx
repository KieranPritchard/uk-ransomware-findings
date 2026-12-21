import React, { useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '@/theme/ThemeProvider';

export interface TabItem {
    id: string;
    label: string;
    content: React.ReactNode;
}

interface TabsProps {
    tabs: TabItem[];
    defaultId?: string;
    onChange?: (id: string) => void;
}

export default function Tabs({ tabs, defaultId, onChange }: TabsProps): React.JSX.Element {
    const { a } = useTheme();
    const uid = useId();
    const [active, setActive] = useState<string>(defaultId ?? tabs[0]?.id);
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const select = (id: string): void => {
        setActive(id);
        onChange?.(id);
    };

    // Arrow keys move between tabs, Home and End jump to the ends
    const onKeyDown = (e: React.KeyboardEvent, index: number): void => {
        const last = tabs.length - 1;
        const next =
            e.key === 'ArrowRight' ? (index + 1) % tabs.length :
            e.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length :
            e.key === 'Home' ? 0 :
            e.key === 'End' ? last : -1;
        if (next < 0) return;
        e.preventDefault();
        select(tabs[next].id);
        refs.current[next]?.focus();
    };

    return (
        <div>
            <div role="tablist" className="flex gap-1 border-b border-slate-200 dark:border-slate-800">
                {tabs.map((t, i) => {
                    const isActive = t.id === active;
                    return (
                        <button
                            key={t.id}
                            ref={(el) => { refs.current[i] = el; }}
                            role="tab"
                            id={`${uid}-tab-${t.id}`}
                            aria-selected={isActive}
                            aria-controls={`${uid}-panel-${t.id}`}
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => select(t.id)}
                            onKeyDown={(e) => onKeyDown(e, i)}
                            className={`relative px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 ${a.outline} ${
                                isActive ? a.softText : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                            }`}
                        >
                            {t.label}
                            {isActive && (
                                <motion.span
                                    layoutId={`${uid}-underline`}
                                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                    className={`absolute inset-x-0 -bottom-px h-0.5 ${a.bar}`}
                                />
                            )}
                        </button>
                    );
                })}
            </div>
            <AnimatePresence mode="wait" initial={false}>
                {tabs.filter((t) => t.id === active).map((t) => (
                    <motion.div
                        key={t.id}
                        role="tabpanel"
                        id={`${uid}-panel-${t.id}`}
                        aria-labelledby={`${uid}-tab-${t.id}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="pt-4 text-sm text-slate-600 dark:text-slate-400"
                    >
                        {t.content}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}