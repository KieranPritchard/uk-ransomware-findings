"use client";

import React from "react";
import { useRouter } from "next/navigation";
import NavigationBar from "@/components/ui/NavigationBar";

export default function AppLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  const router = useRouter();

  const handleLogout = async (): Promise<void> => {
    router.push("/login");
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <div className="shrink-0 overflow-y-auto">
        <NavigationBar appName="Workspace" onLogout={handleLogout} />
      </div>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
