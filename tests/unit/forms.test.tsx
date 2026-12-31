// @vitest-environment jsdom
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { it, expect, vi, afterEach } from "vitest";
import { Auth } from "../../src/features/Public";
import { NewProject, Overview, Operations } from "../../src/features/Overview";
import { Context } from "../../src/lib/client";
import { init } from "../../src/lib/engine";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}));
afterEach(cleanup);
it.each(["login", "signup"])(
  "shows Google and validates password · %s",
  (route) => {
    render(<Auth route={route} mode="supabase" />);
    expect(screen.getByText("Continue with Google")).toBeTruthy();
    const password = screen.getByLabelText("Password") as HTMLInputElement;
    expect(password.required).toBe(true);
    expect(password.minLength).toBe(8);
    fireEvent.click(screen.getByText("Show password"));
    expect(password.type).toBe("text");
  },
);
function wrap(node: React.ReactNode) {
  const w = { ...init(), local: true, providers: { Gmail: false } };
  return render(
    <Context.Provider
      value={{ w, p: w.projects[0], act: vi.fn(), busy: false }}
    >
      <QueryClientProvider client={new QueryClient()}>
        {node}
      </QueryClientProvider>
    </Context.Provider>,
  );
}
it("keeps analysis input mandatory only for request analysis", () => {
  wrap(<NewProject />);
  const input = screen.getByLabelText("Client message") as HTMLTextAreaElement;
  expect(input.required).toBe(true);
  fireEvent.click(screen.getByLabelText("Analyse a client request now"));
  expect(input.disabled).toBe(true);
  expect(screen.getByText("Create empty project")).toBeTruthy();
});
it("offers creation on a clean dashboard", () => {
  wrap(<Overview analytics={false} />);
  expect(screen.getByText("Create your first project ↗")).toBeTruthy();
  expect(screen.getAllByText("0")).toHaveLength(6);
});
it("separates unconfigured Gmail from connected accounts", () => {
  wrap(<Operations route="integrations" />);
  expect(screen.getByText("Configuration required")).toBeTruthy();
  expect((screen.getByText("connect") as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(screen.getByText("WhatsApp Business")).toBeTruthy();
});
it("names missing Supabase environment keys when partially configured", () => {
  render(
    <Auth
      route="login"
      mode="missing"
      missing={["SUPABASE_SERVICE_ROLE_KEY"]}
    />,
  );
  expect(screen.getByText(/SUPABASE_SERVICE_ROLE_KEY/)).toBeTruthy();
});
it("counts recent activity even when the last scope revision is old", async () => {
  const { create } = await import("../../src/lib/engine");
  const w = { ...init(), providers: {} },
    p = create(w, "Web", "Client");
  p.history[0].at = 1;
  w.events = [
    { at: Date.now(), label: "Task completed", pid: p.id, read: true },
  ];
  render(
    <Context.Provider value={{ w, p, act: vi.fn(), busy: false }}>
      <Overview analytics={true} />
    </Context.Provider>,
  );
  fireEvent.change(screen.getByLabelText("Activity period"), {
    target: { value: "7" },
  });
  expect(screen.getByText(/Approved projects · 0 \/ 1/)).toBeTruthy();
});
