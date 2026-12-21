import { useTheme } from '@/theme/ThemeProvider';
import { Tone, tones } from '@/theme/tones';
import React from 'react';

interface BadgeProps {
    /** 'accent' follows the current accent. The rest are fixed status colours */
    tone?: Tone | 'accent';
    children: React.ReactNode;
    className?: string;
}

export default function Badge({ tone = 'neutral', children, className = '' }: BadgeProps): React.JSX.Element {
    const { a } = useTheme();
    const colours = tone === 'accent' ? `${a.soft} ${a.softText}` : tones[tone].badge;
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colours} ${className}`}>
            {children}
        </span>
    );
}