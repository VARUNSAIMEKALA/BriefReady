import { redirect, notFound } from "next/navigation";
import Workspace from "@/features/Workspace";
import { Auth, Portal, Legal } from "@/features/Public";
import {
  account,
  local,
  supabaseMissing,
  supabaseReady,
} from "@/services/account";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const [route, key, tab] = path;
  if (path.length === 1) {
    if (["product", "how-it-works", "connections"].includes(route))
      redirect(
        "/#" +
          (route === "product"
            ? "product"
            : route === "connections"
              ? "integrations"
              : "how"),
      );
    if (["privacy", "terms"].includes(route)) return <Legal route={route} />;
    if (
      ["login", "signup", "forgot-password", "reset-password"].includes(route)
    ) {
      if (route !== "reset-password" && (await account()))
        redirect("/dashboard");
      return (
        <Auth
          route={route}
          mode={local() ? "local" : supabaseReady() ? "supabase" : "missing"}
          missing={local() ? [] : supabaseMissing()}
        />
      );
    }
    if (
      !"onboarding dashboard projects inbox clients assistant simulator analytics documents approvals tasks notifications automations integrations settings"
        .split(" ")
        .includes(route)
    )
      notFound();
  } else if (path.length === 2 && route === "review")
    return <Portal token={key} />;
  else if (path.length === 2 && route === "settings") {
    if (
      !["profile", "security", "preferences", "usage", "workspace"].includes(
        key,
      )
    )
      notFound();
  } else if (!(path.length === 2 && route === "projects" && key === "new")) {
    if (
      !z.uuid().safeParse(key).success ||
      ![
        "projects",
        "inbox",
        "clients",
        "assistant",
        "simulator",
        "documents",
        "approvals",
        "tasks",
      ].includes(route)
    )
      notFound();
    if (
      path.length > 2 &&
      (path.length !== 3 ||
        route !== "projects" ||
        ![
          "requirements",
          "conversations",
          "scope",
          "estimation",
          "history",
          "documents",
          "tasks",
          "approvals",
          "risks",
          "dependencies",
        ].includes(tab))
    )
      notFound();
  }
  const user = await account();
  if (!user) redirect("/login");
  return <Workspace key={user.id} parts={path} />;
}
