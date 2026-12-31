import { createContext, useContext } from "react";
import { Project, Workspace } from "./engine";
import type { Input } from "./commands";
export type Data = Workspace & {
  providers: Record<string, boolean>;
  aiLimits?: { requests: number; tokens: number };
};
export type Action = (input: Input) => Promise<Data | undefined>;
export const Context = createContext<{
  w: Data;
  p: Project;
  act: Action;
  busy: boolean;
}>(null!);
export const useWork = () => useContext(Context);
export async function api<T>(body: unknown, path = "workspace") {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      ...([
        "workspace",
        "integrations/gmail",
        "integrations/whatsapp",
        "jobs",
        "assets",
      ].includes(path) && sessionStorage.getItem("team")
        ? { "x-workspace": sessionStorage.getItem("team")! }
        : {}),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(150000),
  });
  const json = await res.json();
  if (res.status === 401 && path === "workspace")
    location.replace("/login?expired=1");
  if (!json.success) {
    const error = Error(json.error.message);
    if (res.status === 401 || res.status === 403) error.name = "AccessDenied";
    throw error;
  }
  return json.data as T;
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries()) as Record<
    string,
    string
  >;
}
export const date = (t: number, timeZone?: string) =>
  new Date(t).toLocaleString("en-IN", {
    timeZone,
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
