"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Menu, X, ArrowDown, Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { examples, extract, estimate, defaults, money } from "@/lib/engine";
export default function Landing() {
  const [open, toggle] = useState(false),
    [split, compare] = useState(52),
    [input, write] = useState(examples[0][2]),
    [sample, analyse] = useState(""),
    [hours, adjust] = useState(0);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    let clean = () => {},
      active = true;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (!active) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          gsap.fromTo(
            ".art img",
            { yPercent: 0 },
            {
              yPercent: -6,
              scale: 1.04,
              scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            },
          );
          gsap.from(".insight", {
            opacity: 0,
            y: 30,
            stagger: 0.2,
            scrollTrigger: { trigger: ".story", start: "top 70%" },
          });
        });
        clean = () => ctx.revert();
      },
    );
    return () => {
      active = false;
      clean();
    };
  }, []);
  return (
    <main className="public">
      <header>
        <Brand />
        <button
          className="mobile"
          onClick={() => toggle(!open)}
          aria-label="Toggle navigation"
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
      <section
        className="hero"
        onPointerMove={(e) => {
          e.currentTarget.style.setProperty(
            "--shift",
            (e.clientX / window.innerWidth - 0.5) * 12 + "px",
          );
        }}
      >
        <div className="art">
          <Image
            src="/folder.webp"
            alt="Gold embossed BriefReady folio and project brief on sunlit travertine"
            fill
            priority
            unoptimized
          />
        </div>
        <div className="copy">
          <div className="eyebrow">
            <b /> AI-powered project briefs
          </div>
          <h1>
            Clarity in
            <br />
            <em>every detail.</em>
          </h1>
          <p>
            Turn client conversations into a project brief you can both approve.
          </p>
          <Button asChild>
            <Link href="/demo">
              Explore live demo <ArrowUpRight size={20} />
            </Link>
          </Button>
        </div>
        <div className="steps">
          {["Conversation", "Clarification", "Approval"].map((s, i) => (
            <a key={s} href={["#product", "#how", "#approval"][i]}>
              <span>0{i + 1}</span> {s}
            </a>
          ))}
          <a aria-label="Scroll to product" href="#product">
            <ArrowDown size={18} />
          </a>
        </div>
      </section>
      <section className="chapter story" id="product">
        <div className="eyebrow">01 &nbsp; / &nbsp; Conversation</div>
        <h2>
          From conversation to <em>clarity.</em>
        </h2>
        <div className="duo">
          <blockquote>
            “I need a <mark>three-page website</mark> for my café by Friday. No
            online ordering.”<small>Mira · Juniper Café</small>
          </blockquote>
          <div className="paper">
            <h3>Project brief</h3>
            {[
              "Three-page website",
              "Excluded · Online ordering",
              "Which Friday should we launch?",
            ].map((t) => (
              <p key={t} className="insight">
                {t}
              </p>
            ))}
          </div>
        </div>
        <div className="compare">
          <div>Before &nbsp; / &nbsp; “Modern. Maybe Friday?”</div>
          <div style={{ clipPath: "inset(0 0 0 " + split + "%)" }}>
            After &nbsp; / &nbsp; Launch on 18 June 2027
          </div>
          <input
            aria-label="Compare before and after"
            type="range"
            value={split}
            onChange={(e) => compare(+e.target.value)}
          />
        </div>
      </section>
      <section id="how" className="chapter night">
        <div className="eyebrow">02 &nbsp; / &nbsp; Clarification</div>
        <h2>
          Try <em>BriefReady.</em>
        </h2>
        <div className="row">
          {examples.map(([n, , msg]) => (
            <button
              key={n}
              onClick={() => {
                write(msg);
                analyse("");
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <textarea
          aria-label="Sample requirement"
          value={input}
          onChange={(e) => write(e.target.value)}
          maxLength={2000}
        />
        <Button disabled={!input.trim()} onClick={() => analyse(input)}>
          Analyse locally <ArrowUpRight />
        </Button>
        {sample && (
          <div className="stack" aria-live="polite">
            {extract(sample).map((r, i) => (
              <p key={i}>
                {r.status} · {r.title}
              </p>
            ))}
            <Link href="/demo">Review a full example ↗</Link>
          </div>
        )}
      </section>
      <section className="chapter" id="approval">
        <div className="eyebrow">03 &nbsp; / &nbsp; Approval</div>
        <h2>
          “Can we add <em>online ordering?</em>”
        </h2>
        <div className="duo">
          <label>
            Additional development hours · {hours}
            <input
              type="range"
              min="0"
              max="80"
              value={hours}
              onChange={(e) => adjust(+e.target.value)}
            />
            Includes 24 base hours, ₹1,000/h and 10% buffer
          </label>
          <div>
            <h3>
              {money(estimate(24 + hours, defaults).total)} ·{" "}
              {estimate(24 + hours, defaults).days} working days
            </h3>
            {hours
              ? "Plan for checkout and order management."
              : "Original website scope."}
          </div>
        </div>
        <h3 id="integrations">Your conversations, connected</h3>
        <div className="row">
          {["Gmail", "WhatsApp", "GitHub", "Calendar"].map((n, i) => (
            <div key={n}>
              {n}
              <small>{i < 2 ? "Demo · Live setup required" : "Planned"}</small>
            </div>
          ))}
        </div>
        <h2>
          Questions, <em>answered.</em>
        </h2>
        {[
          [
            "Who approves the scope?",
            "You review the evidence before sharing. Your client approves a specific version.",
          ],
          [
            "Is my inbox private?",
            "The demo uses samples. No mailbox access is needed. Use fictional data for testing.",
          ],
          [
            "Can I change an approved brief?",
            "New requests become revisions. Earlier approvals remain in project history.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            {a}
          </details>
        ))}
        <Button asChild>
          <Link href="/demo">
            Explore live demo <Check />
          </Link>
        </Button>
      </section>
      <footer className="row">
        <Brand />
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/login">Sign in</Link>
      </footer>
    </main>
  );
}
