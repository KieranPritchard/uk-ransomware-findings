'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
    LayoutGrid,
    LogOut,
    PanelLeftClose,
    PanelLeftOpen,
    type LucideIcon,
    House,
    Shield,
    ChartPie,
    Building,
    Bug,
    Database,
    CircleUser,
    Sun,
    Moon,
    Monitor,
} from 'lucide-react';
import { useTheme, type ThemeMode } from '@/theme/ThemeProvider';

export interface NavItem {
    path: string;
    label: string;
    icon: LucideIcon;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
];

const defaultNavItems: NavItem[] = [
    { path: '/home', label: 'Home', icon: House },
    { path: '/groups', label: 'Groups', icon: Shield },
    { path: '/sectors', label: 'Sectors', icon: ChartPie },
    { path: '/victims', label: 'Victims', icon: Building },
    { path: '/families', label: 'Families', icon: Bug },
    { path: '/snapshots', label: 'Snapshots', icon: Database },
    { path: '/user', label: 'Account', icon: CircleUser },
];

interface NavigationBarProps {
    items?: NavItem[];
    appName?: string;
    logo?: React.ReactNode;
    defaultCollapsed?: boolean;
    /** Called when "Log out" is clicked. The button is hidden if this isn't passed */
    onLogout?: () => void | Promise<void>;
}

const spring = { type: 'spring', stiffness: 320, damping: 32 } as const;

function FadeLabel({
    children,
    id,
}: {
    children: React.ReactNode;
    id: string;
}): React.JSX.Element {
    return (
        <motion.span
            key={id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
            className="relative truncate"
        >
            {children}
        </motion.span>
    );
}

export default function NavigationBar({
    items = defaultNavItems,
    appName = 'App',
    logo,
    defaultCollapsed = false,
    onLogout,
}: NavigationBarProps): React.JSX.Element {
    const pathname = usePathname() ?? '';
    const { a, s, themeMode, setThemeMode } = useTheme();
    const [isCollapsed, setIsCollapsed] = useState<boolean>(defaultCollapsed);
    const toggleSidebar = (): void => setIsCollapsed((prev) => !prev);

    const logoIcon = logo ?? <LayoutGrid size={20} strokeWidth={2.4} />;
    const tileClass = `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${a.fill}`;

    const railClasses =
        s?.rail ?? 'bg-white border-slate-200 dark:bg-slate-950 dark:border-slate-800';
    const dividerClass = s?.cardHeaderBorder ?? 'border-slate-200 dark:border-slate-800';
    const switcherTrack =
        s?.footer ?? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-white/[0.02]';
    const textPrimary = s?.textPrimary ?? 'text-slate-900 dark:text-white';
    const textSecondary = s?.textSecondary ?? 'text-slate-500 dark:text-slate-400';
    const navIdle = s?.navIdle ?? 'text-slate-500 dark:text-slate-400';
    const navHover =
        s?.navHover ??
        'hover:bg-slate-900/5 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-100';

    return (
        <MotionConfig reducedMotion="user">
            <motion.aside
                initial={false}
                animate={{ width: isCollapsed ? 72 : 256 }}
                transition={spring}
                className={`relative flex h-screen shrink-0 flex-col justify-between overflow-x-clip border-r p-3 ${railClasses} ${textSecondary}`}
            >
                <div>
                    {/* Brand + toggle. When collapsed, the logo itself is the expand button */}
                    <div
                        className={`mb-6 flex items-center px-1 pt-1 ${
                            isCollapsed ? 'justify-center' : 'justify-between'
                        }`}
                    >
                        {isCollapsed ? (
                            <motion.button
                                type="button"
                                onClick={toggleSidebar}
                                whileTap={{ scale: 0.92 }}
                                aria-label="Expand sidebar"
                                title="Expand sidebar"
                                className={`group relative focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 ${tileClass} ${a.outline}`}
                            >
                                <span className="transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0">
                                    {logoIcon}
                                </span>
                                <PanelLeftOpen
                                    size={20}
                                    strokeWidth={2.4}
                                    className="absolute opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                                />
                            </motion.button>
                        ) : (
                            <>
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className={tileClass}>{logoIcon}</div>
                                    <motion.span
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className={`truncate text-base font-semibold tracking-tight ${textPrimary}`}
                                    >
                                        {appName}
                                    </motion.span>
                                </div>
                                <motion.button
                                    type="button"
                                    onClick={toggleSidebar}
                                    whileTap={{ scale: 0.9 }}
                                    aria-label="Collapse sidebar"
                                    className={`rounded-lg p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${navIdle} ${navHover} ${a.outline}`}
                                >
                                    <PanelLeftClose size={18} />
                                </motion.button>
                            </>
                        )}
                    </div>

                    <nav className="space-y-1" aria-label="Main">
                        {items.map((item: NavItem) => {
                            const Icon = item.icon;
                            const isActive =
                                item.path === '/'
                                    ? pathname === '/'
                                    : pathname === item.path || pathname.startsWith(`${item.path}/`);

                            return (
                                <Link
                                    key={item.path}
                                    href={item.path}
                                    aria-current={isActive ? 'page' : undefined}
                                    title={isCollapsed ? item.label : undefined}
                                    className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${a.outline} ${
                                        isActive ? a.softText : `${navIdle} ${navHover}`
                                    }`}
                                >
                                    {isActive && (
                                        <>
                                            <motion.span
                                                layoutId="nav-active-pill"
                                                transition={spring}
                                                className={`absolute inset-0 rounded-lg ${a.soft}`}
                                            />
                                            <motion.span
                                                layoutId="nav-active-bar"
                                                transition={spring}
                                                className={`absolute -left-3 bottom-2 top-2 w-1 rounded-r-full ${a.bar}`}
                                            />
                                        </>
                                    )}
                                    <Icon size={20} className="relative shrink-0" />
                                    <AnimatePresence initial={false}>
                                        {!isCollapsed && (
                                            <FadeLabel id={`nav-${item.path}`}>{item.label}</FadeLabel>
                                        )}
                                    </AnimatePresence>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Footer: Icon theme switcher (border below) + optional logout */}
                <div className="space-y-3">
                    <div
                        role="radiogroup"
                        aria-label="Theme"
                        className={`grid w-full gap-1 rounded-xl border p-1 ${switcherTrack} ${
                            isCollapsed ? 'grid-cols-1' : 'grid-cols-3'
                        }`}
                    >
                        {THEME_OPTIONS.map((opt) => {
                            const Icon = opt.icon;
                            const isSelected = themeMode === opt.value;

                            return (
                                <motion.button
                                    key={opt.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    aria-label={opt.label}
                                    title={opt.label}
                                    whileTap={{ scale: 0.94 }}
                                    onClick={() => setThemeMode(opt.value)}
                                    className={`relative flex cursor-pointer items-center justify-center rounded-lg py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${a.outline} ${
                                        isSelected ? a.softText : `${navIdle} ${navHover}`
                                    }`}
                                >
                                    {isSelected && (
                                        <motion.span
                                            layoutId="theme-segmented-pill"
                                            transition={spring}
                                            className={`absolute inset-0 rounded-lg ${a.soft}`}
                                        />
                                    )}
                                    <Icon size={17} className="relative shrink-0" />
                                </motion.button>
                            );
                        })}
                    </div>

                    {onLogout && (
                        <div className={`border-t pt-3 ${dividerClass}`}>
                            <motion.button
                                type="button"
                                onClick={onLogout}
                                whileTap={{ scale: 0.97 }}
                                title={isCollapsed ? 'Log out' : undefined}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-red-500/10 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:hover:text-red-400 ${navIdle}`}
                            >
                                <LogOut size={20} className="shrink-0" />
                                <AnimatePresence initial={false}>
                                    {!isCollapsed && <FadeLabel id="logout">Log out</FadeLabel>}
                                </AnimatePresence>
                            </motion.button>
                        </div>
                    )}
                </div>
            </motion.aside>
        </MotionConfig>
    );
}
