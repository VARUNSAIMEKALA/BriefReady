import type { Workspace } from "./engine";
// Null slots keep stable ordinals for existing rows. An absent collection stays untouched.
function sparse<T>(now: T[], before: T[]) {
  if (JSON.stringify(now) === JSON.stringify(before)) return undefined;
  return now.map((row, i) =>
    JSON.stringify(row) === JSON.stringify(before[i]) ? null : row,
  );
}
export function workspacePatch(now: Workspace, before?: Workspace) {
  if (!before) return now;
  const old = new Map(before.projects.map((p, index) => [p.id, { p, index }]));
  return {
    ...now,
    clients: sparse(now.clients, before.clients),
    events: sparse(
      now.events.slice().reverse(),
      before.events.slice().reverse(),
    )?.reverse(),
    projects: now.projects.map((project, index) => {
      const prior = old.get(project.id);
      if (!prior) return project;
      if (
        index === prior.index &&
        JSON.stringify(project) === JSON.stringify(prior.p)
      )
        return null;
      const p = prior.p;
      return {
        ...project,
        messages: sparse(project.messages, p.messages),
        req: sparse(project.req, p.req),
        history: sparse(project.history, p.history),
        tasks: sparse(project.tasks, p.tasks),
        links: sparse(project.links, p.links),
        scenarios: sparse(project.scenarios, p.scenarios),
        documents: sparse(project.documents, p.documents),
        asked: sparse(project.asked, p.asked),
      };
    }),
  };
}
