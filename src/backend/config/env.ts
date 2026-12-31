export const env = process.env;

export function providerStatus() {
  return {
    Gemini: Boolean(env.GEMINI_API_KEY),
    Gmail: Boolean(
      env.GOOGLE_CLIENT_ID &&
        env.GOOGLE_CLIENT_SECRET &&
        env.GOOGLE_REDIRECT_URI &&
        env.INTEGRATION_ENCRYPTION_KEY,
    ),
    WhatsApp: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.META_APP_SECRET),
    Ollama: Boolean(env.LOCAL_AI_URL),
    Transcription: Boolean(env.LOCAL_TRANSCRIPTION_URL),
  };
}

export function supabaseConfigured() {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function demoEnabled() {
  return env.DEMO_MODE_ENABLED !== "false";
}

export function encryptionKeyBytes() {
  const bytes = Buffer.from(env.INTEGRATION_ENCRYPTION_KEY || "", "base64");
  return bytes.length === 32 ? bytes : null;
}

export function aiLimits() {
  return {
    requests: Math.max(1, Number(env.AI_DAILY_REQUEST_LIMIT) || 30),
    tokens: Math.max(1000, Number(env.AI_DAILY_TOKEN_LIMIT) || 100000),
  };
}
