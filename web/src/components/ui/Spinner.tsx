'use client';

import React from 'react';
import { useTheme } from '../../theme/ThemeProvider';

interface SpinnerProps {
    size?: number;
    label?: string;
}

export default function Spinner({ size = 20, label = 'Loading' }: SpinnerProps): React.JSX.Element {
    const { a } = useTheme();
    return (
        <svg role="status" aria-label={label} width={size} height={size} viewBox="0 0 24 24" fill="none" className={`animate-spin motion-reduce:animate-none ${a.softText}`}>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" className="opacity-20" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}