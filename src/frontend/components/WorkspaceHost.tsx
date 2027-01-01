"use client";
import { usePathname } from "next/navigation";
import Workspace from "@/frontend/features/Workspace";

const WORKSPACE_ROUTES = new Set([
  "demo",
  "onboarding",
  "dashboard",
  "projects",
  "inbox",
  "clients",
  "assistant",
  "simulator",
  "analytics",
  "documents",
  "tasks",
  "approvals",
  "notifications",
  "automations",
  "integrations",
  "settings",
]);

export function WorkspaceHost({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const parts = pathname.split("/").filter(Boolean);
  if (!parts.length || !WORKSPACE_ROUTES.has(parts[0])) return <>{children}</>;
  return <Workspace parts={parts} />;
}
