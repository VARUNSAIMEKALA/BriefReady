import { admin, env, unchanged } from "./store";
import type { Project, Workspace } from "@/lib/engine";
export function matches(w: Workspace, p: Project | undefined, sender: string) {
  return (
    !!p &&
    !p.archived &&
    /^\d{7,15}$/.test(sender) &&
    w.clients.some(
      (c) => c.id === p.clientId && !c.archived && c.phone === sender,
    )
  );
}
export async function routed(
  w: Workspace,
  p: Project,
  id: string,
  phone: string,
  sender: string,
) {
  if (
    !phone ||
    phone !== env.WHATSAPP_PHONE_NUMBER_ID ||
    !matches(w, p, sender)
  )
    return false;
  const { data, error } = await admin()
    .from("whatsapp_routes")
    .select("sender")
    .eq("workspace_id", id)
    .eq("project_id", p.id)
    .eq("phone_id", phone)
    .eq("sender", sender)
    .maybeSingle();
  if (error) throw error;
  return !!data && (await unchanged(id, w.rev));
}
