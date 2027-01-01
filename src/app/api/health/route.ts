import {
  aiLimits,
  demoEnabled,
  missingSupabaseVars,
  providerStatus,
  supabaseConfigured,
} from "@/backend/config/env";
import { ok } from "@/backend/http/response";

export function GET() {
  const supabase = supabaseConfigured();
  return ok({
    status: "ok",
    timestamp: new Date().toISOString(),
    runtime: "nodejs",
    mode: supabase ? "supabase" : demoEnabled() ? "demo" : "unconfigured",
    supabase,
    missingSupabase: missingSupabaseVars(),
    googleAuth: supabase
      ? "requires-dashboard-provider"
      : "requires-supabase",
    demo: demoEnabled(),
    providers: providerStatus(),
    aiLimits: aiLimits(),
  });
}
