import type { ReactNode } from "react";
import { WorkspaceShell } from "@/features/workspace/components/workspace-shell";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <WorkspaceShell admin>{children}</WorkspaceShell>;
}
