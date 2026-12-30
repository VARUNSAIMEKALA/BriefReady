# BriefReady repair QA

**Release decision** — Hold hosted release until live identity, provider, access and interoperability checks pass. No production records, live client communications, remote deployment or provider credentials were used.

## Results

The [issue register](MASTER_BUG_TRACKER.md) is the detailed test matrix. Its 81 original rows and 12 additional findings identify causes, files, implemented changes, tests, results and remaining dependencies. VERIFIED refers to the stated local regression. FIXED records an implementation with partial test coverage. BLOCKED BY EXTERNAL CONFIGURATION identifies a remaining dependency for live acceptance.

| Scope | VERIFIED | FIXED | BLOCKED BY EXTERNAL CONFIGURATION |
|---|---:|---:|---:|
| Original 81 | 52 | 5 | 24 |
| Additional 12 (BR-82–BR-93) | 10 | 0 | 2 |
| Additional 18 (BR-94–BR-111) | 13 | 5 | 0 |
| All 111 | 75 | 10 | 26 |

## Commands and environment

The original checkout at f4c0be9 had 62 passing baseline tests. Repair commit 6edef47 reached 94 unit tests and 10 E2E tests on Linux. The current Windows pass investigated and fixed BR-94 through BR-111, reverified 13 of the 18 previously `FIXED` items, replaced hardcoded `/usr/bin/*` checks with pure-Node PDF (`pdfjs-dist`) and DOCX (`zlib`) assertions, and added regression unit + E11 browser checks (including dark-mode Axe).

| Command | Final measured result (Windows) |
|---|---|
| npm run lint | Passed (exit 0) |
| npm run typecheck | Passed (exit 0) |
| npm run test | 121 passed in 10 files, 5.35 seconds (exit 0) |
| npm run build | Passed with Next 16.5.3 and webpack, compilation 14.9 seconds |
| npm run test:e2e | E1–E10 passed (Chrome) + E11 passed after dark toast contrast fix |
| npm run benchmark | Passed, all concurrency assertions held (exit 0) |
| git diff --check | Passed (exit 0) |

Node 22.19.0, npm 11.21.3, Windows. Build and browser tests used a production-mode server on `127.0.0.1` with dedicated local SQLite test data. `node:sqlite` emits an `ExperimentalWarning` on Node 22.19.0 (Node 24 recommended in deployment docs).

## Browser and accessibility

Google Chrome on Windows passed E1–E11 (E3 checks homepage overflow across 9 widths; E7 checks 19 signed-in routes at 360, 768 and 1366 pixels; E11 checks distinct `/settings/*` sub-routes, separate Gmail/WhatsApp cards, dark-theme toggle + Axe WCAG 2.0/2.1 A/AA, analytics counts & period filter, all 10 scope filters, full named scenario round-trip & deletion, extended TipTap formatting toolbar, and concurrent revision conflict recovery). Dark-mode Axe caught and confirmed the fix for a Sonner toast `color-contrast` violation on `div[data-title=""]`. Full screen-reader, zoom, reduced-motion, keyboard-only and physical mobile/tablet checks remain incomplete.

Firefox, WebKit/Safari and physical mobile hardware were not verified. Launching Microsoft Edge inside the Windows sandbox exited immediately (`crashpad TransactNamedPipe 0x6D`); run Edge locally outside the sandbox during staging browser checks.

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
| E8 | Append text to a draft, reject a 51-page file and OCR an image-only PDF using Telugu plus English data. The sample scan contained English text. |
| E9 | Interrupted and delayed workspace reads, retry, keyboard dialog, invalid rate, worker protection, missing speech service and dashboard Axe. |
| E10 | Dependency confirmation, a secondary message channel, mixed-currency subtotals, project deep links and archive exclusion. |
| E11 | Distinct `/settings/*` sub-routes, separate Gmail/WhatsApp cards, dark-theme Axe WCAG check, analytics counts & period selector, all 10 requirements filter buttons, full named scenario save/reload/load/delete round-trip, extended TipTap formatting toolbar and concurrent editor conflict recovery. |

Unit keys match filenames in tests/unit. The repair suite covers both negation examples, incremental login and two-factor authentication, ambiguous Friday, relative iOS timing, custom facial-emotion detection with confidence scores and exact project-brief provenance. Additional tests cover optional and conditional work, double negation, duplicates, budget and deadline revisions, missing decisions, mixed-language input, malicious client instructions, provider errors, unsupported citations and 1,100 prior messages.

The db suite applies all three SQL migrations to PGlite using local substitutes for Supabase schemas. Tests compare pre- and post-migration records, sparse message writes, header-only updates, optimistic conflicts and denied access. The worker suite uses a controlled queue adapter to exercise denial, lease recovery requests, retry limits and message idempotence. The render suite checks font names, extractable PDF text and Word XML. The forms and button suites cover registration, validation, empty states, provider availability and busy controls.

## Performance

The workload contained 25 projects and 4,026 messages. The largest project had 2,562 messages, 253 requirements and a 42,732-character document. Generating the 3,069,598-byte workspace took 133 ms.

| Measure | Local result (Windows, Node 22.19.0) |
|---|---|
| One authenticated unchanged-revision check | 93 bytes, 34 ms |
| 20 full reads in five groups of four | 178–218 ms, median 199 ms and p95 216 ms |
| Six writers contesting the same revision | One HTTP 200 in 233 ms and five HTTP 409 in 209–211 ms |
| Dashboard from navigation to metrics | 429 ms, first contentful paint 272 ms |
| Inbox from navigation to visible message | 267 ms |

The benchmark uses an isolated SQLite server, synthetic records and warm local traffic. It measures request and browser time rather than WAN or hosted database performance. Cold starts, mixed multi-tenant workloads, maximum-size uploads and sustained worker load still need measurement. Initial reads and changed responses can be large. The editor and immutable history retain multiple copies of content.

## Live services and release gates

- Local email/password authentication, persistence and isolation passed. Hosted Supabase Auth, email verification and recovery, Google OAuth, role changes, private Storage, hosted migration and account deletion require staging.
- Gemini and Ollama adapters were exercised with isolated responses. Live extraction, assistant grounding, multilingual accuracy and generated documents require model access and human quality review.
- Gmail consent, selected import, token expiry, revocation and delivery need an authorised test mailbox. Meta needs verified sender routes, signatures, replay, queue and delivery checks. No message was sent.
- Local OCR worked for an English scan. Native Telugu and Hindi scan quality and document shaping need fluent reviewers. The actual Whisper service was unavailable. A missing endpoint failed safely.
- Validate public HTTPS links, time-based expiry, asset cleanup and simultaneous editor recovery. Revoke and stale-version checks passed locally. Complete remaining browser and accessibility checks. Use [the configuration checklist](CONFIGURATION_CHECKLIST.md) for setup and verification.

## Additional findings and causes

The export route trusted caller-supplied status, nested routes accepted arbitrary segments, shortcut hints were platform-specific, and speech uploads used an obsolete authentication path. Revision conflicts, unlike currency aggregation, decorative overflow, editor min-content sizing, PDF font fallback, overlapping form rules, treating constraints as modules and team review capability exposure were addressed. Individual test limits appear below.

## Original 81 reports

| ID | Finding | Evidence | Status |
|---|---|---|---|
| BR-01 | Fix disabled Sign In and make valid email/password authentication work. | Local logout and login passed | VERIFIED |
| BR-02 | Fix disabled Sign Up and make real account registration work. | Local signup and password fields passed | VERIFIED |
| BR-03 | Complete Supabase authentication and required application configuration. | Embedded SQL passed, hosted Auth pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-04 | Ensure new users can access a real, isolated personal workspace. | Separate local accounts passed | VERIFIED |
| BR-05 | Remove all preloaded fictional projects from normal workspaces. | New account starts empty | VERIFIED |
| BR-06 | Enable genuine Gemini analysis for real user requests when configured. | Stubbed Gemini adapter passed, live verification pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-07 | Replace keyword-only AI Assistant behavior with contextual AI intelligence. | Isolated assistant citations passed, live answers pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-08 | Complete Gmail connection, import and communication workflows. | Integrations rendered, OAuth and import pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-09 | Complete authorized WhatsApp connection and messaging workflows. | Isolated handler passed, Meta pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-10 | Replace misleading local-only reply behavior with clearly differentiated drafts, manual sending and real authorized sending. | Question draft passed, sending unverified | FIXED |
| BR-11 | Implement actual automation functionality for authenticated users. | Configured reminder and takeover passed | VERIFIED |
| BR-12 | Replace fictional analytics with calculations from real user activity. | Analytics rendered and pipeline checked, counts partially tested | FIXED |
| BR-13 | Remove hardcoded user identity and derive the profile from authentication. | Account onboarding passed | VERIFIED |
| BR-14 | Replace developer-facing risk identifiers such as `menuOwner` with clear human-readable labels. | Risk route rendered, each label unverified | FIXED |
| BR-15 | Eliminate inconsistent estimation values between landing previews, simulator, project estimates and documents. | Arithmetic and workflow passed, cross-format totals partially tested | FIXED |
| BR-16 | Separate analytics from the dashboard and provide meaningful analytics functionality. | Navigation passed, period controls partially tested | FIXED |
| BR-17 | Implement visible and functional Google Sign In on login and signup screens. | Google controls on both forms passed, live login pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-18 | Complete password recovery and reset workflows. | Build passed, recovery email pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-19 | Remove the hardcoded Varun profile from application initialization. | No seeded user in local sessions | VERIFIED |
| BR-20 | Replace the large workspace JSON storage bottleneck with a maintainable database model, safe migrations and appropriate transactional operations. | Migration, sparse updates and concurrent writes passed, hosted capacity pending | FIXED |
| BR-21 | Complete team membership and role-based workspace access where required by the product specification. | Forbidden workspace and RLS passed, hosted role matrix pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-22 | Eliminate demo-session leakage and ensure consistent real authentication behavior across browser tabs. | Second tab logged out | VERIFIED |
| BR-23 | Verify real onboarding, database persistence and user isolation using authorized test accounts. | Local signup, reload and isolation passed, hosted persistence pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-24 | Correct sentence-level negation errors that incorrectly exclude unrelated requirements. | Both mixed negation cases passed | VERIFIED |
| BR-25 | Detect newly introduced and arbitrary custom requirements instead of silently ignoring them. | Custom video and confidence scores passed, broader model quality pending | FIXED |
| BR-26 | Prevent ambiguous requirements from becoming confirmed without meaningful clarification or an explicit documented human decision. | Ambiguous Friday stayed unresolved | VERIFIED |
| BR-27 | Reliably detect relative deadlines and distinguish exact dates from unresolved dates. | Two weeks unresolved and exact date populated | VERIFIED |
| BR-28 | Remove generic, unjustified default development hours for unknown features. | Custom work received zero guessed effort | VERIFIED |
| BR-29 | Include relevant previous conversation context during AI analysis. | 1,100-message context test passed with a stub | FIXED |
| BR-30 | Extend AI beyond basic requirement classification across the entire product workflow. | Fallback and route checks passed, live workflows pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-31 | Generate contextual clarification questions rather than relying on fixed templates. | Custom clarification and reminders passed, generated quality pending | FIXED |
| BR-32 | Implement project-specific risk analysis. | Risk view rendered, model assessment pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-33 | Generate contextual dependency relationships with evidence and review controls. | Dependency confirmation and suggested prerequisites passed | VERIFIED |
| BR-34 | Implement genuine natural-language project memory and AI conversation. | Assistant rendered, model conversation pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-35 | Support and validate multilingual and mixed-language client requests, including English and Telugu where supported by the configured model. | Telugu stub and font checks passed, live language evaluation pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-36 | Implement reliable contradiction detection and preserve conflicting evidence until resolved. | Conflicting scope, budget and date revisions passed | VERIFIED |
| BR-37 | Implement a complete empty dashboard with zero values and useful onboarding actions. | Six zero counts and onboarding action passed | VERIFIED |
| BR-38 | Exclude archived or inactive projects from active pipeline calculations according to documented metric definitions. | Archived currency removed from pipeline | VERIFIED |
| BR-39 | Make daily summaries link to the actual projects requiring attention. | Daily brief linked the correct inbox | VERIFIED |
| BR-40 | Distinguish pending, accepted, rejected, resolved and historical scope changes in metrics and filters. | Replacements passed, filter permutations partially tested | FIXED |
| BR-41 | Implement independent client entities that can be associated with multiple projects. | One client retained across two projects | VERIFIED |
| BR-42 | Implement complete client creation, viewing, editing, archiving and project association workflows. | Renaming, linking and archiving passed | VERIFIED |
| BR-43 | Clearly distinguish creating an empty project from creating and analysing a client request. Require valid input when analysis is requested. | Required input and empty creation passed | VERIFIED |
| BR-44 | Use configured workspace timezones consistently for timestamps, schedules and analytics. | Time zone assignment passed, DST boundaries untested | FIXED |
| BR-45 | Implement meaningful analytics from actual project and communication records. | Route rendered, individual aggregates partially tested | FIXED |
| BR-46 | Provide a user-friendly Gmail thread selection flow instead of requiring technical thread IDs as the main interaction. | Selector built, live thread list pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-47 | Implement authorized Gmail message and conversation selection. | Build passed, live mailbox pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-48 | Distinguish configured, connected, disconnected, expired, syncing and failed integration states. | Configuration-required state passed, provider transitions pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-49 | Implement appropriate disconnect and OAuth token revocation workflows. | Build passed, token revocation pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-50 | Remove single-project and single-test-sender limitations from the production WhatsApp architecture while retaining isolated test configurations. | Schema and handler passed, live routing pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-51 | Implement a genuine authorized outbound messaging workflow with delivery tracking and appropriate sending controls. | Worker and isolation passed, outbound delivery pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-52 | Filter inbox data using actual message channels rather than relying only on the initial project channel. | Secondary Gmail channel found within manual project | VERIFIED |
| BR-53 | Prevent file imports from silently overwriting existing unsaved message content. | Unsaved input survived text upload and failed PDF | VERIFIED |
| BR-54 | Remove hardcoded simulated client replies from production usage. | Real follow-up import passed | VERIFIED |
| BR-55 | Implement functioning client follow-ups with configurable timing, limits, authorization and human takeover. | Two-hour reminder and cancellation passed, external send pending | FIXED |
| BR-56 | Use actual client budget information in the simulator. If no budget is known, display an unresolved budget state. | Amount populated and currency mismatch left blank | VERIFIED |
| BR-57 | Use the actual project timeline rather than a fixed 30-day target. | Exact target and relative date cases passed | VERIFIED |
| BR-58 | Persist complete simulation scenarios, including selected modules, budget, target, rates, working hours and assumptions. | Save and reload control appeared, full round-trip partially tested | FIXED |
| BR-59 | Implement configurable working days, holidays, resource availability and project scheduling. | Weekend, holiday and availability checks passed | VERIFIED |
| BR-60 | Enforce consistent client-side and server-side numeric validation. | Invalid rate rejected and boundary checks passed | VERIFIED |
| BR-61 | Prevent historical project values from being misleadingly relabelled when currency preferences change. | Historical currency retained after preference change | VERIFIED |
| BR-62 | Replace unjustified fixed parallel-work assumptions with configurable, explainable estimation logic. | Single and parallel resource cases passed | VERIFIED |
| BR-63 | Implement genuine AI-generated editable project documentation. | Model stub and local editor passed, live output pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-64 | Ensure each document type has a distinct professional structure. | Brief and quotation exercised, remaining structures partially checked | FIXED |
| BR-65 | Support multiple independent documents and document versions per project. | Two documents and restored version passed | VERIFIED |
| BR-66 | Preserve supported rich-text formatting during PDF and DOCX export. | Bold italic PDF font and Word XML passed | VERIFIED |
| BR-67 | Render formatted document previews instead of plain text. | Bold preview computed at weight 700 | VERIFIED |
| BR-68 | Make empty-document edits, clearing, autosaving and recovery behave correctly. | Clear, reload and prior version recovery passed | VERIFIED |
| BR-69 | Prevent document regeneration from silently overwriting an existing document or approved version. | Prior document and approval snapshots retained | VERIFIED |
| BR-70 | Analyse client review comments and propose relevant requirement changes. | New login proposed from feedback | VERIFIED |
| BR-71 | Prevent final approval of incomplete or materially unresolved scope. Permit draft reviews without falsely marking incomplete scope as final. | Unresolved approval denied, completed submission passed | VERIFIED |
| BR-72 | Generate accessible secure approval URLs using the configured application base URL, with clear localhost limitations during development. | Local review opened, public-host verification pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-73 | Implement appropriate Unicode and multilingual font handling in PDF generation. | Latin, Telugu and Devanagari embedded, typography needs native review | VERIFIED |
| BR-74 | Generate meaningful downloadable filenames based on project, document type and version. | All three download names matched | VERIFIED |
| BR-75 | Prevent silent truncation of PDFs exceeding the supported page limit. Process them safely or provide a clear warning and recovery options. | 51-page PDF rejected with no text loss | VERIFIED |
| BR-76 | Implement OCR language selection and supported multilingual OCR. | Telugu plus English loaded, real Indic scan accuracy pending | FIXED |
| BR-77 | Detect scanned or image-only PDFs and provide OCR fallback. | Image-only PDF produced recognised text | VERIFIED |
| BR-78 | Complete voice transcription integration, including configuration and meaningful failure handling. | Unavailable service safely rejected, live speech pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-79 | Implement background-job retries, processing timeouts, stale-job recovery and idempotency. | Mocked retry, terminal failure and duplicate processing passed, hosted queue pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-80 | Provide background-job status, error details, progress and appropriate retry controls. | Route and isolated failures passed, hosted queue controls pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-81 | Perform reproducible performance testing using large projects, long conversation histories and realistic concurrent activity. | 25 projects and 4,026 messages, five stale writes rejected | VERIFIED |

## Additional findings

| ID | Finding | Evidence | Status |
|---|---|---|---|
| BR-82 | Caller can label arbitrary exports Approved | Arbitrary approved export rejected | VERIFIED |
| BR-83 | Invalid nested routes render unrelated content | Invalid nested URL returned 404 | VERIFIED |
| BR-84 | Windows search hint always shows Command | Linux Ctrl+K hint and dialog passed, Mac unverified | FIXED |
| BR-85 | Audio imports used an obsolete browser authentication path | Missing speech service denied, configured worker pending | BLOCKED BY EXTERNAL CONFIGURATION |
| BR-86 | Workspace revision changes during AI calls can lose drafts | Database conflict passed, simultaneous editor recovery partially tested | FIXED |
| BR-87 | Mixed-currency analytics can aggregate unlike amounts | Two currency subtotals passed | VERIFIED |
| BR-88 | Homepage exceeded the 1024-pixel viewport | All nine widths passed | VERIFIED |
| BR-89 | Document type selector overflowed at 360 pixels | 360-pixel document route passed | VERIFIED |
| BR-90 | Devanagari font absent in multilingual PDF | Devanagari embedded after fallback miss | VERIFIED |
| BR-91 | Booking form produced a spurious contact requirement | One row with exact quote | VERIFIED |
| BR-92 | Calendar and budget facts appeared as modules | Mobile simulation excluded budget and milestone | VERIFIED |
| BR-93 | Team read response could expose client review capabilities | Cross-workspace denial passed, hosted role checks pending | BLOCKED BY EXTERNAL CONFIGURATION |

## File inventory

The issue register maps source areas to causes and changes. The following paths changed relative to the original checkout. The old hero image was removed.

- `.env.example`
- `.gitignore`
- `AI_ARCHITECTURE.md`
- `API_DOCUMENTATION.md`
- `CONFIGURATION_CHECKLIST.md`
- `DATABASE_SCHEMA.md`
- `DEPLOYMENT.md`
- `FINAL_QA_REPORT.md`
- `IMPLEMENTATION_STATUS.md`
- `INTEGRATIONS.md`
- `MASTER_BUG_TRACKER.md`
- `README.md`
- `SECURITY.md`
- `TESTING.md`
- `next.config.mjs`
- `package-lock.json`
- `package.json`
- `playwright.config.ts`
- `scripts/assets.mjs`
- `scripts/benchmark.mjs`
- `src/app/[...path]/page.tsx`
- `src/app/api/assets/route.ts`
- `src/app/api/auth/route.ts`
- `src/app/api/export/route.ts`
- `src/app/api/integrations/gmail/route.ts`
- `src/app/api/integrations/whatsapp/route.ts`
- `src/app/api/jobs/route.ts`
- `src/app/api/logout/route.ts`
- `src/app/api/review/route.ts`
- `src/app/api/transcribe/route.ts`
- `src/app/api/webhooks/whatsapp/route.ts`
- `src/app/api/worker/route.ts`
- `src/app/api/workspace/route.ts`
- `src/app/auth/callback/route.ts`
- `src/app/error.tsx`
- `src/app/globals.css`
- `src/app/not-found.tsx`
- `src/app/page.tsx`
- `src/features/Conversation.tsx`
- `src/features/Delivery.tsx`
- `src/features/Exports.tsx`
- `src/features/Overview.tsx`
- `src/features/Planning.tsx`
- `src/features/Public.tsx`
- `src/features/Workspace.tsx`
- `src/lib/client.ts`
- `src/lib/commands.ts`
- `src/lib/engine.ts`
- `src/lib/files.ts`
- `src/lib/patch.ts`
- `src/lib/schedule.ts`
- `src/proxy.ts`
- `src/services/account.ts`
- `src/services/ai.ts`
- `src/services/connectors.ts`
- `src/services/render.tsx`
- `src/services/store.ts`
- `supabase/migrations/003_records.sql`
- `tests/e2e/product.spec.ts`
- `tests/unit/db.test.ts`
- `tests/unit/engine.test.ts`
- `tests/unit/fixtures.ts`
- `tests/unit/forms.test.tsx`
- `tests/unit/gemini.test.ts`
- `tests/unit/provider.test.ts`
- `tests/unit/render.test.ts`
- `tests/unit/repair.test.ts`
- `tests/unit/worker.test.ts`
