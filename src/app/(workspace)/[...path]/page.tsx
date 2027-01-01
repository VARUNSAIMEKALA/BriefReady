import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";

const VALID_ROUTES = new Set([
  "onboarding",
  "dashboard",
  "projects",
  "inbox",
  "clients",
  "assistant",
  "simulator",
  "analytics",
  "documents",
  "approvals",
  "tasks",
  "notifications",
  "automations",
  "integrations",
  "settings",
]);

const TITLES: Record<string, string> = {
  onboarding: "Onboarding",
  dashboard: "Overview",
  projects: "Projects",
  inbox: "Inbox",
  clients: "Clients",
  assistant: "AI Assistant",
  simulator: "Project Simulator",
  analytics: "Analytics",
  documents: "Documents",
  approvals: "Approvals",
  tasks: "Tasks",
  notifications: "Notifications",
  automations: "Automations",
  integrations: "Integrations",
  settings: "Settings",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  const route = path[0] || "";
  const label = TITLES[route];
  if (label) return { title: label + " — BriefReady" };
  return { title: "Page not found — BriefReady" };
}

export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const [route] = path;
  if (route === "product" || route === "how-it-works")
    redirect(route === "product" ? "/#product" : "/#how");
  if (!VALID_ROUTES.has(route)) notFound();
  return null;
}
