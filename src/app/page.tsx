"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  FileCheck2,
  FileText,
  Layers,
  ListChecks,
  Menu,
  MessagesSquare,
  Plus,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { Brand } from "@/frontend/components/Brand";
import { Button } from "@/frontend/components/ui/button";
import { examples, extract, estimate, defaults, money } from "@/shared/engine";
import "@/frontend/styles/landing.css";

const steps = [
  {
    icon: MessagesSquare,
    title: "Capture the conversation",
    detail: "Bring client messages into one place.",
    href: "#product",
  },
  {
    icon: ListChecks,
    title: "Clarify the scope",
    detail: "Check requirements and flag gaps.",
    href: "#requirements",
  },
  {
    icon: FileCheck2,
    title: "Get approval",
    detail: "Share a priced brief for sign-off.",
    href: "#approval",
  },
];

function Navigation() {
  const [open, setOpen] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div className="wrap topbar">
        <Brand />
        <button
          suppressHydrationWarning
          className="menuToggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="navigation"
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="navigation"
          aria-label="Main"
          className={open ? "open" : ""}
          onClick={() => setOpen(false)}
        >
          <a href="#product">Product</a>
          <a href="#how">How it works</a>
          <a href="#integrations">Integrations</a>
          <a href="#faq">FAQ</a>
          <Link href="/login">Sign in</Link>
          <Button asChild>
            <Link href="/signup">
              Get started <ArrowUpRight size={17} />
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

const baseHours = 22;
function ProjectPreview({ hours }: { hours: number }) {
  const price = estimate(baseHours + hours, defaults);
  return (
    <figure
      className="preview"
      aria-label="Sample client message and project brief"
    >
      <div className="backSheet" />
      <div className="briefSheet">
        <svg
          className="clip"
          viewBox="0 0 36 100"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="brass">
              <stop stopColor="var(--accent)" />
              <stop offset=".48" stopColor="var(--gold)" />
              <stop offset="1" stopColor="var(--accent)" />
            </linearGradient>
          </defs>
          <path
            d="M5 22V18C5 -1 32 -1 32 18V82C32 99 10 99 10 82V28C10 16 25 16 25 28V73"
            stroke="url(#brass)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
        <div className="sheetLabel">
          <FileText /> Project brief
        </div>
        <h2>Juniper Café Website</h2>
        <Image
          src="/juniper-cafe.webp"
          width={1350}
          height={450}
          alt="Watercolour of Juniper Café with striped blue awnings"
          preload
          unoptimized
        />
        <dl>
          <div>
            <dt>
              <Layers />
              Scope
            </dt>
            <dd>{hours ? "Website + ordering" : "3-page website"}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays />
              Timeline
            </dt>
            <dd>{price.days} working days</dd>
          </div>
          <div>
            <dt>
              <Wallet />
              Estimate
            </dt>
            <dd>{money(price.total)}</dd>
          </div>
        </dl>
      </div>
      <svg
        className="inkArrow"
        aria-hidden="true"
        viewBox="0 0 116 156"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path
          d="M69 151C-40 78 67 30 64 83C61 128 -58 41 108 9"
          strokeDasharray="6 7"
        />
        <path d="M89 2L110 8L98 26" strokeLinejoin="round" />
      </svg>
      <figcaption className="message">
        <div>
          <span>M</span>
          <strong>Mira</strong> · Juniper Café <time>10:24 AM</time>
        </div>
        <p>
          {hours ? (
            <>
              “Can we add <mark>online ordering</mark> after all?”
            </>
          ) : (
            <>
              “I need a <mark>three-page website</mark> for my café. Can we
              launch by Friday?”
            </>
          )}
        </p>
      </figcaption>
    </figure>
  );
}

function RequestLab() {
  const [input, write] = useState(examples[0][2]);
  const [original, showOriginal] = useState(true);
  const results = original ? [] : extract(input.trim());
  return (
    <section className="wrap lab" id="product">
      <div>
        <div className="kicker">Interactive example</div>
        <h2>
          Start with a <em>message.</em>
        </h2>
        <p>
          Pick a sample or try a fictional request. BriefReady checks the text
          in your browser using local rules.
        </p>
        <label htmlFor="lab-sample-project">
          Sample project
          <select
            id="lab-sample-project"
            name="sampleProject"
            suppressHydrationWarning
            onChange={(e) => {
              const message = examples[Number(e.target.value)][2];
              write(message);
              showOriginal(true);
            }}
          >
            {examples.map(([name], i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <textarea
          id="lab-sample-requirement"
          name="sampleRequirement"
          suppressHydrationWarning
          aria-label="Sample requirement"
          value={input}
          onChange={(e) => {
            write(e.target.value);
            showOriginal(true);
          }}
          maxLength={2000}
        />
        <Button
          suppressHydrationWarning
          disabled={!input.trim()}
          onClick={() => {
            showOriginal(false);
            const panel = document.getElementById("requirements");
            panel?.focus({ preventScroll: true });
            panel?.scrollIntoView({ block: "nearest" });
          }}
        >
          Analyse locally <ArrowRight size={18} />
        </Button>
      </div>
      <div className="results" id="requirements" tabIndex={-1}>
        <div className="switcher">
          <button
            suppressHydrationWarning
            aria-pressed={original}
            onClick={() => showOriginal(true)}
          >
            Original message
          </button>
          <button
            suppressHydrationWarning
            disabled={!input.trim()}
            aria-pressed={!original}
            onClick={() => showOriginal(false)}
          >
            Project scope
          </button>
        </div>
        <div aria-live="polite" className="facts">
          {original ? (
            <blockquote>
              {input.trim()
                ? "“" + input + "”"
                : "Enter a client message to begin."}
            </blockquote>
          ) : results.length ? (
            results.map(({ key, title, quote, status }) => (
              <details key={key + status}>
                <summary>
                  <span>{title}</span>
                  <small data-status={status}>
                    {status === "Ambiguous" ? "Clarify" : status}
                  </small>
                  <ChevronDown size={16} />
                </summary>
                <p>“{quote}”</p>
              </details>
            ))
          ) : (
            <p>Try including a deliverable, a budget or a deadline.</p>
          )}
        </div>
        {!original && results.length > 0 && (
          <small>Open a requirement to see the client’s words.</small>
        )}
      </div>
    </section>
  );
}

const questions = [
  [
    "Can I try BriefReady without an account?",
    "Yes. Explore the live demo with six sample projects. You can reset the workspace in Settings. Use fictional information while testing.",
  ],
  [
    "Do I need to connect my inbox?",
    "No. You can paste a client message directly. The demo uses sample messages and simulated replies.",
  ],
  [
    "Who approves a project brief?",
    "You review the scope, resolve open questions and share a link. Your client can approve that version or ask for changes.",
  ],
  [
    "What if the scope changes after approval?",
    "New requests become revisions. The earlier approved version stays in the project history.",
  ],
];

export default function Landing() {
  const [hours, adjust] = useState(0);
  const price = estimate(baseHours + hours, defaults);
  return (
    <main className="landing">
      <Navigation />
      <section className="hero">
        <div className="wrap spreadHero">
          <div className="headline">
            <div className="kicker">
              <Sparkles size={18} /> AI-assisted project briefs
            </div>
            <h1>
              Turn client chats{" "}
              <br />
              {"into\u00a0"}
              <em>
                clear briefs.
                <svg
                  viewBox="0 0 342 18"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 16Q125 -7 339 9Q145 1 2 16M43 17Q202 2 292 13Q185 6 43 17"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
            <p>
              Pull requirements from client messages, spot missing details and
              share a cost estimate and brief for approval.
            </p>
            <div className="heroActions">
              <Button asChild>
                <Link href="/demo">
                  Explore live demo <ArrowUpRight size={20} />
                </Link>
              </Button>
              <a href="#how">
                <span>
                  <ArrowDown size={17} />
                </span>
                How it works
              </a>
            </div>
            <small>
              <Check size={15} /> No sign-up required for the demo
            </small>
          </div>
          <ProjectPreview hours={hours} />
        </div>
      </section>
      <section className="workflow" id="how" aria-label="How it works">
        <div className="wrap">
          {steps.map(({ icon: Icon, title, detail, href }) => (
            <a href={href} key={href}>
              <Icon aria-hidden="true" strokeWidth={1.3} />
              <div>
                <h2>{title}</h2>
                <p>{detail}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
      <RequestLab />
      <section className="change" id="approval">
        <div className="wrap">
          <div>
            <div className="kicker">Scope simulator</div>
            <h2>
              “Can we add <em>online ordering?</em>”
            </h2>
            <p>
              Juniper Café wants to take orders online. Adjust the extra hours
              for checkout and order management to see the impact before asking
              for approval.
            </p>
          </div>
          <div>
            <div className="price" aria-live="polite">
              <strong>{money(price.total)}</strong> {price.days} working days
            </div>
            <label>
              Additional development hours <b>{hours} h</b>
              <input
                id="hero-extra-hours"
                name="extraHours"
                suppressHydrationWarning
                type="range"
                min="0"
                max="80"
                value={hours}
                onChange={(e) => adjust(+e.target.value)}
              />
            </label>
            <small>
              {baseHours} base hours · {money(defaults.rate * 100)}/hour ·{" "}
              {defaults.buffer}% buffer
            </small>
          </div>
        </div>
      </section>
      <section className="wrap extras" id="integrations">
        <div>
          <div className="kicker">Integrations</div>
          <h2>Client channels</h2>
          <dl>
            {["Gmail", "WhatsApp", "GitHub", "Calendar"].map((name, i) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{i < 2 ? "Demo · Live setup required" : "Planned"}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div id="faq">
          <div className="kicker">FAQ</div>
          <h2>Common questions</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <Plus size={19} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <div className="wrap">
          <Brand />
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/login">Sign in</Link>
        </div>
      </footer>
    </main>
  );
}
