"use client";

import React from "react";
import WorkspaceLayout from "@/components/WorkspaceLayout";

export default function AppLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
    return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
