import { z } from "zod";
const inline = z.object({
  type: z.literal("text"),
  text: z.string().min(1),
  marks: z
    .array(
      z.object({
        type: z.enum(["bold", "italic", "strike", "code", "underline"]),
      }),
    )
    .optional(),
});
export const richText = z.object({
  type: z.literal("doc"),
  content: z.array(
    z.object({
      type: z.literal("paragraph"),
      content: z.array(inline).optional(),
    }),
  ),
});
export type Content = z.infer<typeof richText>;
export function plainContent(s: string): Content {
  return {
    type: "doc",
    content: s.split("\n").map((t) => ({
      type: "paragraph",
      content: t ? [{ type: "text", text: t }] : [],
    })),
  };
}
export function canonicalJson(value: unknown): string {
  if (value === null || value === undefined || typeof value !== "object")
    return JSON.stringify(value) ?? "undefined";
  if (Array.isArray(value))
    return "[" + value.map((item) => canonicalJson(item)).join(",") + "]";
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  return (
    "{" +
    keys
      .map((k) => JSON.stringify(k) + ":" + canonicalJson(record[k]))
      .join(",") +
    "}"
  );
}
