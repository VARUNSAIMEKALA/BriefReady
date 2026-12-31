# Testing

From the project root with Node.js 24:

```powershell
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e
```

Stop dev while building. Playwright starts the built app on port 3100, using /usr/bin/chromium on this Linux machine and Playwright-managed Chromium elsewhere. Keep the demo enabled, avoid real data, and make sure port 3100 is free. Use BASE_URL to target another local instance. Never run the reset scenario against a real user workspace.

## Coverage

- Engine tests cover evidence rejection, duplicate messages, ambiguity, exclusions, scope changes, readiness, takeover, arithmetic and dependencies. The parameterized dataset combines ten feature phrases with five intent forms. 50/50 expected classifications passed on that synthetic set. This is not an estimate of real-world accuracy.
- Provider tests stub network calls and check fallback for a wrong message ID, unsupported quote and negation reversal, project cache isolation and demo offline behavior. React Testing Library checks the disabled submission control.
- Playwright exercises the landing page, project creation, evidence, replies, scope rejection, review, costing, simulation, document generation, three downloads, client decision, task stage, replay, reload and reset. HTTP integration tests check isolation, optimistic writes, stale approvals and preservation of the Juniper baseline when ordering is proposed again.
- The landing page test checks mobile navigation, sample selection, source quotes and synchronised pricing in the simulator and brief. The public page is checked for horizontal overflow at all nine requested viewport dimensions. Axe runs WCAG 2.0 A/AA and 2.1 AA tags at 360 × 800. Additional Chromium inspection covered desktop and phone landing, dashboard and inbox, plus a desktop montage and 360-pixel width checks for twelve workspace views.

## Boundaries

Download tests check successful completion, not print fidelity. No full keyboard, assistive technology, performance, iOS or cross-browser certification. No reference images were available for pixel comparisons. No live provider calls, production deployment, Supabase SQL execution or Whisper model run. Next priorities include provider sandboxes, webhook fixtures, job interruption and retries, invite security, multilingual files and manually inspected paginated exports.

## Recorded local run

Node 24.22.3 and npm 11.19.1 on Linux. npm install, lint, strict type checking and production build succeeded. Vitest passed 62 cases in three files. Playwright passed five tests against the production server in 9.6 seconds. A separate Chromium smoke test confirmed the revised graph showed menu prerequisites and a bold paragraph survived autosave and reload. The optional provider calls in the unit suite were mocked.
