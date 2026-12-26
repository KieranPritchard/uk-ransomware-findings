"use client";

import Avatar from "@/components/ui/Avatar";
import { useTheme } from "@/theme/ThemeProvider";
import { cardClass } from "./styles";
import { User } from "./types";

export default function UserDetails({ user }: { user: User }) {
    const { a, s } = useTheme();
    const details = [
        ["Name", user.name],
        ["Email", user.email],
        ["Username", user.username],
        ["Member since", user.joined],
    ].filter(([, value]) => value);

    return (
        <section className={cardClass(s)}>
            <div className="flex items-center gap-4">
                <Avatar name={user.name} src={user.avatarUrl} accent={a.fill} />
                <h1 className={`break-words text-2xl font-semibold ${s.textPrimary}`}>{user.name}</h1>
            </div>
            <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
                {details.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className={s.textSecondary}>{label}</dt>
                        <dd className="break-words">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
