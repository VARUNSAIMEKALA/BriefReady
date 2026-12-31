"use client";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Download,
  RotateCcw,
  MessageSquareText,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/client";
import { defaults, money } from "@/lib/engine";
import { request, followUp, requirements, options, briefFor } from "./sample";
import "./demo.css";

const stages = ["Review requirements", "Resolve the change", "Project brief"];

export default function Demo() {
  const [step, setStep] = useState(0);
  const [selected, select] = useState(0);
  const [choice, choose] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const quote = requirements[selected].quote;
  const [before, after] = request.split(quote);
  const option = options[choice ?? 0];
  const { total, days, hours } = option.estimate;

  function go(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  function reset() {
    select(0);
    choose(null);
    go(0);
  }
  return (
    <main className="public trial">
      <header>
        <Brand />
        <button className="row" onClick={reset}>
          <RotateCcw size={16} />
          Reset Demo
        </button>
      </header>
      <div className="trialBody">
        <div className="eyebrow">
          <b />
          Demo · Sample project
        </div>
        <h1>
          Juniper Café <em>Website</em>
        </h1>
        <ol className="progressList" aria-label="Demo progress">
          {stages.map((label, i) => (
            <li
              key={label}
              aria-current={step === i ? "step" : undefined}
              className={step > i ? "done" : ""}
            >
              <span>{step > i ? <Check size={15} /> : i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <div className="trialGrid">
          <aside className="stack">
            <div className="incoming stack">
              <div className="row">
                <MessageSquareText size={17} /> Mira · Juniper Café
              </div>
              <p>
                “
                {step === 0 ? (
                  <>
                    {before}
                    <mark>{quote}</mark>
                    {after}
                  </>
                ) : (
                  request
                )}
                ”
              </p>
              {step > 0 && (
                <>
                  <small>Follow-up from Mira</small>
                  <p>
                    “<mark>{followUp}</mark>”
                  </p>
                </>
              )}
            </div>
            <small>
              Sample messages analysed with local rules. Your choices stay in
              this tab.
            </small>
          </aside>
          <section className="paper trialPanel stack">
            <h2 ref={heading} tabIndex={-1}>
              {stages[step]}
            </h2>
            {step === 0 && (
              <>
                <p>Select a requirement to check Mira’s exact words.</p>
                <div>
                  {requirements.map((item, i) => (
                    <button
                      key={item.key}
                      className="factLine"
                      aria-pressed={i === selected}
                      onClick={() => select(i)}
                    >
                      <span>
                        {item.key === "pages"
                          ? "Three-page website"
                          : item.key === "photos"
                            ? "Client supplies photos"
                            : item.title}
                      </span>
                      <small>{item.status}</small>
                      {i === selected && <q>{item.quote}</q>}
                    </button>
                  ))}
                </div>
                <Button onClick={() => go(1)}>
                  Review follow-up <ArrowRight size={17} />
                </Button>
              </>
            )}
            {step === 1 && (
              <>
                <p className="row">
                  <CircleHelp size={18} />
                  Should online ordering be part of launch?
                </p>
                <p>
                  Mira originally excluded ordering. Compare both estimates and
                  choose a proposal for her review.
                </p>
                <div className="stack">
                  {options.map((item, i) => (
                    <button
                      className="scopeChoice"
                      key={item.label}
                      aria-pressed={choice === i}
                      onClick={() => choose(i)}
                    >
                      <strong>{item.label}</strong>
                      <span>{money(item.estimate.total)}</span>
                      <small>
                        {item.hours} hours · {item.estimate.days} working days
                      </small>
                    </button>
                  ))}
                </div>
                <small>
                  Sample rate of {money(defaults.rate * 100)}/hour plus{" "}
                  {defaults.buffer}% contingency. One person works{" "}
                  {defaults.day} hours per day.
                </small>
                <div className="row spread">
                  <button className="row" onClick={() => go(0)}>
                    <ArrowLeft size={16} />
                    Back
                  </button>
                  <Button disabled={choice === null} onClick={() => go(2)}>
                    View project brief <ArrowRight size={17} />
                  </Button>
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <div className="trialTotal">
                  <small>Estimated cost</small>
                  <strong>{money(total)}</strong>
                  <span>
                    {hours} hours · {days} working days
                  </span>
                </div>
                <div>
                  <h3>Launch scope</h3>
                  <p>
                    Build a three-page café website with Home, Menu and Contact
                    pages. {option.scope}
                  </p>
                </div>
                <div>
                  <h3>Client inputs</h3>
                  <p>
                    Mira will supply the photos. Confirm menu copy, hosting and
                    the launch date.
                  </p>
                </div>
                <small>
                  Draft for review · {money(defaults.rate * 100)}/hour plus{" "}
                  {defaults.buffer}% contingency
                </small>
                <div className="row spread">
                  <button className="row" onClick={() => go(1)}>
                    <ArrowLeft size={16} />
                    Change scope
                  </button>
                  <Button
                    onClick={() =>
                      download(
                        new Blob([briefFor(option)], {
                          type: "text/markdown;charset=utf-8",
                        }),
                        "Juniper-Cafe-Brief.md",
                      )
                    }
                  >
                    <Download size={16} />
                    Download brief
                  </Button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
