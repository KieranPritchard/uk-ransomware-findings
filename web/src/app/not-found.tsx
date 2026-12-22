'use client';

import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Link from "next/link";
import { useTheme } from "@/theme/ThemeProvider";

export interface NotFoundPageProps {
    homeHref?: string;
    title?: string;
    description?: string;
}

export default function NotFoundPage({
    homeHref = '/',
    title = 'Page not found',
    description = "The page you're looking for may have moved or no longer exists.",
}: NotFoundPageProps): React.JSX.Element {
    const { a, s } = useTheme();

    return (
        <main className={`flex min-h-screen items-center justify-center px-4 py-12 ${s.page}`}>
            <Card padded={false} className="w-full max-w-lg p-8 text-center">
                <Badge tone="accent">404</Badge>
                <h1 className={`mt-4 text-2xl font-bold tracking-tight ${s.textPrimary}`}>{title}</h1>
                <p className={`mt-2 text-sm ${s.textSecondary}`}>{description}</p>
                <Link
                    href={homeHref}
                    className={`mt-6 inline-flex rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${a.fill} ${a.fillHover} ${a.outline}`}
                >
                    Go home
                </Link>
            </Card>
        </main>
    );
}
