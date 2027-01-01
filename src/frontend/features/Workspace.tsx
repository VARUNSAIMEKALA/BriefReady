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
  Maximize,
} from "lucide-react";
import { Brand } from "@/frontend/components/Brand";
import { Breadcrumbs, Crumb } from "@/frontend/components/Breadcrumbs";
import { OfflineBanner } from "@/frontend/components/OfflineBanner";
import { ProfileMenu } from "@/frontend/components/ProfileMenu";
import { WorkspaceSkeleton } from "@/frontend/components/WorkspaceSkeleton";
import { Button } from "@/frontend/components/ui/button";
import {
  api,
  auth,
  clearAuthCache,
  Action,
  Context,
  Data,
  path,
} from "@/frontend/lib/client";
import { Input } from "@/shared/commands";
import {
  humanLabel,
  review,
  safeHttpsUrl,
  shortcutHint,
} from "@/shared/engine";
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
function readLocalPref(key: string): boolean | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const val = localStorage.getItem(key);
    if (val === "yes") return true;
    if (val === "no") return false;
  } catch {
    // Ignore storage restrictions.
  }
  return undefined;
}
function applyOptimistic(w: Data, pid: string | undefined, input: Input): Data {
  const op = input.op;
  if (op === "profile" && input.fields) {
    return { ...w, profile: { ...w.profile, ...input.fields } };
  }
  if (op === "readAll") {
    return { ...w, events: w.events.map((e) => ({ ...e, read: true })) };
  }
  if (pid && ["seen", "archive", "mode", "task", "review"].includes(op)) {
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
let sharedQueryClient: QueryClient | undefined;
function getQueryClient() {
  if (!sharedQueryClient) {
    sharedQueryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60000,
          gcTime: 10 * 60 * 1000,
          refetchOnWindowFocus: false,
          refetchOnMount: false,
        },
      },
    });
  }
  return sharedQueryClient;
}
export function resetWorkspaceCache() {
  sharedQueryClient?.clear();
}
export default function Workspace({ parts }: { parts: string[] }) {
  const [client] = useState(() => getQueryClient());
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
      if (raw === "demo" && cached?.demo) return cached;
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
    refetchInterval: (q) => (q.state.data?.demo ? false : 30000),
    refetchIntervalInBackground: false,
  });
  const [pending, setPending] = useState(0),
    [term, search] = useState(""),
    [paletteOpen, setPaletteOpen] = useState(false),
    [localDark, setLocalDark] = useState<boolean | undefined>(() =>
      readLocalPref("br-pref-dark"),
    ),
    [localCollapsed, setLocalCollapsed] = useState<boolean | undefined>(() =>
      readLocalPref("br-pref-collapsed"),
    ),
    { drawer, focus } = useLayout();
  const busy = pending > 0;
  const palette = useRef<HTMLDialogElement>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const inflightRef = useRef(0);
  const revRef = useRef(0);
  const warmedRef = useRef(false);
  const dark =
    w?.profile.dark === "yes"
      ? true
      : w?.profile.dark === "no"
        ? false
        : Boolean(localDark);
  const collapsed =
    w?.profile.collapsed === "yes"
      ? true
      : w?.profile.collapsed === "no"
        ? false
        : Boolean(localCollapsed);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "br-account") {
        clearAuthCache();
        query.clear();
        void refetch();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [query, refetch]);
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
      const rid = requestIdleCallback(warm, { timeout: 200 });
      return () => cancelIdleCallback(rid);
    }
    const tid = setTimeout(warm, 50);
    return () => clearTimeout(tid);
  }, [w]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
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
  const isDemo = w?.demo;
  useEffect(() => {
    if (isDemo === undefined || isDemo || !auth) return;
    const db = auth,
      channel = db
        .channel("workspace")
        .on(
          "postgres_changes",
          { schema: "public", table: "workspaces", event: "UPDATE" },
          () => {
            void refetch();
          },
        )
        .subscribe();
    return () => {
      void db.removeChannel(channel);
    };
  }, [isDemo, refetch]);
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
  const activeLabel =
    links.find((l) => l[1] === route)?.[0] || humanLabel(route);
  const activeTab = route === "projects" ? sub || "requirements" : route;
  const activeProject =
    id && route !== "settings"
      ? w?.projects.find((x) => x.id === id)
      : w?.projects[0];
  useEffect(() => {
    const title =
      route === "projects" && id && id !== "new" && activeProject
        ? activeProject.name + " · " + humanLabel(activeTab) + " — BriefReady"
        : activeLabel + " — BriefReady";
    document.title = title;
  }, [route, id, activeTab, activeLabel, activeProject]);
  if (!w) {
    if (error) {
      return (
        <main className="center paper stack">
          <Brand />
          <p role="alert">{error.message}</p>
          <div className="row">
            <Link href="/login">Sign in</Link>
            <Link href="/demo">Explore demo</Link>
            <button type="button" onClick={() => refetch()}>
              Retry
            </button>
          </div>
        </main>
      );
    }
    return <WorkspaceSkeleton />;
  }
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
          clearAuthCache();
          query.clear();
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
  const pref = (key: "dark" | "collapsed") => {
    const nextBool = key === "dark" ? !dark : !collapsed;
    const next = nextBool ? "yes" : "no";
    if (key === "dark") setLocalDark(nextBool);
    else setLocalCollapsed(nextBool);
    try {
      localStorage.setItem("br-pref-" + key, next);
    } catch {
      // Ignore storage restrictions.
    }
    return act({
      op: "profile",
      fields: { [key]: next },
    });
  };
  const signOut = async () => {
    clearAuthCache();
    query.clear();
    try {
      localStorage.setItem("br-account", crypto.randomUUID());
    } catch {
      // Ignore storage restrictions.
    }
    if (w.demo) {
      sessionStorage.removeItem("mode");
      await fetch("/api/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
    } else await auth?.auth.signOut();
    router.replace("/");
  };
  const tab = route === "projects" ? sub || "requirements" : route;
  const label = links.find((l) => l[1] === route)?.[0] || humanLabel(route);
  const projectPage =
    (route === "projects" && id && id !== "new") ||
    ["assistant", "simulator", "documents", "tasks", "approvals"].includes(
      route,
    );
  const crumbs: Crumb[] = [];
  if (projectPage && p) {
    if (route === "projects") {
      crumbs.push({ label: "Projects", href: "/projects" });
      crumbs.push({ label: p.name, href: path(p) });
      crumbs.push({ label: humanLabel(tab) });
    } else {
      crumbs.push({ label, href: "/" + route });
      crumbs.push({ label: p.name });
    }
  } else if (route === "projects" && id === "new") {
    crumbs.push({ label: "Projects", href: "/projects" });
    crumbs.push({ label: "New project" });
  } else if (route === "settings" && id) {
    crumbs.push({ label: "Settings", href: "/settings" });
    crumbs.push({ label: humanLabel(id) });
  } else if (route === "clients" && id && p) {
    crumbs.push({ label: "Clients", href: "/clients" });
    crumbs.push({ label: p.client });
  }
  const activeProjects = w.projects.filter((x) => !x.archived);
  const summaryStats = ["documents", "tasks", "approvals"].includes(route)
    ? {
        drafts: activeProjects.filter((x) => Boolean(x.doc)).length,
        totalTasks: activeProjects.reduce((s, x) => s + x.tasks.length, 0),
        doneTasks: activeProjects.reduce(
          (s, x) =>
            s + x.tasks.filter((t) => t.stage === "Completed").length,
          0,
        ),
        pendingApprovals: activeProjects.reduce(
          (s, x) =>
            s +
            x.links.filter(
              (a) =>
                a.state === "Pending" &&
                a.version === x.version &&
                a.expires > Date.now(),
            ).length,
          0,
        ),
      }
    : null;
  const userAvatar = safeHttpsUrl(w.userAvatar || w.profile.photo);
  const unreadCount = w.events.filter((e) => !e.read).length;
  const hint = shortcutHint(
    typeof navigator === "undefined" ? "" : navigator.platform,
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
    if (tab === "inbox" || tab === "conversations")
      return <Conversation embedded={route === "projects"} />;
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
  const paletteItems = all.filter(([n]) =>
    n.toLowerCase().includes(term.toLowerCase()),
  );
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
            <b className="userAvatar">
              {userAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userAvatar} alt="" referrerPolicy="no-referrer" />
              ) : (
                (w.profile.name || w.userEmail || "B")[0].toUpperCase()
              )}
            </b>
            <span>
              {w.profile.name || "My profile"}
              <small>
                {w.demo
                  ? "Demo mode"
                  : w.authProvider === "google"
                    ? "Google account"
                    : "Personal workspace"}{" "}
                · {w.projects.length} projects
              </small>
            </span>
          </Link>
        </aside>
        <div className="work">
          <OfflineBanner />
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
              <span className="desktop">Search &nbsp; {hint}</span>
            </button>
            <Link
              aria-label={
                unreadCount
                  ? "Notifications (" + unreadCount + " unread)"
                  : "Notifications"
              }
              href="/notifications"
              className="notifLink"
            >
              <Bell />
              {unreadCount > 0 && (
                <span className="notifDot" aria-hidden="true" />
              )}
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
            <ProfileMenu
              name={w.profile.name || "My profile"}
              email={w.userEmail}
              avatar={userAvatar}
              provider={w.authProvider}
              demo={w.demo}
              onSignOut={signOut}
            />
          </div>
          <main className="workspace stack" aria-busy={busy}>
            <Breadcrumbs items={crumbs} />
            {summaryStats && activeProjects.length > 0 && (
              <div className="summaryStrip" aria-label="Workspace summary">
                <span>
                  Drafts <strong>{summaryStats.drafts}</strong> /{" "}
                  {activeProjects.length}
                </span>
                <span>
                  Tasks{" "}
                  <strong>
                    {summaryStats.totalTasks
                      ? summaryStats.doneTasks + " / " + summaryStats.totalTasks + " done"
                      : "None yet"}
                  </strong>
                </span>
                <span>
                  Pending approvals{" "}
                  <strong>{summaryStats.pendingApprovals}</strong>
                </span>
              </div>
            )}
            {projectPage && p && (
              <>
                <div className="row spread">
                  <h1>{p.name}</h1>
                  <select
                    id="switch-project"
                    name="switchProject"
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
            id="command-palette-search"
            name="commandPaletteSearch"
            aria-label="Search workspace"
            placeholder="Search projects, messages and tools"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          {paletteItems.length ? (
            paletteItems.slice(0, 12).map(([n, url], i) => (
              <Link key={i} href={url} onClick={() => palette.current?.close()}>
                {n}
              </Link>
            ))
          ) : (
            <p className="emptyNote">No matches found.</p>
          )}
          <div className="row spread" style={{ marginTop: 12 }}>
            <small>{hint} to open · Esc to close</small>
            <button type="button" onClick={() => palette.current?.close()}>
              Close
            </button>
          </div>
        </dialog>
      </div>
    </Context.Provider>
  );
}
