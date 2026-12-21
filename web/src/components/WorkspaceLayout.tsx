"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import NavigationBar from "@/components/ui/NavigationBar";

export default function WorkspaceLayout({ children }: { children: ReactNode }): React.JSX.Element {
  const router = useRouter();
  const { logout } = useAuth<unknown>();

  const handleLogout = async (): Promise<void> => {
    try {
      await logout();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error("Logout API request failed; the local session was cleared.", message);
    }
    router.replace("/login");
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
