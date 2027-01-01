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
