"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  Menu,
  X,
  Check,
  MessageSquareText,
  Sparkles,
  CircleHelp,
  ArrowDown,
} from "lucide-react";
import { useState } from "react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import {
  create,
  init,
  Project,
  generate,
  review,
  clarify,
  included,
  deliverable,
  current,
} from "@/lib/engine";
import { download } from "@/lib/client";
function Organizer() {
  const [request, write] = useState(""),
    [project, set] = useState<Project>(),
    [doc, edit] = useState("");
  function organize() {
    const p = create(init(), "My request", "Review", request.trim());
    for (const r of p.req)
      if (r.status !== "Ambiguous") review(p, r, "Accepted");
    set(p);
    edit(generate(p, p.currency));
  }
  return (
    <section className="chapter" id="organise">
      <div className="eyebrow">
        <b />
        Private organiser
      </div>
      <h2>
        Start with <em>one message.</em>
      </h2>
      <div className="stack">
        <label>
          Paste a client request
          <textarea
            rows={5}
            maxLength={30000}
            value={request}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <small>
          Limited local rules · Text stays in this tab. Check each
          interpretation. Download your edits before leaving.
        </small>
        <Button
          disabled={!request.trim()}
          onClick={() => {
            if (!project || confirm("Replace the working brief and checklist?"))
              organize();
          }}
        >
          Organise request
        </Button>
        {project && (
          <div className="duo" key={project.id}>
            <div className="stack">
              <h3>Deliverables checklist</h3>
              {included(project)
                .filter(deliverable)
                .map((r) => (
                  <label key={r.id}>
                    <input type="checkbox" /> {r.title}
                  </label>
                ))}
              <h3>Source evidence</h3>
              {current(project).map((r) => (
                <div key={r.id}>
                  <strong>
                    {r.status} · {r.title}
                  </strong>
                  <blockquote>{r.quote}</blockquote>
                </div>
              ))}
              <h3>Missing details &amp; questions</h3>
              {[
                ...new Set([
                  ...clarify(project),
                  ...project.req.flatMap((r) =>
                    r.question ? [r.question] : [],
                  ),
                ]),
              ].map((q) => (
                <p key={q}>{q}</p>
              ))}
            </div>
            <div className="stack">
              <label>
                Editable project brief
                <textarea
                  rows={22}
                  value={doc}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <Button
                disabled={!doc.trim()}
                onClick={() => download(new Blob([doc]), "Project-Brief-v1.md")}
              >
                Download brief
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
export default function Landing() {
  const [open, toggle] = useState(false),
    [deadline, pick] = useState(false);
  return (
    <main className="public">
      <header>
        <Brand />
        <button
          className="mobile"
          aria-expanded={open}
          aria-label="Toggle navigation"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? "open" : ""} onClick={() => toggle(false)}>
          <a href="#product">Product</a>
          <a href="#how">How it works</a>
          <a href="#integrations">Integrations</a>
          <Link href="/login">Sign in</Link>
          <Button asChild>
            <Link href="/signup">
              Get started <ArrowUpRight size={17} />
            </Link>
          </Button>
        </nav>
      </header>
      <section id="product" className="intro">
        <div className="copy">
          <div className="eyebrow">
            <b />
            Project briefs &amp; approvals
          </div>
          <h1>
            Clarity in
            <br />
            <em>every detail.</em>
          </h1>
          <p>
            Turn client conversations into a clear scope, a cost estimate and a
            brief you can both sign off on.
          </p>
          <Button asChild>
            <Link href="/signup">
              Create your first brief <ArrowUpRight size={18} />
            </Link>
          </Button>
          <a href="#organise" className="localLink">
            Organise a message locally <ArrowDown size={16} />
          </a>
        </div>
        <div className="illustration">
          <div className="incoming stack">
            <div className="row spread">
              <span className="row">
                <MessageSquareText size={17} /> Client message
              </span>
              <small>Illustration</small>
            </div>
            <p>
              “We need a <mark>booking form</mark> on the site. Could we launch{" "}
              <mark>next Friday?</mark>”
            </p>
          </div>
          <div className="wire">
            <Sparkles size={15} /> AI extraction
          </div>
          <div className="output stack">
            <div className="row spread">
              <h2>Project brief</h2>
              <small>Awaiting review</small>
            </div>
            <button aria-pressed={!deadline} onClick={() => pick(false)}>
              <Check size={17} />
              Booking form <span>Confirmed</span>
            </button>
            <button aria-pressed={deadline} onClick={() => pick(true)}>
              <CircleHelp size={17} />
              Launch date <span>Unclear</span>
            </button>
            <div aria-live="polite" className="evidenceLine">
              {deadline
                ? "Clarify · Which date and time zone do you mean by “next Friday”?"
                : "Evidence · “We need a booking form on the site.”"}
            </div>
          </div>
        </div>
      </section>
      <section id="how" className="chapter night">
        <div className="eyebrow">
          <b />
          How it works
        </div>
        <h2>
          From first request <em>to approval.</em>
        </h2>
        <div className="duo">
          <div>
            <h3>01 · Review the evidence</h3>
            <p>
              Paste a request or import a conversation. Check the original words
              behind each suggestion and ask about missing details.
            </p>
          </div>
          <div>
            <h3>02 · Agree on scope</h3>
            <p>
              Set hours and rates, compare schedules and edit your brief. Share
              a draft for feedback or send the resolved scope for approval.
            </p>
          </div>
        </div>
      </section>
      <Organizer />
      <section className="chapter" id="integrations">
        <div className="eyebrow">
          <b />
          Integrations
        </div>
        <h2>
          Bring the conversation <em>with you.</em>
        </h2>
        <p>
          Start with pasted text and files. With provider setup and permission,
          import Gmail threads, receive WhatsApp messages and analyse
          requirements with Gemini or a local model.
        </p>
        <Link href="/login">Sign in to manage connections ↗</Link>
      </section>
      <footer className="row">
        <Brand />
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>
    </main>
  );
}
