"use client"

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, XIcon, type LucideIcon } from 'lucide-react';
import { Tone, tones } from '@/theme/tones';
import { useTheme } from '@/theme/ThemeProvider';

// Stores the icons that can be used
const icons: Record<Tone, LucideIcon> = {
    neutral: Info, info: Info, success: CheckCircle2, warning: AlertTriangle, danger: AlertCircle,
};

// Defines the types that can be used for the inputs
interface ToastInput {
    title: string;
    description?: string;
    tone?: Tone;
    /** Milliseconds before it closes itself. Defaults to 4000 */
    duration?: number;
}

// Defines a toast input
interface ToastItem extends ToastInput {
    id: number;
}

// Creates a context for it
const ToastContext = createContext<{ toast: (t: ToastInput) => void }>({ toast: () => {} });

// Wrap your app once, then call useToast().toast({ title: 'Saved', tone: 'success' })
export function ToastProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
    // Brings in the current state and 
    const { a } = useTheme();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const nextId = useRef<number>(0);

    // Handles dismissing the toast
    const dismiss = useCallback((id: number): void => {
        setToasts((current) => current.filter((t) => t.id !== id));
    }, []);

    // Defines a new toast
    const toast = useCallback((input: ToastInput): void => {
        const id = nextId.current++;
        setToasts((current) => [...current, { ...input, id }]);
        window.setTimeout(() => dismiss(id), input.duration ?? 4000);
    }, [dismiss]);

    // Stores the value of the toast
    const value = useMemo(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            {typeof document !== 'undefined' &&
                createPortal(
                    <MotionConfig reducedMotion="user">
                        <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
                            <AnimatePresence initial={false}>
                                {toasts.map((t) => {
                                    const tone = t.tone ?? 'neutral';
                                    const Icon = icons[tone];
                                    return (
                                        <motion.div
                                            key={t.id}
                                            layout
                                            initial={{ opacity: 0, y: 16, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.96 }}
                                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                            className="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900"
                                        >
                                            <Icon size={18} className={`mt-0.5 shrink-0 ${tones[tone].icon}`} />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
                                                {t.description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{t.description}</p>}
                                            </div>
                                            <button
                                                onClick={() => dismiss(t.id)}
                                                aria-label="Dismiss"
                                                className={`-m-1 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600 focus-visible:outline-2 dark:hover:text-slate-200 ${a.outline}`}
                                            >
                                                <XIcon size={16} />
                                            </button>
                                            <motion.div
                                                initial={{ scaleX: 1 }}
                                                animate={{ scaleX: 0 }}
                                                transition={{ duration: (t.duration ?? 4000) / 1000, ease: 'linear' }}
                                                className={`absolute inset-x-0 bottom-0 h-0.5 origin-left ${a.bar}`}
                                            />
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    </MotionConfig>,
                    document.body,
                )}
        </ToastContext.Provider>
    );
}

export const useToast = (): { toast: (t: ToastInput) => void } => useContext(ToastContext);