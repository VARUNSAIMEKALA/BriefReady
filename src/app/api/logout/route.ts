import { ok } from "@/backend/http/response";

export function POST() {
  const res = ok(true);
  res.cookies.delete("br-demo");
  return res;
}
