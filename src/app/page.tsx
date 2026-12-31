"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  MessageSquareText,
  Sparkles,
  CircleHelp,
} from "lucide-react";
import { useEffect, useState } from "react";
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
  const [ordering, pick] = useState(true);
  const [organise, showOrganiser] = useState(false);
  useEffect(() => {
    function reveal() {
      if (location.hash === "#organise") {
        showOrganiser(true);
        requestAnimationFrame(() =>
          document.getElementById("organise")?.scrollIntoView(),
        );
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <main className="public">
      <header>
        <Brand />
        <nav aria-label="Main">
          <a href="#how">How it works</a>
          <Link href="/login">Sign in</Link>
        </nav>
      </header>
      <section id="product" className="intro">
        <div className="copy">
          <div className="eyebrow">
            <b />
            Project briefs &amp; approvals
          </div>
          <h1>
            From chat to
            <br />
            <em>clear scope.</em>
          </h1>
          <p>
            Catch changes in client requests, see what they cost and turn the
            agreed scope into a project brief.
          </p>
          <Button asChild>
            <Link href="/demo">
              Try Demo <ArrowUpRight size={18} />
            </Link>
          </Button>
          <small className="localLink">
            Explore a sample project without signing up.
          </small>
        </div>
        <div className="illustration">
          <div className="incoming stack">
            <div className="row spread">
              <span className="row">
                <MessageSquareText size={17} /> Juniper Café
              </span>
              <small>Sample request</small>
            </div>
            <p>
              “I need a <mark>three-page website</mark> for my café. Can we add{" "}
              <mark>online ordering</mark> after all?”
            </p>
          </div>
          <div className="wire">
            <Sparkles size={15} /> Scope review
          </div>
          <div className="output stack">
            <div className="row spread">
              <h2>Project brief</h2>
              <small>Draft</small>
            </div>
            <button aria-pressed={!ordering} onClick={() => pick(false)}>
              <Check size={17} /> Café website <span>Confirmed</span>
            </button>
            <button aria-pressed={ordering} onClick={() => pick(true)}>
              <CircleHelp size={17} /> Online ordering <span>Unclear</span>
            </button>
            <div aria-live="polite" className="evidenceLine">
              {ordering
                ? "Should ordering be ready at launch or wait for a later phase?"
                : "Three pages · Home, Menu and Contact"}
            </div>
          </div>
        </div>
      </section>
      <section id="how" className="night walkthrough">
        <h2>How it works</h2>
        <div>
          <h3>Review the request</h3>
          <p>Check each requirement against the client’s words.</p>
        </div>
        <div>
          <h3>Resolve changes</h3>
          <p>Compare costs and timelines before adding a feature.</p>
        </div>
        <div>
          <h3>Share the brief</h3>
          <p>
            Give the client a draft with the scope, price and open questions.
          </p>
        </div>
      </section>
      {organise && <Organizer />}
      <footer className="row">
        <a href="#organise" onClick={() => showOrganiser(true)}>
          Organise your own request
        </a>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>
    </main>
  );
}
