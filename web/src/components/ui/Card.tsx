import React from 'react';

interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: string;
    description?: string;
    /** Actions or notes shown in a footer bar */
    footer?: React.ReactNode;
    /** Set false for tables or images that should touch the edges */
    padded?: boolean;
}

export default function Card({
    title, description, footer, padded = true, className = '', children, ...props
}: CardProps): React.JSX.Element {
    return (
        <div
            className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`}
            {...props}
        >
            {(title || description) && (
                <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    {title && <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>}
                    {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
                </div>
            )}
            <div className={padded ? 'p-5' : ''}>{children}</div>
            {footer && (
                <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-white/[0.02]">
                    {footer}
                </div>
            )}
        </div>
    );
}