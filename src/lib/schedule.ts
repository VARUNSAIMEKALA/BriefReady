import { current, Project } from "./engine";
import { z } from "zod";
const iso = z.iso.date();
export const schedule = z.object({
  budget: z.string().regex(/^(?:\d{1,12})?$/),
  target: z.union([z.literal(""), iso]),
  start: iso,
  weekdays: z.string().regex(/^[0-6]+$/),
  holidays: z
    .string()
    .refine(
      (s) => !s || s.split(",").every((t) => iso.safeParse(t.trim()).success),
    ),
});
export function finish(input: z.infer<typeof schedule>, days: number) {
  if (!schedule.safeParse(input).success || days > 3650) return "";
  const off = new Set(input.holidays.split(",").map((d) => d.trim()));
  const date = new Date(input.start + "T00:00:00Z");
  for (let n = 0; n < 30000; n++) {
    const key = date.toISOString().slice(0, 10);
    if (
      input.weekdays.includes(String(date.getUTCDay())) &&
      !off.has(key) &&
      --days <= 0
    )
      return key;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return "";
}
export function assumptions(p: Project, timeZone: string) {
  const fact = (key: string) => {
    const list = current(p).filter(
      (r) => r.key === key && r.status === "Confirmed",
    );
    return list.length === 1 ? list[0].title : "";
  };
  const amount = fact("budget");
  const currency = /₹|INR|rs\.?/i.test(amount)
    ? "INR"
    : /USD|\$/.test(amount)
      ? "USD"
      : /€|EUR/.test(amount)
        ? "EUR"
        : p.currency;
  const value = amount.replaceAll(",", "").match(/(\d+(?:\.\d+)?)(k)?/i);
  const deadline = fact("deadline").match(
    /\b(20\d\d-\d\d-\d\d|\d{1,2} [a-z]{3,9} 20\d\d)\b/i,
  )?.[0];
  const d = Date.parse(deadline + " 00:00 UTC");
  return {
    budget:
      currency === p.currency && value
        ? String(+value[1] * (value[2] ? 1000 : 1))
        : "",
    target:
      deadline && iso.safeParse(deadline).success
        ? deadline
        : Number.isFinite(d)
          ? new Date(d).toISOString().slice(0, 10)
          : "",
    start: new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date()),
    weekdays: "12345",
    holidays: "",
  };
}
