'use client';

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, XIcon, type LucideIcon } from 'lucide-react';
import { type Tone, tones } from '@/theme/tones';
import { useTheme } from '@/theme/ThemeProvider';

const icons: Record<Tone, LucideIcon> = {
    neutral: Info,
    info: Info,
    success: CheckCircle2,
    warning: AlertTriangle,
    danger: AlertCircle,
};

interface ToastInput {
    title: string;
    description?: string;
    tone?: Tone;
    /** Milliseconds before it closes itself. Defaults to 4000 */
    duration?: number;
}

interface ToastItem extends ToastInput {
    id: number;
}

const ToastContext = createContext<{ toast: (t: ToastInput) => void }>({ toast: () => {} });
const subscribeMounted = (): (() => void) => () => {};

export function ToastProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
    const { a, s } = useTheme();
    const mounted = useSyncExternalStore(
        subscribeMounted,
        () => true,
        () => false,
    );
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const nextId = useRef<number>(0);
    const timers = useRef(new Map<number, number>());

    const dismiss = useCallback((id: number): void => {
        const timerId = timers.current.get(id);
        if (timerId !== undefined) {
            window.clearTimeout(timerId);
            timers.current.delete(id);
        }
        setToasts((current) => current.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback(
        (input: ToastInput): void => {
            const id = nextId.current++;
            const duration = input.duration ?? 4000;
            setToasts((current) => [...current, { ...input, duration, id }]);
            const timerId = window.setTimeout(() => dismiss(id), duration);
            timers.current.set(id, timerId);
        },
        [dismiss],
    );

    useEffect(() => {
        const activeTimers = timers.current;
        return () => {
            activeTimers.forEach((timerId: number) => window.clearTimeout(timerId));
            activeTimers.clear();
        };
    }, []);

    const value = useMemo(() => ({ toast }), [toast]);

    const cardSurface = s?.card ?? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
    const titleColor = s?.textPrimary ?? 'text-slate-900 dark:text-white';
    const descColor = s?.textSecondary ?? 'text-slate-500 dark:text-slate-400';
    const dismissSurface = s?.navIdle ?? 'text-slate-400 dark:text-slate-500';
    const dismissHover = s?.navHover ?? 'hover:bg-slate-900/5 hover:text-slate-600 dark:hover:bg-white/5 dark:hover:text-slate-200';

    return (
        <ToastContext.Provider value={value}>
            {children}
            {mounted &&
                createPortal(
                    <MotionConfig reducedMotion="user">
                        <div
                            aria-live="polite"
                            className="pointer-events-none fixed bottom-4 right-4 z-60 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
                        >
                            <AnimatePresence initial={false}>
                                {toasts.map((t) => {
                                    const tone: Tone = t.tone && t.tone in tones ? t.tone : 'neutral';
                                    const Icon = icons[tone] ?? Info;
                                    const duration = t.duration ?? 4000;

                                    return (
                                        <motion.div
                                            key={t.id}
                                            layout
                                            initial={{ opacity: 0, y: 16, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.96 }}
                                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                            className={`pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border p-4 shadow-lg ${cardSurface}`}
                                        >
                                            <Icon size={18} className={`mt-0.5 shrink-0 ${tones[tone].icon}`} />
                                            <div className="min-w-0 flex-1">
                                                <p className={`text-sm font-semibold ${titleColor}`}>{t.title}</p>
                                                {t.description && (
                                                    <p className={`mt-0.5 text-sm ${descColor}`}>{t.description}</p>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => dismiss(t.id)}
                                                aria-label="Dismiss"
                                                className={`-m-1 rounded-md p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${dismissSurface} ${dismissHover} ${a.outline}`}
                                            >
                                                <XIcon size={16} />
                                            </button>
                                            <motion.div
                                                initial={{ scaleX: 1 }}
                                                animate={{ scaleX: 0 }}
                                                transition={{ duration: duration / 1000, ease: 'linear' }}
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
