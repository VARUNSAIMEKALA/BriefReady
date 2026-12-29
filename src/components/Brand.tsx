import Link from "next/link";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="BriefReady home">
      <span aria-hidden>
        B<i>R</i>
      </span>
      BriefReady
    </Link>
  );
}
