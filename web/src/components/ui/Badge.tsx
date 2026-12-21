'use client';

import React from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { tones, type Tone } from '@/theme/tones';

export type BadgeTone = Tone | 'accent';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 'accent' follows the active theme accent; others stay fixed status colours. */
  tone?: BadgeTone;
}

export default function Badge({
  tone = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps): React.JSX.Element {
  const { a } = useTheme();

  const colours =
    tone === 'accent'
      ? `${a.soft} ${a.softText}`
      : (tones[tone] ?? tones.neutral).badge;

  return (
    <span
      {...props}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colours} ${className}`}
    >
      {children}
    </span>
  );
}
