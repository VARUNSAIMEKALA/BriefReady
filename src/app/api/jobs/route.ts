import { NextRequest } from "next/server";
import { z } from "zod";
import {
  admin,
  identity,
  check,
  fail,
  Failure,
  ok,
  jsonBody,
} from "@/backend/services/store";

export async function POST(req: NextRequest) {
  try {
    check(req);
    const { id } = await identity(req);
    if (id.length !== 36)
      throw new Failure("Requires a signed-in Supabase workspace", 403);
    const { retry } = z
      .object({ retry: z.uuid().optional() })
      .parse(await jsonBody(req));
    const table = () => admin().from("processing_jobs");
    if (retry) {
      const { error } = await table()
        .update({
          attempts: 0,
          status: "queued",
          last_error: null,
          available_at: new Date().toISOString(),
        })
        .eq("id", retry)
        .eq("workspace_id", id)
        .eq("status", "failed");
      if (error) throw error;
    }
    const { data, error } = await table()
      .select("id,status,last_error,attempts,provider,created_at")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) throw error;
    return ok(data || []);
  } catch (e) {
    return fail(e);
  }
}
