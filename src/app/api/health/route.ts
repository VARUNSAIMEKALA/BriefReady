import {
  aiLimits,
  demoEnabled,
  providerStatus,
  supabaseConfigured,
} from "@/backend/config/env";
import { ok } from "@/backend/http/response";

export function GET() {
  return ok({
    status: "ok",
    timestamp: new Date().toISOString(),
    runtime: "nodejs",
    mode: supabaseConfigured()
      ? "supabase"
      : demoEnabled()
        ? "demo"
        : "unconfigured",
    supabase: supabaseConfigured(),
    demo: demoEnabled(),
    providers: providerStatus(),
    aiLimits: aiLimits(),
  });
}
