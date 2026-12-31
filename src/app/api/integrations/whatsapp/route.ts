import { NextRequest } from "next/server";
import { z } from "zod";
import {
  admin,
  check,
  jsonBody,
  identity,
  ok,
  fail,
  Failure,
  env,
} from "@/services/store";
import { whatsappStatus } from "@/services/connectors";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const { id, role, actor } = await identity(req);
    if (actor !== id || role !== "owner" || id.length !== 36)
      throw new Failure("Supabase owner required", 403);
    const { disconnect } = z
      .strictObject({
        disconnect: z
          .string()
          .regex(/^\d{7,15}$/)
          .optional(),
      })
      .parse(await jsonBody(req));
    const routes = () => admin().from("whatsapp_routes");
    if (disconnect) {
      const { error } = await routes()
        .delete()
        .eq("workspace_id", id)
        .eq("phone_id", env.WHATSAPP_PHONE_NUMBER_ID)
        .eq("sender", disconnect);
      if (error) throw error;
    } else if ((await whatsappStatus()).id !== env.WHATSAPP_PHONE_NUMBER_ID)
      throw new Failure("Verify the configured phone ID");
    const { data, error } = await routes()
      .select("project_id,sender")
      .eq("phone_id", env.WHATSAPP_PHONE_NUMBER_ID)
      .eq("workspace_id", id);
    if (error) throw error;
    return ok(data);
  } catch (e) {
    return fail(e);
  }
}
