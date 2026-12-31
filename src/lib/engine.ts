export const defaults = {
  serial: 35,
  availability: 100,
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
    days: Math.ceil(
      (hours * (a.serial / 100 + (1 - a.serial / 100) / a.team) + a.testing) /
        ((a.day * a.availability) / 100),
    ),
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
  question?: string;
  risk?: string;
  needs?: string[];
  effort?: string;
  decision?: string;
  inference?: boolean;
  category?: string;
  title: string;
  quote: string;
  status: string;
  hours: number;
  key: string;
};
export const prompts: Record<string, string> = {
  budget: "What budget range should we work within?",
  deadline: "What exact date and milestone should we plan for?",
  menuOwner: "Who will provide the menu and prices?",
  contactType: "Should Contact show details only or include a form?",
  hosting: "Who will handle hosting?",
  acceptance: "How will you decide the work is ready?",
  style: "Could you share a design reference?",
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
export const doubleNegationPattern =
  /\b(?:not without|not exclude|do not (?:remove|drop|exclude|break|lose|skip|omit|disable)|don['’]t want to (?:drop|remove|exclude|break|lose|skip|omit|disable)|do not want to (?:drop|remove|exclude|break|lose|skip|omit|disable)|don['’]t (?:drop|remove|exclude|break|lose|skip|omit|disable)|never (?:omit|exclude|remove|drop|break|lose)|won['’]t (?:drop|remove|exclude|break|lose|skip|omit|disable)|not optional)\b/i;
export const extract = (text: string) => {
  const facts: Fact[] = [];
  function add(
    key: string,
    title: string,
    quote: string,
    hours = 0,
    status = "Confirmed",
  ) {
    if (
      !facts.some(
        (r) => r.key === key && r.status === status && r.title === title,
      )
    )
      facts.push({ key, title, quote, hours, status });
  }
  for (const raw of text.split(
    /(?<=[.!?])\s+|\n|;|,\s*(?=(?:no |without |but ))|\s+(?:but|however|and also)\s+|\s+and\s+(?=(?:no |not |without |we |need |add |include |two.factor|2fa|[a-z]+ [a-z]+(?:[.!?]|$)|custom |an? ))|\s+with\s+(?=confidence scores)/i,
  )) {
    const s = raw.trim();
    if (!s) continue;
    const before = facts.length;
    const excluded =
      /नहीं|मत जोड़|వద్దు|అవసరం లేదు/.test(s) ||
      /\b(no|without|exclude[d]?|remove|never|not|don['’]t|do not|isn['’]t)\b/i.test(
        s,
      );
    const status =
      doubleNegationPattern.test(s) ||
      /[?？]|शायद|हो सकता|अगर|కావచ్చు|బహుశా|అయితే/.test(s) ||
      /\b(?:if|optional|could|maybe|possibly|unless|might)\b/i.test(s)
        ? "Ambiguous"
        : excluded
          ? "Excluded"
          : "Confirmed";
    const match = (
      key: string,
      re: RegExp,
      title: string,
      hours = 0,
      state = status,
    ) => {
      const m = s.match(re);
      if (m)
        add(
          key,
          title || m[0],
          excluded || state === "Ambiguous" ? s : m[0],
          hours,
          state,
        );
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
    match(
      "twoFactor",
      /two[- ]factor authentication|2FA/i,
      "Two-factor authentication",
    );
    match("platform", /\b(?:ios|android|web|mobile) app(?:lication)?\b/i, "");
    match(
      "deadline",
      /\b(?:(?:in|within) \d+ (?:days?|weeks?|months?)|tomorrow|next (?:week|month))\b/i,
      "",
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
    if (/\bbooking form\b/i.test(s))
      match("booking", /booking form/i, "Booking form");
    else match("form", /\b(?:contact |enquiry )?form\b/i, "Contact form", 5);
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
      if (term === "booking" && /\bbooking form\b/i.test(s)) continue;
      if (term === "search" && /doctor search/i.test(s)) continue;
      match(term, new RegExp("\\b" + term + "\\b", "i"), "", 0);
    }
    if (
      before === facts.length &&
      s.length > 2 &&
      !/^(thanks|ok|yes|no)[.!]?$/i.test(s)
    ) {
      const title =
        s
          .replace(/^(?:we |i )?(?:need|want|require|add|include)\s+/i, "")
          .replace(/[.!?]$/, "")
          .trim() || s;
      add(title.toLowerCase(), title.slice(0, 120), s, 0, status);
      const fact = facts.at(-1);
      if (fact && status !== "Excluded")
        fact.question =
          "What outcome should we verify for “" + fact.title + "”?";
    }
  }
  for (const f of facts) {
    if (
      ["budget", "deadline"].includes(f.key) &&
      facts.some((other) => other !== f && other.key === f.key)
    )
      f.status = "Ambiguous";
    if (
      facts.some(
        (other) =>
          other !== f && other.key === f.key && other.status !== f.status,
      )
    )
      f.status = "Ambiguous";
    if (f.status === "Ambiguous" && !prompts[f.key])
      f.question =
        "Should “" + f.title + "” be included, and under what conditions?";
    if (f.key === "twoFactor")
      f.needs = ["Identity service", "Recovery method"];
  }
  return facts;
};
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
  sender?: string;
  invalidWindow?: boolean;
  thread?: string;
  delivery?: string;
  subject?: string;
  reference?: string;
  replyTo?: string;
};
export type Draft = {
  rich?: import("./content").Content;
  req: Requirement[];
  pricing: Pricing;
  doc: string;
  kind: string;
};
export type Approval = Draft & {
  projectName?: string;
  clientName?: string;
  draftOnly?: boolean;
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
export type DocumentVersion = {
  id: string;
  kind: string;
  doc: string;
  docSource?: string;
  rich?: Draft["rich"];
  version: number;
  at: number;
  scope: number;
};
export type Project = Draft & {
  gmail?: { email: string; connection: string; threads: string[] };
  docSource?: string;
  processedJobs?: string[];
  conversation?: NonNullable<Project["answer"]>[];
  answer?: {
    text: string;
    query: string;
    citations: { id: string; quote: string }[];
    source: string;
  };
  documents: DocumentVersion[];
  documentId?: string;
  clientId: string;
  currency: string;
  followup?: { due: number; attempts: number; message: string };
  suggestions?: string[];
  reviewedDeps?: Record<string, string>;
  id: string;
  name: string;
  client: string;
  messages: Message[];
  mode: string;
  archived: boolean;
  unread: boolean;
  version: number;
  history: (Draft & { at: number; label: string; version: number })[];
  links: Approval[];
  tasks: Task[];
  scenarios: {
    name: string;
    hours: number;
    pricing: Pricing;
    selected?: string[];
    settings?: Record<string, string>;
  }[];
  asked: string[];
  channel: string;
  source: string;
};
export type Workspace = {
  rev: number;
  projects: Project[];
  profile: Record<string, string>;
  clients: {
    id: string;
    name: string;
    email: string;
    phone: string;
    archived: boolean;
  }[];
  role?: string;
  workspaceId?: string;
  baseUrl?: string;
  local?: boolean;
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
export function deliverable(r: Fact) {
  return (
    ![
      "deadline",
      "budget",
      "hosting",
      "acceptance",
      "menuOwner",
      "contactType",
      "photos",
      "style",
      "technology",
    ].includes(r.key) &&
    !["constraint", "timeline", "budget", "acceptance", "objective"].includes(
      r.category || "",
    )
  );
}
export function cost(d: Draft) {
  return estimate(
    included(d)
      .filter(deliverable)
      .reduce((s, r) => s + r.hours, 0),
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
  return r.needs?.length
    ? r.needs
    : /payment|ordering/.test(r.key)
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
  if (out) delete p.followup;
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
        old.find((r) => r.key === f.key) ??
        p.req.findLast((r) => r.key === f.key && r.mid === m.id);
      if (
        prev &&
        prev.title.toLowerCase() === f.title.toLowerCase() &&
        prev.status === f.status &&
        prev.mid !== m.id
      )
        continue;
      const change =
        (!!prev && prev.status !== "Ambiguous") ||
        (!prev &&
          f.status !== "Excluded" &&
          ![
            "menuOwner",
            "contactType",
            "budget",
            "hosting",
            "acceptance",
            "deadline",
          ].includes(f.key) &&
          (p.links.some((a) => a.state === "Approved") ||
            old.some((r) => r.review === "Accepted")));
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
  if (!out && p.mode === "Assisted follow-up" && w.profile.auto === "yes") {
    delete p.followup;
    const qs = clarify(p).slice(0, 3);
    if (
      qs.length &&
      p.messages.filter((x) => x.out).length < Number(w.profile.limit || 3)
    ) {
      p.followup = {
        due: Date.now() + Number(w.profile.followHours || 24) * 3600000,
        attempts: 0,
        message: qs.join(" "),
      };
      record(w, p, "Clarification draft scheduled", false);
    }
  }
}
export function review(p: Project, r: Requirement, action: string) {
  r.review = action;
  if (action === "Accepted") {
    if (r.status === "Ambiguous" && !r.decision) {
      r.review = "Clarify";
      return;
    }
    if (r.status === "Ambiguous" && r.decision) r.status = "Confirmed";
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
  let contact = w.clients.find(
    (c) => !c.archived && c.name.toLowerCase() === client.toLowerCase(),
  );
  if (!contact) {
    contact = {
      id: uid(),
      name: client,
      email: "",
      phone: "",
      archived: false,
    };
    w.clients.push(contact);
  }
  const p: Project = {
    clientId: contact.id,
    currency: w.profile.currency || "INR",
    documents: [],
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
export function init(): Workspace {
  return { rev: 0, projects: [], profile: {}, events: [], clients: [] };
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
    list = included(p).filter(deliverable);
  const lines = list.map((r) => {
    const h =
      r.title +
      (r.hours
        ? " · " + r.hours + " h"
        : !deliverable(r)
          ? ""
          : " · effort unestimated");
    switch (p.kind) {
      case "Business Requirements Document":
        return (
          "Stakeholder need · " + r.title + " · " + r.priority + " priority"
        );
      case "Project Proposal":
        return "Proposed delivery · " + h;
      case "Functional Requirements":
        return (
          "FR-" +
          (p.req.indexOf(r) + 1) +
          " · " +
          r.title +
          " · verify against R" +
          (p.req.indexOf(r) + 1)
        );
      case "Non-Functional Requirements":
        return (
          r.title +
          " · " +
          (r.category === "quality"
            ? r.quote
            : "Performance, accessibility and reliability targets pending review")
        );
      case "Scope Agreement Draft":
        return "Agreed item for review · " + r.title;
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
          (p.reviewedDeps?.[r.id] === "Rejected"
            ? "Rejected by reviewer"
            : (dependencies(r).join(", ") || "Review before scheduling") +
              " · " +
              (p.reviewedDeps?.[r.id] || "Pending review"))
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
        ? p.messages.filter((m) => !m.external).map((m) => m.text)
        : [];
  return [
    p.kind + " · " + p.name,
    "Prepared for " + p.client,
    (
      {
        "Project Brief": "Objectives and deliverables",
        "Software Requirements Specification":
          "System requirements · priority and traceability",
        "Business Requirements Document":
          "Business outcomes · stakeholder needs for " + p.client,
        "Project Proposal": "Proposed work packages · subject to client review",
        Quotation:
          "Itemised labour at " +
          money(p.pricing.rate * 100, currency) +
          "/h · testing " +
          p.pricing.testing +
          " h · buffer " +
          p.pricing.buffer +
          "% · expenses " +
          money(p.pricing.external * 100, currency),
        "Development Roadmap": "Work sequence and suggested prerequisites",
        "User Stories": "User goals and expected outcomes",
        "Acceptance Criteria": "Sign-off conditions",
        "Test Cases":
          "Verification plan · compare observed and expected results",
        "Functional Requirements":
          "Functional behaviour · review each capability",
        "Non-Functional Requirements":
          "Quality attributes · validate measurable targets for each deliverable",
        "Scope Agreement Draft":
          "Scope of work · changes require renewed review by " + p.client,
        "Change Request Report": "Baseline and proposed variations",
        "Meeting Summary": "Decisions and discussion log",
      } as Record<string, string>
    )[p.kind] || "Scope and deliverables",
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
    "Constraints and client inputs",
    ...included(p)
      .filter((r) => !deliverable(r))
      .map((r) => r.title),
    "Evidence register",
    ...current(p)
      .filter((r) => r.review === "Accepted")
      .map((r) => {
        const m = p.messages.find((m) => m.id === r.mid);
        return (
          "R" +
          (p.req.indexOf(r) + 1) +
          " · " +
          r.title +
          " · " +
          (m
            ? m.channel +
              " · " +
              new Date(m.at).toISOString() +
              " · " +
              m.id +
              " · “" +
              r.quote +
              "”"
            : "Human decision") +
          (r.decision ? " · " + r.decision : "")
        );
      }),
    "To Be Confirmed",
    ...questions(p).map((k) => prompts[k]),
    ...current(p)
      .filter((r) => r.review !== "Accepted")
      .map((r) => r.title + " · " + r.review),
  ].join("\n");
}
export function clarify(p: Project) {
  const custom = current(p)
    .filter((r) => r.review !== "Accepted" && r.status !== "Excluded")
    .flatMap((r) => (r.question ? [r.question] : []));
  return [...new Set([...custom, ...questions(p).map((k) => prompts[k])])]
    .filter((q) => !p.messages.some((m) => m.out && m.text.includes(q)))
    .slice(0, 5);
}
export function shortcutHint(platform = "") {
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? "⌘ K" : "Ctrl+K";
}
export function blockers(p: Draft) {
  const unresolved = current(p).filter(
    (r) =>
      r.review !== "Accepted" ||
      r.status === "Ambiguous" ||
      r.status === "Conflicting",
  );
  return [
    ...(!included(p).some(deliverable) ? ["Accept a deliverable"] : []),
    ...included(p)
      .filter((r) => deliverable(r) && !r.hours && r.origin !== "Edited")
      .map((r) => "Review hours for " + r.title),
    ...unresolved.map((r) => r.title),
    ...questions(p).map((k) => prompts[k]),
  ];
}
