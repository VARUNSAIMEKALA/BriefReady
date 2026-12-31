import { defaults, estimate, extract, money } from "@/lib/engine";

export const request =
  "I need a three-page website for my café with Home, Menu and Contact pages. I will provide the photos. No online ordering.";
export const followUp = "Can we add online ordering after all?";

export const requirements = extract(request);
const [change] = extract(followUp);
const launchHours = requirements.reduce(
  (sum, item) => sum + (item.status === "Confirmed" ? item.hours : 0),
  0,
);

export const options = [
  {
    label: "Keep ordering for later",
    scope: "Online ordering is outside the launch scope.",
    hours: launchHours,
  },
  {
    label: "Include ordering at launch",
    scope:
      "Add online ordering at launch. Confirm checkout and payment details before development.",
    hours: launchHours + change.hours,
  },
].map((option) => ({ ...option, estimate: estimate(option.hours, defaults) }));

export function briefFor(option: (typeof options)[number]) {
  const { hours, days, total } = option.estimate;
  return [
    "# Juniper Café Website",
    "Sample project brief · Draft for review",
    "## Launch scope",
    "Build a three-page café website with Home, Menu and Contact pages. " +
      option.scope,
    "## Client inputs",
    "Mira will supply the photos. Confirm menu copy, hosting and the launch date.",
    "## Estimate",
    hours + " hours · " + days + " working days · " + money(total),
    money(defaults.rate * 100) +
      " per hour plus a " +
      defaults.buffer +
      "% contingency.",
    "## Source messages",
    "“" + request + "”",
    "“" + followUp + "”",
  ].join("\n\n");
}
