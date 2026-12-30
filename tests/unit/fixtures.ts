import { init, create, review } from "../../src/lib/engine";
export const examples = [
  [
    "Juniper Café Website",
    "Mira",
    "I need a modern three-page website for my café with Home, Menu and Contact pages by Friday. I will provide the photos. No online ordering.",
  ],
  [
    "Thread · Clothing store",
    "Riya",
    "Build a clothing e-commerce app with product catalog, cart and online payments. Budget ₹80,000.",
  ],
  [
    "Placement portal",
    "Dev",
    "Our college needs a placement portal with student profiles and job applications.",
  ],
  [
    "Hospital appointments",
    "Arjun",
    "We need a hospital appointment platform with doctor search and booking. No payments.",
  ],
  [
    "Studio Interior",
    "Sara",
    "Create an interior design portfolio with gallery and enquiry form.",
  ],
  [
    "Olive · Restaurant bookings",
    "Ali",
    "We need restaurant table booking with email confirmation. Budget ₹32,000.",
  ],
];
export const reply =
  "Launch on 18 June 2027. Contact details only, no form. I will send the menu and prices. Can we add online ordering after all?";
export function seeded() {
  const w = init();
  const [name, client, text] = examples[0];
  const p = create(w, name, client, text);
  for (const r of p.req) if (r.status !== "Ambiguous") review(p, r, "Accepted");
  return w;
}
