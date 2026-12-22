import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Link from "next/link";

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
    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
            <Card padded={false} className="w-full max-w-lg p-8 text-center">
                <Badge tone="accent">404</Badge>
                <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                <Link
                    href={homeHref}
                    className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                >
                    Go home
                </Link>
            </Card>
        </main>
    );
}
