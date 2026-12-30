"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="center paper stack">
      <h1>We couldn’t load this page.</h1>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
