export const examples = [
  [
    "Juniper Café Website",
    "Mira",
    "I need a modern three-page website for my café with Home, Menu and Contact pages by Friday. I will provide the photos. No online ordering.",
  ],
  [
    "Thread · Clothing store",
    "Riya",
    "Build a clothing e-commerce app with product catalog, cart and online payments. Budget ₹80,000.",
  ],
  [
    "Placement portal",
    "Dev",
    "Our college needs a placement portal with student profiles and job applications.",
  ],
  [
    "Hospital appointments",
    "Arjun",
    "We need a hospital appointment platform with doctor search and booking. No payments.",
  ],
  [
    "Studio Interior",
    "Sara",
    "Create an interior design portfolio with gallery and enquiry form.",
  ],
  [
    "Olive · Restaurant bookings",
    "Ali",
    "We need restaurant table booking with email confirmation. Budget ₹32,000.",
  ],
];
export const reply =
  "Launch on 18 June 2027. Contact details only, no form. I will send the menu and prices. Can we add online ordering after all?";
export const defaults = {
  rate: 1000,
  day: 8,
  team: 1,
  buffer: 10,
  external: 0,
  testing: 0,
};
export type Pricing = typeof defaults;
export function estimate(hours: number, a: Pricing) {
  const labor = Math.round(a.rate * 100) * (hours + a.testing),
    base = labor + Math.round(a.external * 100),
    risk = Math.round((base * a.buffer) / 100);
  const total = base + risk;
  return {
    hours: hours + a.testing,
    labor,
    base,
    risk,
    total,
    days: Math.ceil((hours * (0.35 + 0.65 / a.team) + a.testing) / a.day),
    low: Math.round(base * 0.9),
    high: Math.round(total * 1.25),
  };
}
export function money(minor: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(minor / 100);
}
export type Fact = {
  title: string;
  quote: string;
  status: string;
  hours: number;
  key: string;
};
export const DOCUMENT_KINDS = [
  "Project Brief",
  "Software Requirements Specification",
  "Business Requirements Document",
  "Project Proposal",
  "Quotation",
  "Development Roadmap",
  "User Stories",
  "Acceptance Criteria",
  "Test Cases",
  "Functional Requirements",
  "Non-Functional Requirements",
  "Scope Agreement Draft",
  "Change Request Report",
  "Meeting Summary",
] as const;
export function humanLabel(key: string) {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}
export function shortcutHint(platform = "") {
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? "⌘ K" : "Ctrl+K";
}
export function safeHttpsUrl(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}
export const prompts: Record<string, string> = {
  budget: "What budget range should we work within?",
  deadline: "What exact date and milestone should we plan for?",
  menuOwner: "Who will provide the menu and prices?",
  contactType: "Should Contact show details only or include a form?",
  hosting: "Who will handle hosting?",
  acceptance: "How will you decide the work is ready?",
  style: "Could you share a design reference?",
};
export function extract(text: string) {
  const facts: Fact[] = [];
  function add(
    key: string,
    title: string,
    quote: string,
    hours = 0,
    status = "Confirmed",
  ) {
    if (!facts.some((r) => r.key === key && r.status === status))
      facts.push({ key, title, quote, hours, status });
  }
  for (const raw of text.split(
    /(?<=[.!?])\s+|\n|;|,\s*(?=(?:no |without |but ))/i,
  )) {
    const s = raw.trim();
    if (!s) continue;
    const before = facts.length;
    const excluded =
      /\b(no|without|exclude[d]?|remove|never|not|don['’]t|do not|isn['’]t)\b/i.test(
        s,
      );
    const status = excluded
      ? "Excluded"
      : /\b(maybe|might|possibly)\b/i.test(s)
        ? "Ambiguous"
        : "Confirmed";
    const match = (
      key: string,
      re: RegExp,
      title: string,
      hours = 0,
      state = status,
    ) => {
      const m = s.match(re);
      if (m) add(key, title || m[0], excluded ? s : m[0], hours, state);
    };
    match(
      "pages",
      /\b(three|two|four|five|six|\d+)[- ]pages?( website)?/i,
      "",
      4,
    );
    if (/pages?|website/i.test(s)) {
      match("home", /\bHome\b/i, "Home page", 6);
      match("menu", /\bMenu\b/i, "Menu page", 8);
      match("contact", /\bContact\b/i, "Contact page", 4);
    }
    match(
      "style",
      /modern|beautiful|stylish/i,
      "Visual direction",
      0,
      "Ambiguous",
    );
    match("style", /design reference[^.]*|style guide[^.]*/i, "");
    match(
      "deadline",
      /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
      "Delivery milestone",
      0,
      "Ambiguous",
    );
    match(
      "deadline",
      /\b(?:\d{1,2} [a-z]{3,9} 20\d{2}|20\d\d-\d\d-\d\d)\b/i,
      "",
    );
    match(
      "budget",
      /(?:₹|\$|€|INR|USD|rs\.?|budget(?: is| of)?[: ]*)\s*[\d,.]+[kK]?/i,
      "",
    );
    match(
      "photos",
      /(?:I|we).*(?:provide|send|share).*photos/i,
      "Client provides photos · awaiting assets",
    );
    match(
      "menuOwner",
      /(?:I|we).*(?:provide|send|share).*menu/i,
      "Client supplies menu and prices · awaiting assets",
    );
    match("contactType", /contact details only/i, "Contact details only");
    match("form", /\b(?:contact |enquiry )?form\b/i, "Contact form", 5);
    match("ordering", /online ordering|order online/i, "Online ordering", 24);
    match("payment", /(?:online )?payments?|checkout/i, "Payments", 18);
    match("hosting", /[^.]*hosting[^.]*/i, "");
    match("acceptance", /acceptance criteria[^.]*/i, "");
    match("technology", /wordpress|shopify|react|next\.js|vue|flutter/i, "");
    for (const term of [
      "login",
      "product catalog",
      "cart",
      "student profiles",
      "job applications",
      "doctor search",
      "booking",
      "gallery",
      "email confirmation",
      "dashboard",
      "search",
      "chat",
      "notifications",
      "registration",
      "analytics",
      "reports",
      "blog",
      "dark mode",
      "delivery tracking",
    ]) {
      if (term === "search" && /doctor search/i.test(s)) continue;
      match(term, new RegExp("\\b" + term + "\\b", "i"), "", 8);
    }
    if (
      before === facts.length &&
      s.length > 2 &&
      !/^(thanks|ok|yes|no)[.!]?$/i.test(s)
    )
      add(s.toLowerCase(), s.slice(0, 140), s, 8, status);
  }
  return facts;
}
export const uid = () => crypto.randomUUID();
export type Requirement = Fact & {
  id: string;
  mid: string;
  review: string;
  origin: string;
  replaces?: string;
  change: boolean;
  priority: string;
};
export type Message = {
  id: string;
  text: string;
  at: number;
  channel: string;
  out: boolean;
  external?: string;
};
export type Draft = {
  rich?: import("./content").Content;
  req: Requirement[];
  pricing: Pricing;
  doc: string;
  kind: string;
};
export type Approval = Draft & {
  asset?: string;
  currency: string;
  token: string;
  expires: number;
  version: number;
  state: string;
  comment: string;
  time: number;
};
export type Task = {
  id: string;
  rid: string;
  title: string;
  stage: string;
  owner: string;
  due: string;
  criteria: string;
};
export type Project = Draft & {
  id: string;
  name: string;
  client: string;
  clientEmail?: string;
  clientPhone?: string;
  messages: Message[];
  mode: string;
  archived: boolean;
  unread: boolean;
  version: number;
  history: (Draft & { at: number; label: string; version: number })[];
  links: Approval[];
  tasks: Task[];
  scenarios: { name: string; hours: number; pricing: Pricing }[];
  asked: string[];
  dismissedQuestions?: string[];
  processedJobs?: string[];
  channel: string;
  source: string;
};
export type Workspace = {
  rev: number;
  projects: Project[];
  profile: Record<string, string>;
  demo: boolean;
  events: { at: number; label: string; pid: string; read: boolean }[];
};
export function current(d: Draft) {
  return d.req.filter(
    (r) => !["Rejected", "Replaced", "Future"].includes(r.review),
  );
}
export function included(d: Draft) {
  return current(d).filter(
    (r) => r.review === "Accepted" && r.status === "Confirmed",
  );
}
export function cost(d: Draft) {
  return estimate(
    included(d).reduce((s, r) => s + r.hours, 0),
    d.pricing,
  );
}
export function questions(d: Draft) {
  const list = current(d),
    has = (key: string) =>
      list.some((r) => r.key === key && r.status !== "Ambiguous");
  return Object.keys(prompts).filter(
    (k) =>
      !has(k) &&
      (k === "menuOwner"
        ? has("menu")
        : k === "contactType"
          ? has("contact") && !has("form")
          : k === "style"
            ? list.some((r) => r.key === "style")
            : true),
  );
}
export function openQuestions(p: Project) {
  const dismissed = new Set(p.dismissedQuestions || []);
  return questions(p).filter((k) => !dismissed.has(k));
}
export function readiness(d: Draft) {
  const list = current(d),
    resolved = list.filter(
      (r) =>
        r.review === "Accepted" &&
        !["Ambiguous", "Conflicting"].includes(r.status) &&
        !list.some((n) => n.replaces === r.id),
    ).length;
  const total =
    list.length +
    (list.length
      ? questions(d).filter((k) => !list.some((r) => r.key === k)).length
      : 0);
  return {
    resolved,
    total,
    percent: total ? Math.round((100 * resolved) / total) : null,
  };
}
export function dependencies(r: Fact) {
  return /payment|ordering/.test(r.key)
    ? [
        "Payment gateway",
        "Merchant account",
        "Payment verification",
        "Transaction records",
        "Refund processing",
      ]
    : r.key === "menu"
      ? ["Menu content", "Photos"]
      : r.key === "form"
        ? ["Recipient address", "Spam protection"]
        : [];
}
export function record(
  w: Workspace,
  p: Project,
  label: string,
  revision = true,
) {
  if (revision) {
    p.version++;
    p.history.push(
      structuredClone({
        at: Date.now(),
        label,
        version: p.version,
        req: p.req,
        pricing: p.pricing,
        doc: p.doc,
        kind: p.kind,
        rich: p.rich,
      }),
    );
  }
  w.events.unshift({ at: Date.now(), label, pid: p.id, read: false });
}
export function ingest(
  w: Workspace,
  p: Project,
  text: string,
  channel: string,
  out = false,
  external?: string,
  facts = extract(text),
  origin = "Client",
) {
  if (
    p.messages.some((m) =>
      external
        ? m.external === external
        : m.out === out &&
          m.text.trim().toLowerCase() === text.trim().toLowerCase(),
    )
  )
    throw Error("Duplicate message");
  if (!out && facts.some((f) => !f.quote || !text.includes(f.quote)))
    throw Error("Unsupported evidence");
  if (out)
    for (const [key, question] of Object.entries(prompts)) {
      if (text.includes(question) && !p.asked.includes(key)) p.asked.push(key);
    }
  const m = { id: uid(), text, channel, out, at: Date.now(), external };
  p.messages.push(m);
  if (!out) {
    const old = current(p);
    for (const f of facts) {
      const prev =
        old.find((r) => r.key === f.key && r.review === "Accepted") ??
        old.find((r) => r.key === f.key);
      if (prev && prev.title === f.title && prev.status === f.status) continue;
      const change =
        (!!prev && prev.status !== "Ambiguous") ||
        (!prev &&
          ![
            "menuOwner",
            "contactType",
            "budget",
            "hosting",
            "acceptance",
            "deadline",
          ].includes(f.key) &&
          p.links.some((a) => a.state === "Approved"));
      p.req.push({
        ...f,
        id: uid(),
        mid: m.id,
        origin,
        review: "Pending",
        priority: change ? "High" : "Medium",
        change,
        replaces: prev?.id,
      });
    }
    p.unread = true;
  }
  record(
    w,
    p,
    out
      ? "Reply recorded"
      : p.req.some((r) => r.mid === m.id && r.change)
        ? "Scope change detected"
        : "Client message analysed",
    !out,
  );
  if (!out && p.mode === "Autopilot" && w.demo && w.profile.auto === "yes") {
    const qs = questions(p)
      .filter((k) => !p.asked.includes(k))
      .slice(0, 3);
    if (
      qs.length &&
      p.messages.filter((x) => x.out).length < Number(w.profile.limit || 3)
    ) {
      ingest(
        w,
        p,
        qs.map((k) => prompts[k]).join(" "),
        "Demo automation",
        true,
      );
    }
  }
}
export function review(p: Project, r: Requirement, action: string) {
  r.review = action;
  if (action === "Accepted") {
    if (r.status === "Ambiguous") r.status = "Confirmed";
    for (const old of p.req)
      if (
        old.id !== r.id &&
        old.key === r.key &&
        (old.review === "Accepted" || r.replaces === old.id)
      )
        old.review = "Replaced";
  }
}
export function create(
  w: Workspace,
  name: string,
  client: string,
  text = "",
  channel = "Manual",
) {
  const p: Project = {
    id: uid(),
    name,
    client,
    pricing: {
      ...defaults,
      rate: Number(w.profile.rate || 1000),
      team: Number(w.profile.team || 1),
      day: Number(w.profile.day || 8),
    },
    req: [],
    messages: [],
    mode: "Assisted",
    archived: false,
    unread: false,
    version: 0,
    history: [],
    links: [],
    tasks: [],
    scenarios: [],
    doc: "",
    kind: "Project Brief",
    asked: [],
    channel,
    source: "Local rules",
  };
  w.projects.unshift(p);
  if (text) ingest(w, p, text, channel);
  else record(w, p, "Project created");
  return p;
}
export function init(demo: boolean): Workspace {
  const w: Workspace = {
    rev: 0,
    projects: [],
    profile: demo
      ? { name: "Varun", currency: "INR", timezone: "Asia/Kolkata" }
      : {},
    demo,
    events: [],
  };
  if (demo)
    examples
      .slice()
      .reverse()
      .forEach(([name, client, msg], i) => {
        const p = create(w, name, client, msg, i % 2 ? "WhatsApp" : "Gmail");
        p.req
          .filter((r) => r.status !== "Ambiguous")
          .forEach((r) => review(p, r, "Accepted"));
        p.unread = i > 3;
        record(w, p, "Initial review");
      });
  return w;
}
export const stages = [
  "Backlog",
  "To Do",
  "In Progress",
  "Testing",
  "Completed",
];
export function generate(p: Project, currency: string) {
  const c = cost(p),
    list = included(p);
  const lines = list.map((r) => {
    const h = r.title + " · " + r.hours + " h";
    switch (p.kind) {
      case "Quotation":
        return h + " · " + money(p.pricing.rate * 100 * r.hours, currency);
      case "User Stories":
        return "As a user, I need " + r.title + ". Outcome to be confirmed.";
      case "Test Cases":
        return "Verify " + r.title + " against “" + r.quote + "”";
      case "Acceptance Criteria":
        return r.title + " · Confirm expected result with " + p.client;
      case "Development Roadmap":
        return (
          h +
          " · Prerequisites: " +
          (dependencies(r).join(", ") || "Review before scheduling")
        );
      case "Software Requirements Specification":
        return (
          h +
          " · " +
          r.priority +
          " priority · Source R" +
          (p.req.indexOf(r) + 1)
        );
      default:
        return h;
    }
  });
  const extra =
    p.kind === "Change Request Report"
      ? p.req
          .filter((r) => r.change)
          .map((r) => r.title + " · " + r.review + " · " + r.hours + " h")
      : p.kind === "Meeting Summary"
        ? p.messages.map((m) => m.text)
        : [];
  return [
    p.kind + " · " + p.name,
    "Prepared for " + p.client,
    "Scope and deliverables",
    ...lines.map((x) => "• " + x),
    ...extra,
    "Exclusions",
    ...current(p)
      .filter((r) => r.status === "Excluded" && r.review === "Accepted")
      .map((r) => "• " + r.title),
    "Estimate · " +
      money(c.total, currency) +
      " / " +
      c.days +
      " working days (indicative)",
    "To Be Confirmed",
    ...questions(p).map((k) => prompts[k]),
    ...current(p)
      .filter((r) => r.review !== "Accepted")
      .map((r) => r.title + " · " + r.review),
  ].join("\n");
}
