import { redirect, notFound } from "next/navigation";
import Workspace from "@/frontend/features/Workspace";
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const [route] = path;
  if (route === "product" || route === "how-it-works")
    redirect(route === "product" ? "/#product" : "/#how");
  if (
    !"onboarding dashboard projects inbox clients assistant simulator analytics documents approvals tasks notifications automations integrations settings"
      .split(" ")
      .includes(route)
  )
    notFound();
  return <Workspace parts={path} />;
}
