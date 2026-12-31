import { Brand } from "@/frontend/components/Brand";
export default function Loading() {
  return (
    <main className="center paper stack">
      <Brand />
      <p role="status">Opening workspace…</p>
    </main>
  );
}
