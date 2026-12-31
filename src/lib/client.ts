import { createClient } from "@supabase/supabase-js";
import { createContext, useContext } from "react";
import { Project, Workspace } from "./engine";
import type { Input } from "./commands";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const auth = url && key ? createClient(url, key) : null;
export type Data = Workspace & { providers: Record<string, boolean> };
export type Action = (input: Input) => Promise<Data | undefined>;
export const Context = createContext<{
  w: Data;
  p: Project;
  act: Action;
  busy: boolean;
}>(null!);
export const useWork = () => useContext(Context);
export async function api<T>(body: unknown, path = "workspace") {
  const jwt =
    path !== "review" && sessionStorage.getItem("mode") !== "demo"
      ? (await auth?.auth.getSession())?.data.session?.access_token
      : null;
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(jwt ? { Authorization: "Bearer " + jwt } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  const json = await res.json();
  if (!json.success) throw Error(json.error.message);
  return json.data as T;
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries()) as Record<
    string,
    string
  >;
}
export const date = (t: number) =>
  new Date(t).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const path = (p: Project, tab = "requirements") =>
  "/projects/" + p.id + "/" + tab;
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
