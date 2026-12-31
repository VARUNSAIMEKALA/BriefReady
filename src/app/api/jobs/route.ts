import { jsonBody } from "@/services/store";
import { NextRequest } from "next/server";
import { z } from "zod";
import { identity, admin, check, fail, Failure, ok } from "@/services/store";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { id, role } = await identity(req);
    if (role !== "owner" || id.length !== 36)
      throw new Failure("Requires a Supabase workspace owner", 403);
    const { retry } = z
      .object({ retry: z.uuid().optional() })
      .parse(await jsonBody(req));
    const table = () => admin().from("processing_jobs");
    if (retry) {
      const { error, data: retried } = await table()
        .update({
          attempts: 0,
          status: "queued",
          last_error: null,
          available_at: new Date().toISOString(),
        })
        .eq("id", retry)
        .eq("workspace_id", id)
        .eq("status", "failed")
        .select("id");
      if (error) throw error;
      if (!retried?.length)
        throw new Failure("Job is no longer available for retry", 409);
    }
    const { data, error } = await table()
      .select("id,status,last_error,attempts,provider,created_at")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) throw error;
    return ok(data);
  } catch (e) {
    return fail(e);
  }
}
