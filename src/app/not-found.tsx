import Link from "next/link";
export default function Missing() {
  return (
    <main className="center paper stack">
      <h1>Page not found</h1>
      <Link href="/">Return to BriefReady</Link>
    </main>
  );
}
