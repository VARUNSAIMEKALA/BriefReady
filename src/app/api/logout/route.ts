import { NextRequest } from "next/server";
import { logout } from "@/services/account";
import { check, ok, fail } from "@/services/store";
export async function POST(req: NextRequest) {
  try {
    check(req);
    await logout();
    return ok(true);
  } catch (e) {
    return fail(e);
  }
}
