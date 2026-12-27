import React, { type ReactNode } from 'react';
import Card from '../components/ui/Card';

export default function AuthPageLayout({ children }: { children: ReactNode }): React.JSX.Element {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-950">
            <div className="w-full max-w-md">
                <Card padded={false} className="border-gray-200/80 p-8 shadow-xs dark:border-gray-800">
                    {children}
                </Card>
            </div>
        </main>
    );
}