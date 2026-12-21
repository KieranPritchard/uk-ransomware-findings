import { useTheme } from '@/theme/ThemeProvider';
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary';
    fullWidth?: boolean;
}

export default function Button({
    variant = 'primary',
    fullWidth = false,
    className = '',
    ...props
}: ButtonProps): React.JSX.Element {
    const { a } = useTheme();

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
        primary: `${a.fill} ${a.fillHover} shadow-sm`,
        secondary:
            'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
    };

    return (
        <button
            className={`inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:active:scale-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${a.outline} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
            {...props}
        />
    );
}