"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { create as store } from "zustand";
import { toast } from "sonner";
import {
  Bell,
  Menu,
  Search,
  Moon,
  Sun,
  Plus,
  PanelLeft,
  LayoutDashboard,
  Inbox,
  Folder,
  Users,
  Stars,
  SlidersHorizontal,
  ChartColumn,
  Files,
  ListChecks,
  Stamp,
  Workflow,
  Plug,
  Settings,
  LogOut,
  Maximize,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { api, Action, Context, Data, path } from "@/lib/client";
import { shortcutHint } from "@/lib/engine";
import {
  Overview,
  Directory,
  NewProject,
  Operations,
  Profile,
} from "./Overview";
import { Conversation, Requirements, Assistant } from "./Conversation";
import dynamic from "next/dynamic";
const Planning = dynamic(() => import("./Planning"));
const Delivery = dynamic(() => import("./Delivery"));
const links = [
  ["Overview", "dashboard", LayoutDashboard],
  ["Inbox", "inbox", Inbox],
  ["Projects", "projects", Folder],
  ["Clients", "clients", Users],
  ["AI Assistant", "assistant", Stars],
  ["Project Simulator", "simulator", SlidersHorizontal],
  ["Analytics", "analytics", ChartColumn],
  ["Documents", "documents", Files],
  ["Tasks", "tasks", ListChecks],
  ["Approvals", "approvals", Stamp],
  ["Automations", "automations", Workflow],
  ["Integrations", "integrations", Plug],
  ["Settings", "settings", Settings],
] as const;
const useLayout = store<{ drawer: boolean; focus: boolean }>(() => ({
  drawer: false,
  focus: false,
}));
const tabs = [
  "requirements",
  "conversations",
  "scope",
  "estimation",
  "risks",
  "dependencies",
  "history",
  "documents",
  "tasks",
  "approvals",
];
export default function Workspace({ parts }: { parts: string[] }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Shell parts={parts} />
    </QueryClientProvider>
  );
}
function Shell({ parts }: { parts: string[] }) {
  const [raw, id, sub] = parts,
    route = raw;
  const query = useQueryClient(),
    router = useRouter();
  const {
    data: w,
    error,
    refetch,
  } = useQuery({
    queryKey: ["workspace"],
    queryFn: async () => {
      const cached = query.getQueryData<Data>(["workspace"]);
      if (!cached) return api<Data>({ op: "read" });
      const result = await api<Data | { unchanged: true }>({
        op: "read",
        id: cached.workspaceId,
        rev: cached.rev,
        fields: { role: cached.role },
      });
      return "unchanged" in result ? cached : result;
    },
    retry: false,
    refetchInterval: 15000,
  });
  const [busy, wait] = useState(false),
    [term, search] = useState(""),
    [localDark, setLocalDark] = useState<string | null>(() => {
      try {
        return typeof window !== "undefined"
          ? localStorage.getItem("br-pref-dark")
          : null;
      } catch {
        return null;
      }
    }),
    [localCollapsed, setLocalCollapsed] = useState<string | null>(() => {
      try {
        return typeof window !== "undefined"
          ? localStorage.getItem("br-pref-collapsed")
          : null;
      } catch {
        return null;
      }
    }),
    { drawer, focus } = useLayout();
  const palette = useRef<HTMLDialogElement>(null);
  const dark =
    localDark !== null ? localDark === "yes" : w?.profile.dark === "yes";
  const collapsed =
    localCollapsed !== null
      ? localCollapsed === "yes"
      : w?.profile.collapsed === "yes";
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        palette.current?.showModal();
      }
      if (e.key === "Escape")
        useLayout.setState({ drawer: false, focus: false });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === "br-account") location.reload();
    };
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (w && !w.profile.onboarded && route !== "onboarding")
      router.replace("/onboarding");
  }, [w, route, router]);
  if (!w || error?.name === "AccessDenied")
    return (
      <main className="center paper stack">
        <Brand />
        {error ? (
          <>
            {error.message}
            <Link href="/login">Sign in</Link>
            <button onClick={() => refetch()}>Retry</button>
            <button
              onClick={() => {
                sessionStorage.removeItem("team");
                location.reload();
              }}
            >
              Return to personal workspace
            </button>
          </>
        ) : (
          <p role="status">Opening workspace…</p>
        )}
      </main>
    );
  const p =
    id && route !== "settings"
      ? w.projects.find((x) => x.id === id)
      : w.projects[0];
  const act: Action = async (input) => {
    if (busy) return;
    wait(true);
    try {
      const data = await api<Data>({ pid: p?.id, rev: w.rev, ...input });
      if (!data) {
        localStorage.setItem("br-account", crypto.randomUUID());
        location.replace("/login");
        return;
      }
      query.setQueryData(["workspace"], data);
      if (input.op !== "seen") toast.success("Saved");
      return data;
    } catch (e) {
      toast.error((e as Error).message);
      await refetch();
    } finally {
      wait(false);
    }
  };
  const pref = (key: "dark" | "collapsed") => {
    const next = (key === "dark" ? dark : collapsed) ? "no" : "yes";
    try {
      localStorage.setItem("br-pref-" + key, next);
    } catch {
      // Ignore storage restrictions.
    }
    if (key === "dark") setLocalDark(next);
    else setLocalCollapsed(next);
    if (w.role === "owner")
      return act({ op: "profile", fields: { [key]: next } });
  };
  const tab = route === "projects" ? sub || "requirements" : route;
  const label = links.find((l) => l[1] === route)?.[0] || route;
  const all = [
    ...links.map(([n, s]) => [n, "/" + s]),
    ...w.projects.flatMap((x) => [
      [x.name + " · " + x.client, path(x)],
      ...x.req.map((r) => [r.title, path(x)]),
      ...x.messages.map((m) => [m.text, "/inbox/" + x.id]),
    ]),
  ];
  const projectPage =
    (route === "projects" && id) ||
    ["assistant", "simulator", "documents", "tasks", "approvals"].includes(
      route,
    );
  function content() {
    if (route === "onboarding" || route === "settings")
      return (
        <Profile
          onboarding={route === "onboarding"}
          section={route === "settings" ? id : undefined}
        />
      );
    if (route === "projects" && id === "new") return <NewProject />;
    if (route === "dashboard" || route === "analytics")
      return <Overview analytics={route === "analytics"} />;
    if (["automations", "integrations", "notifications"].includes(route))
      return <Operations route={route} />;
    if (route === "clients" || (route === "projects" && !id))
      return <Directory clients={route === "clients"} id={id} />;
    if (!p)
      return id ? (
        <p>Project not found or access denied.</p>
      ) : (
        <Link href="/projects/new">Create your first project ↗</Link>
      );
    if (tab === "inbox" || tab === "conversations") return <Conversation />;
    if (tab === "assistant") return <Assistant />;
    if (tab === "requirements" || tab === "scope")
      return <Requirements scope={tab === "scope"} />;
    if (["documents", "tasks", "approvals"].includes(tab))
      return <Delivery tab={tab} />;
    if (
      ["estimation", "simulator", "risks", "dependencies", "history"].includes(
        tab,
      )
    )
      return <Planning tab={tab} />;
    return <p>Page not found</p>;
  }
  return (
    <Context.Provider value={{ w, p: p!, act, busy }}>
      <div
        className={
          "shell " +
          (dark ? "dark " : "") +
          (collapsed ? "collapsed " : "") +
          (drawer ? "drawer " : "") +
          (focus ? "focus" : "")
        }
      >
        {drawer && (
          <button
            className="veil"
            aria-label="Close navigation"
            onClick={() => useLayout.setState({ drawer: false })}
          />
        )}
        <aside onClick={() => useLayout.setState({ drawer: false })}>
          <Brand />
          <nav>
            {links.map(([n, s, Icon], i) => (
              <div key={n}>
                {[0, 4, 7, 10].includes(i) && (
                  <small>
                    {
                      (
                        {
                          0: "Workspace",
                          4: "Intelligence",
                          7: "Management",
                          10: "System",
                        } as Record<number, string>
                      )[i]
                    }
                  </small>
                )}
                <Link
                  title={n}
                  href={"/" + s}
                  className={s === route ? "active" : ""}
                >
                  <Icon size={18} />
                  <span>{n}</span>
                </Link>
              </div>
            ))}
          </nav>
          <Link href="/settings/profile" className="user">
            <b>{(w.profile.name || "B")[0]}</b>
            <span>
              {w.profile.name || "My profile"}
              <small>
                {w.role || "Personal workspace"} · {w.projects.length} projects
              </small>
            </span>
          </Link>
        </aside>
        <div className="work">
          <div className="toolbar row">
            <button
              aria-label="Toggle sidebar"
              className="desktop"
              onClick={() => pref("collapsed")}
            >
              <PanelLeft />
            </button>
            <button
              aria-label="Open navigation"
              className="mobile"
              onClick={() => useLayout.setState({ drawer: true, focus: false })}
            >
              <Menu />
            </button>
            <span className="desktop">{label}</span>
            <button
              className="row search"
              aria-label="Search"
              onClick={() => palette.current?.showModal()}
            >
              <Search />
              <span className="desktop">
                Search &nbsp;{" "}
                {shortcutHint(
                  typeof navigator !== "undefined"
                    ? navigator.platform || navigator.userAgent
                    : "",
                )}
              </span>
            </button>
            <Link aria-label="Notifications" href="/notifications">
              <Bell />
            </Link>
            <button aria-label="Toggle theme" onClick={() => pref("dark")}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="desktop"
              aria-label="Focus mode"
              onClick={() => useLayout.setState({ focus: !focus })}
            >
              <Maximize />
            </button>
            <Button asChild>
              <Link href="/projects/new">
                <Plus />
                New project
              </Link>
            </Button>
            <button
              aria-label="Sign out"
              onClick={async () => {
                try {
                  await api({}, "logout");
                  sessionStorage.removeItem("team");
                  localStorage.setItem("br-account", crypto.randomUUID());
                  location.replace("/login");
                } catch {
                  toast.error("Sign out failed. Retry.");
                }
              }}
            >
              <LogOut />
            </button>
          </div>
          <main className="workspace stack" aria-busy={busy}>
            {projectPage && p && (
              <>
                <div className="row spread">
                  <h1>{p.name}</h1>
                  <select
                    aria-label="Switch project"
                    value={p.id}
                    onChange={(e) =>
                      router.push(
                        route === "projects"
                          ? "/projects/" + e.target.value + "/" + tab
                          : "/" + route + "/" + e.target.value,
                      )
                    }
                  >
                    {w.projects.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </div>
                <nav className="tabs row">
                  {tabs.map((t) => (
                    <Link
                      key={t}
                      className={tab === t ? "selected" : ""}
                      href={path(p, t)}
                    >
                      {t}
                    </Link>
                  ))}
                </nav>
              </>
            )}
            <div key={p?.id + tab} className="stack">
              {content()}
            </div>
          </main>
        </div>
        <dialog ref={palette}>
          <input
            aria-label="Search workspace"
            placeholder="Search projects, messages and tools"
            onChange={(e) => search(e.target.value)}
          />
          {all
            .filter(([n]) => n.toLowerCase().includes(term.toLowerCase()))
            .slice(0, 12)
            .map(([n, url], i) => (
              <Link key={i} href={url} onClick={() => palette.current?.close()}>
                {n}
              </Link>
            ))}
          <button onClick={() => palette.current?.close()}>Close</button>
        </dialog>
      </div>
    </Context.Provider>
  );
}
