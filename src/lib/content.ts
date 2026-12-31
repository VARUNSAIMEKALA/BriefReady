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
