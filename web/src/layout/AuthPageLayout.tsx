import React, { type ReactNode } from 'react';
import Card from '../components/ui/Card';

export default function AuthPageLayout({ children }: { children: ReactNode }): React.JSX.Element {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
            <div className="w-full max-w-md">
                <Card padded={false} className="border-slate-200/80 p-8 shadow-xs dark:border-slate-800">
                    {children}
                </Card>
            </div>
        </main>
    );
}