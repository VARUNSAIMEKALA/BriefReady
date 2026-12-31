import { NextResponse } from "next/server";
export function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete("br-demo");
  return res;
}
