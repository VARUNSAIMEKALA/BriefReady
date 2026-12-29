import { redirect, notFound } from "next/navigation";
import Workspace from "@/features/Workspace";
import { Auth, Portal, Legal } from "@/features/Public";
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const [route, key] = path;
  if (route === "product" || route === "how-it-works")
    redirect(route === "product" ? "/#product" : "/#how");
  if (["privacy", "terms"].includes(route)) return <Legal route={route} />;
  if (["login", "signup", "forgot-password", "reset-password"].includes(route))
    return <Auth route={route} />;
  if (route === "review" && key) return <Portal token={key} />;
  if (
    !"demo onboarding dashboard projects inbox clients assistant simulator analytics documents approvals tasks notifications automations integrations settings"
      .split(" ")
      .includes(route)
  )
    notFound();
  return <Workspace parts={path} />;
}
