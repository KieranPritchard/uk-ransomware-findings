'use client';

import React from 'react';
import { useTheme } from '@/theme/ThemeProvider';

interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  description?: string;
  footer?: React.ReactNode;
  padded?: boolean;
}

export default function Card({
  title,
  description,
  footer,
  padded = true,
  className = '',
  children,
  ...props
}: CardProps): React.JSX.Element {
  const { s } = useTheme();

  return (
    <div
      className={`overflow-hidden rounded-xl border shadow-xs ${s.card} ${className}`}
      {...props}
    >
      {(title || description) && (
        <div className={`border-b px-5 py-4 ${s.cardHeaderBorder}`}>
          {title && <h3 className={`text-base font-semibold ${s.textPrimary}`}>{title}</h3>}
          {description && <p className={`mt-0.5 text-sm ${s.textSecondary}`}>{description}</p>}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
      {footer && (
        <div className={`flex justify-end gap-2 border-t px-5 py-3 ${s.footer}`}>
          {footer}
        </div>
      )}
    </div>
  );
}
