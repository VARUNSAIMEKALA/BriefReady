import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/frontend/components/Brand";
import { Button } from "@/frontend/components/ui/button";

export const metadata = {
  title: "Page not found — BriefReady",
};

export default function NotFound() {
  return (
    <main className="center paper stack" style={{ textAlign: "center", justifyItems: "center" }}>
      <Brand />
      <small style={{ letterSpacing: "0.14em", textTransform: "uppercase" }}>
        Error 404
      </small>
      <h1>Page not found</h1>
      <p style={{ color: "var(--sub)" }}>
        The page you requested does not exist or may have moved.
      </p>
      <div className="row" style={{ justifyContent: "center" }}>
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild secondary>
          <Link href="/demo">
            Explore live demo <ArrowUpRight size={16} />
          </Link>
        </Button>
      </div>
    </main>
  );
}
