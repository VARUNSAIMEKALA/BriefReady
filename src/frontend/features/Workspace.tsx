"use client";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { Brand } from "@/frontend/components/Brand";
import { Button } from "@/frontend/components/ui/button";
import { api, auth, Action, Context, Data, path } from "@/frontend/lib/client";
import { Input } from "@/shared/commands";
import { review } from "@/shared/engine";
import {
  Overview,
  Directory,
  NewProject,
  Operations,
  Profile,
} from "./Overview";
import dynamic from "next/dynamic";
const Conversation = dynamic(() =>
  import("./Conversation").then((m) => m.Conversation),
);
const Requirements = dynamic(() =>
  import("./Conversation").then((m) => m.Requirements),
);
const Assistant = dynamic(() =>
  import("./Conversation").then((m) => m.Assistant),
);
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
function applyOptimistic(w: Data, pid: string | undefined, input: Input): Data {
  const op = input.op;
  if (op === "profile" && input.fields) {
    return { ...w, profile: { ...w.profile, ...input.fields } };
  }
  if (op === "readAll") {
    return { ...w, events: w.events.map((e) => ({ ...e, read: true })) };
  }
  if (
    pid &&
    ["seen", "archive", "mode", "task", "review"].includes(op)
  ) {
    return {
      ...w,
      projects: w.projects.map((proj) => {
        if (proj.id !== pid) return proj;
        if (op === "seen") return { ...proj, unread: false };
        if (op === "archive") return { ...proj, archived: !proj.archived };
        if (op === "mode" && input.text) return { ...proj, mode: input.text };
        if (op === "task" && input.id) {
          return {
            ...proj,
            tasks: proj.tasks.map((t) =>
              t.id === input.id
                ? {
                    ...t,
                    stage: input.stage || t.stage,
                    owner: input.fields?.owner ?? t.owner,
                    due: input.fields?.due ?? t.due,
                    criteria: input.fields?.criteria ?? t.criteria,
                  }
                : t,
            ),
          };
        }
        if (op === "review" && input.id && input.text && input.text !== "Edit") {
          const clone = structuredClone(proj);
          const item = clone.req.find((r) => r.id === input.id);
          if (item) {
            if (input.text === "Excluded") {
              item.status = "Excluded";
              review(clone, item, "Accepted");
            } else {
              review(clone, item, input.text);
            }
          }
          return clone;
        }
        return proj;
      }),
    };
  }
  return w;
}
export default function Workspace({ parts }: { parts: string[] }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Shell parts={parts} />
    </QueryClientProvider>
  );
}
function Shell({ parts }: { parts: string[] }) {
  const [raw, id, sub] = parts,
    route = raw === "demo" ? "dashboard" : raw;
  const query = useQueryClient(),
    router = useRouter();
  const {
    data: w,
    error,
    refetch,
  } = useQuery({
    queryKey: ["workspace"],
    queryFn: async () => {
      if (raw === "demo") sessionStorage.setItem("mode", "demo");
      const cached = query.getQueryData<Data>(["workspace"]);
      if (cached) {
        const res = await api<Data | { unchanged: true }>({
          op: "read",
          rev: cached.rev,
        });
        if ("unchanged" in res) return cached;
        return res;
      }
      return api<Data>({ op: raw === "demo" ? "demo" : "read" });
    },
    retry: false,
    refetchInterval: 15000,
  });
  const [pending, setPending] = useState(0),
    [term, search] = useState(""),
    [paletteOpen, setPaletteOpen] = useState(false),
    { drawer, focus } = useLayout();
  const busy = pending > 0;
  const palette = useRef<HTMLDialogElement>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const inflightRef = useRef(0);
  const revRef = useRef(0);
  const warmedRef = useRef(false);
  useEffect(() => {
    if (w && inflightRef.current === 0) revRef.current = w.rev;
  }, [w]);
  useEffect(() => {
    if (!w || warmedRef.current) return;
    warmedRef.current = true;
    const warm = () => {
      void import("./Conversation");
      void import("./Planning");
      void import("./Delivery");
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(warm);
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 300);
    return () => clearTimeout(id);
  }, [w]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        palette.current?.showModal();
      }
      if (e.key === "Escape")
        useLayout.setState({ drawer: false, focus: false });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!w || w.demo || !auth) return;
    const db = auth,
      channel = db
        .channel("workspace")
        .on(
          "postgres_changes",
          { schema: "public", table: "workspaces", event: "UPDATE" },
          () => refetch(),
        )
        .subscribe();
    return () => {
      db.removeChannel(channel);
    };
  }, [w?.demo, refetch, w?.rev, w]);
  const all = useMemo(() => {
    if (!w || !paletteOpen) return [];
    return [
      ...links.map(([n, s]) => [n, "/" + s]),
      ...w.projects.flatMap((x) => [
        [x.name + " · " + x.client, path(x)],
        ...x.req.map((r) => [r.title, path(x)]),
        ...x.messages.map((m) => [m.text, "/inbox/" + x.id]),
      ]),
    ];
  }, [w, paletteOpen]);
  if (!w)
    return (
      <main className="center paper stack">
        <Brand />
        {error ? (
          <>
            {error.message}
            <Link href="/login">Sign in</Link>
            <Link href="/demo">Explore demo</Link>
            <button onClick={() => refetch()}>Retry</button>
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
  const act: Action = (input) => {
    const heavy = [
      "create",
      "generate",
      "share",
      "tasks",
      "reset",
      "delete",
      "restore",
      "scenario",
    ].includes(input.op);
    if (busy && heavy) return Promise.resolve(undefined);
    const targetPid = input.pid ?? p?.id;
    const current = query.getQueryData<Data>(["workspace"]) ?? w;
    const optimistic = applyOptimistic(current, targetPid, input);
    if (optimistic !== current) {
      query.setQueryData(["workspace"], optimistic);
    }
    const showBusy = input.op !== "profile" && input.op !== "seen";
    if (showBusy) setPending((n) => n + 1);
    inflightRef.current++;
    const task = queueRef.current.then(async () => {
      try {
        const data = await api<Data>({
          pid: targetPid,
          rev: revRef.current,
          ...input,
        });
        if (!data) {
          await auth?.auth.signOut();
          router.replace("/");
          return undefined;
        }
        revRef.current = data.rev;
        if (inflightRef.current <= 1) {
          query.setQueryData(["workspace"], data);
        }
        if (input.op !== "seen" && input.op !== "profile") {
          toast.success("Saved");
        }
        return data;
      } catch (e) {
        toast.error((e as Error).message);
        const refreshed = await refetch();
        if (refreshed.data) revRef.current = refreshed.data.rev;
        return undefined;
      } finally {
        inflightRef.current--;
        if (showBusy) setPending((n) => Math.max(0, n - 1));
      }
    });
    queueRef.current = task.catch(() => undefined);
    return task;
  };
  const pref = (key: string) =>
    act({
      op: "profile",
      fields: { [key]: w.profile[key] === "yes" ? "no" : "yes" },
    });
  const dark = w.profile.dark === "yes",
    collapsed = w.profile.collapsed === "yes";
  const tab = route === "projects" ? sub || "requirements" : route;
  const label = links.find((l) => l[1] === route)?.[0] || route;
  const projectPage =
    (route === "projects" && id) ||
    ["assistant", "simulator", "documents", "tasks", "approvals"].includes(
      route,
    );
  function content() {
    if (route === "onboarding" || route === "settings")
      return <Profile onboarding={route === "onboarding"} />;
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
                {w.demo ? "Demo mode" : "Personal workspace"} ·{" "}
                {w.projects.length} projects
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
            {w.demo && <span className="badge">Demo mode</span>}
            <button
              className="row search"
              aria-label="Search"
              onClick={() => {
                setPaletteOpen(true);
                palette.current?.showModal();
              }}
            >
              <Search />
              <span className="desktop">Search &nbsp; ⌘ K</span>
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
                if (w.demo) {
                  await fetch("/api/logout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                  });
                } else await auth?.auth.signOut();
                router.replace("/");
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
        <dialog ref={palette} onClose={() => setPaletteOpen(false)}>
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
