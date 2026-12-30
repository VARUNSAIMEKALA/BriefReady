import { richText } from "./content";
import { z } from "zod";
import { defaults, stages } from "./engine";
const num = z.int().min(0).max(100000);
export const pricing = z.object({
  serial: num.max(100).default(35),
  availability: num.min(1).max(100).default(100),
  rate: num.min(1),
  day: num.min(1).max(24),
  team: num.min(1).max(100),
  buffer: num.max(100),
  external: num.max(10000000),
  testing: num,
});
export const command = z.object({
  op: z.string(),
  selected: z.array(z.uuid()).optional(),
  rich: richText.optional(),
  pid: z.string().default(""),
  rev: num.optional(),
  id: z.string().default(""),
  text: z.string().trim().max(150000).default(""),
  name: z.string().trim().max(120).default(""),
  client: z.string().trim().max(120).default(""),
  channel: z
    .enum(["Gmail", "WhatsApp", "Manual", "Transcript", "Document"])
    .default("Manual"),
  hours: num.default(0),
  pricing: pricing.default(defaults),
  fields: z
    .record(z.string().regex(/^[a-zA-Z]+$/), z.string().max(500))
    .default({}),
  stage: z.enum(stages).default("Backlog"),
});
export type Input = z.input<typeof command>;
