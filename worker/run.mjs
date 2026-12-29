import { setTimeout as sleep } from "node:timers/promises";
const { CRON_SECRET, NEXT_PUBLIC_APP_URL } = process.env;
if (!CRON_SECRET || !NEXT_PUBLIC_APP_URL)
  throw Error("Configure CRON_SECRET and NEXT_PUBLIC_APP_URL");
while (true) {
  try {
    const result = await fetch(new URL("/api/worker", NEXT_PUBLIC_APP_URL), {
      method: "POST",
      headers: { Authorization: "Bearer " + CRON_SECRET },
      signal: AbortSignal.timeout(55000),
    });
    if (!result.ok) console.error("Worker request failed", result.status);
  } catch {
    console.error("Worker unreachable");
  }
  await sleep(60000);
}
