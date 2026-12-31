# BriefReady backend QA

**Release decision — hold hosted release.** The local workflow passes. Real Supabase, AI, mailbox, messaging and speech recognition acceptance is outstanding. No live messages were sent, paid services enabled, hosted migrations applied, GitHub changes pushed or public deployments made.

## Issue reconciliation

The [master register](MASTER_BUG_TRACKER.md) records reproduction, cause, files, change, tests, evidence and remaining checks for every issue. A verified regression can use a local provider fixture. Its result is limited to the boundary stated in that row. A service requiring live credentials keeps a separate outstanding acceptance item.

| Reports | VERIFIED | FIXED BUT TESTING PENDING | BLOCKED BY EXTERNAL CONFIGURATION | OPEN |
|---|---:|---:|---:|---:|
| BR-01–93 | 63 | 4 | 26 | 0 |
| BR-94–111 | 13 | 5 | 0 | 0 |
| BR-112–127 | 16 | 0 | 0 | 0 |
| Total | 92 | 9 | 26 | 0 |

The starting revision was 45c1053. All 121 baseline unit tests passed. The first 15 privacy tests failed against it. Five more negative cases reproduced routing, timestamp and file defects. Later tests caught inaccurate AI claims, mixed-language questions and a separate path that reused raw mail in a meeting summary. BR-55 now has a tested database notification. Live integration checks remain mandatory even where individual defects have locally verified fixes.

## Commands and environment

Linux, Node 24.22.3, npm 11.19.1, Next 16.5.3, system Chromium and a dedicated SQLite directory. The previous revision recorded Windows results with Node 22.19.0 and Chrome. Windows was unavailable for this pass. Browser selection supports CHROMIUM_PATH, installed Chrome or Edge and Playwright Chromium. PDF and Word assertions execute in Node without optional OS utilities.

| Command | Result |
|---|---|
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm run test | 164 passed across 14 files, no skipped tests |
| npm run build | Passed, production webpack build |
| npm run test:e2e | 13 passed in 36.9 s, including two signed-out demo checks, no skips |
| npm run benchmark | Passed, measurements below |
| npm audit --json | 0 known npm advisories reported |
| python -m unittest worker.test_transcribe | 3 passed with PyAV decoding and mocked inference |
| git diff --check | Passed |

The initial test server was started before the build finished. A later browser run exposed NextURL loopback normalization during origin checks. The corrected server compares the configured origin or the original HTTP authority. The scope reversal test now also rejects premature acceptance of a question, then records the decision. The consent test waits for the saved checkbox state and verifies it after reload. Final browser results came from a fresh production build. No assertions were skipped.

## Performance

An isolated SQLite benchmark seeded 25 synthetic projects, 4,026 messages and 253 requirements only in its disposable test database. One unchanged read used 93 bytes and took 24 ms. Twenty full reads took 151–215 ms, median 174 ms and p95 212 ms. Six simultaneous updates to one revision returned one 200 and five 409 responses. The dashboard took 579 ms with first contentful paint at 220 ms. Inbox navigation took 253 ms. Hosted database and sustained worker performance remain unmeasured.

## Security and service checks

- Two authenticated local test users and two emulated PostgreSQL identities verified separate data. The embedded database loads all four migrations. Owner-only message reads and search, forbidden direct RPC calls, sparse writes, revision conflicts, reminder idempotency and manual takeover passed. Hosted Supabase Auth, real JWT renewal, private bucket policies and cross-device logout need an isolated project.
- Gmail fixtures check ownership, project exclusivity, active client, connection rotation, explicit selection, revocation, duplicate detection, sender and subject controls, sensitive mail, quoted history, instructions and meeting-summary isolation. A rejected metadata selection produced no body or AI call. An approved selection requested only messages/{id} in full. Google still grants mailbox-wide read permission. Subject and content filters are heuristics. Only deliberately authorised conversations should be linked.
- AI tests use controlled Gemini and Ollama responses. Quota errors, malformed responses, unsupported quotations, foreign citations, invented values and disabled consent were exercised. AI text requires human judgment. Semantic accuracy and hallucination rates are unmeasured. Application usage counts and process-local request throttles cannot enforce a distributed billing cap.
- Signed Meta fixtures verify rejection before routing, phone association, minimal queued fields, revocation, delivery ordering and bounded attempts. Mocked sends verify explicit recipients and reservation before submission. No live provider delivery occurred. Hosted concurrent worker claims, message windows and retry administration need staging.
- The speech worker dependencies installed in a temporary Python environment. The model download returned HTTP 403, including on retry. A generated WAV was decoded, resampled and passed to a stand-in model. This establishes no recognition quality. Local OCR read English image text and a scan using bilingual data. Native Telugu and Hindi recognition and typography need fluent review.
- File and document checks cover UTF-8, signature mismatches, multilingual Word round trips, PDF text, local OCR, deadlines, frozen approval names, malformed image rejection and attempted upload cleanup after failed persistence. Limits reduce resource exposure. No untrusted parser can be certified safe from these tests alone.
- Chromium exercises accessibility scans and responsive widths. Firefox, WebKit, physical devices, screen readers, public HTTPS links and native Windows reruns remain outstanding.

See [configuration and verification](CONFIGURATION_CHECKLIST.md), [integration controls](INTEGRATIONS.md) and [test procedures](TESTING.md). The issue register is the single detailed status table.

## Regression evidence

| Key | Passing exercise in tests/e2e/product.spec.ts |
|---|---|
| E1 | Register, onboard, create, review exact evidence, draft questions, import real text, simulate, export three named files, approve, generate and move tasks, reload history, cross-tab logout and sign in. |
| E2 | Unauthenticated and cross-account requests, forged export labels, incomplete approval, feedback-only link, stale writer and obsolete review rejection. |
| E3 | Public responsive widths and Axe. |
| E4 | Approved exclusions, proposed reversal, frozen baseline and approved-only tasks. |
| E5 | Bold preview, autosave, clear and reload, restore an older version and generate a second independent document. |
| E6 | Client updates, linking, archiving, currency isolation, scheduling, human takeover, draft feedback ingestion, link revocation and forbidden workspace. |
| E7 | Local organiser, authenticated route sweep, overflow checks, page errors and unknown subroute. |
| E8 | Append TXT and multilingual DOCX, OCR a PNG screenshot, reject a 51-page file and OCR an image-only PDF using Telugu plus English data. The sample scan contained English text. |
| E9 | Interrupted and delayed workspace reads, retry, keyboard dialog, invalid rate, worker protection, missing speech service and dashboard Axe. |
| E10 | Dependency confirmation, a secondary message channel, mixed-currency subtotals, project deep links and archive exclusion. |
| E11 | AI consent persistence, distinct `/settings/*` sub-routes, separate Gmail/WhatsApp cards, dark-theme Axe WCAG check, analytics counts & period selector, all 10 requirements filter buttons, full named scenario save/reload/load/delete round-trip, extended TipTap formatting toolbar and concurrent editor conflict recovery. |

Unit keys match filenames in tests/unit. The repair suite covers both negation examples, incremental login and two-factor authentication, ambiguous Friday, relative iOS timing, custom facial-emotion detection with confidence scores and exact project-brief provenance. Additional tests cover optional and conditional work, double negation, duplicates, budget and deadline revisions, missing decisions, mixed-language input, malicious client instructions, provider errors, unsupported citations and 1,100 prior messages.

The db suite applies all four SQL migrations to PGlite using local substitutes for Supabase schemas. Tests compare pre- and post-migration records, sparse message writes, header-only updates, optimistic conflicts and denied access. The worker suite uses a controlled queue adapter to exercise denial, lease recovery requests, retry limits and message idempotence. The render suite checks font names, extractable PDF text and Word XML. The forms and button suites cover registration, validation, empty states, provider availability and busy controls.
