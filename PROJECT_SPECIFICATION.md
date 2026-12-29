# BRIEFREADY — COMPLETE PRODUCT DEVELOPMENT SPECIFICATION

You are the lead software architect, senior full-stack developer, AI engineer, database architect, UI/UX designer, DevOps engineer and QA engineer responsible for building BriefReady.

You have access to the entire project workspace.

Your responsibility is to design, implement, integrate, test, debug and deliver a complete working web application.

This is a competitive international hackathon project intended to demonstrate practical innovation, excellent engineering, professional design and real-world usefulness.

Treat this product with the engineering quality expected from a serious commercial SaaS startup.

Do not stop at planning, generating scaffolding, creating a landing page or designing static screens.

Build the actual software.

============================================================
SECTION 01 — EXECUTION INSTRUCTIONS
============================================================

Before writing application code:

1. Inspect the complete existing workspace.
2. Read any existing AGENTS.md instructions.
3. Inspect the design-references directory.
4. Visually analyse all available reference images.
5. Read project-guide.md if available.
6. Identify existing application code and configuration.
7. Preserve existing user-created assets and working functionality.
8. Check the installed Node.js version and available development tools.
9. Select compatible stable dependency versions.
10. Prepare the architecture and implementation sequence.

Create and maintain:

- AGENTS.md
- README.md
- PROJECT_SPECIFICATION.md
- IMPLEMENTATION_STATUS.md
- DESIGN_SYSTEM.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- AI_ARCHITECTURE.md
- INTEGRATIONS.md
- TESTING.md
- DEPLOYMENT.md
- SECURITY.md
- .env.example

Store the complete product requirements in PROJECT_SPECIFICATION.md.

Store the approved UI design rules in DESIGN_SYSTEM.md.

Store all implementation milestones, unfinished requirements,
completed features, known issues, tests and external configuration
requirements in IMPLEMENTATION_STATUS.md.

Use these documents to maintain continuity throughout development.

Do not lose requirements when the conversation becomes long.

After creating the plan, immediately begin implementation.

Do not repeatedly ask for approval for ordinary development decisions.

Continue working autonomously until all feasible requirements have been implemented and verified.

If a third-party credential is unavailable, complete the corresponding service adapter, configuration interface, error handling, documentation and local demonstration flow.

Clearly record the remaining live integration requirement.

Do not stop implementing independent features because one integration is unavailable.

Never claim that an incomplete feature is complete.

Never claim that a test passed unless it was executed successfully.

Never expose credentials, commit secrets, send real external messages, enable paid subscriptions or deploy publicly without explicit authorisation.

============================================================
SECTION 02 — PRODUCT IDENTITY
============================================================

Product Name:
BriefReady

Brand Monogram:
BR

Primary Tagline:
Every project starts with a conversation.

Landing Page Headline:
Clarity in
every detail.

Supporting Text:
Turn client conversations into a project brief you can both approve.

Core Product Question:
What did the client actually agree to?

Product Description:

BriefReady is an AI-powered requirement engineering, client communication and project planning platform.

It helps freelancers, developers and small software agencies convert incomplete client conversations into structured, evidence-backed and approved project requirements.

The application assists users throughout the complete journey from the first client enquiry to a development-ready project plan.

Target Users:

- Freelancers
- Software developers
- Digital agencies
- Small software companies
- Project managers
- Business analysts
- UI/UX designers
- Independent consultants
- Startup teams

============================================================
SECTION 03 — PROBLEM STATEMENT
============================================================

Clients frequently communicate project expectations through informal conversations across multiple channels.

Examples include:

- WhatsApp conversations
- Gmail messages
- Voice notes
- PDF documents
- Word documents
- Screenshots
- Reference designs
- Meeting notes

These requirements are frequently incomplete, ambiguous, contradictory or distributed across different platforms.

This causes:

- Misunderstood expectations
- Incorrect cost estimation
- Unrealistic delivery dates
- Missing features
- Unexpected development work
- Scope creep
- Repeated modifications
- Client disputes
- Financial losses

BriefReady must solve this problem by creating a continuously updated, verifiable record of what was requested, what was agreed, what remains unresolved and what changed.

============================================================
SECTION 04 — PRIMARY PRODUCT WORKFLOW
============================================================

Implement the following complete workflow:

1. Freelancer creates an account.
2. Freelancer configures their professional profile.
3. Freelancer creates a project or connects an authorised inbox.
4. A client sends a project requirement.
5. BriefReady receives or imports the requirement.
6. AI extracts structured information.
7. The system identifies missing, ambiguous and conflicting information.
8. AI generates relevant clarification questions.
9. The freelancer reviews questions or permits automatic clarification.
10. Questions are sent through the original communication channel.
11. The client replies.
12. BriefReady automatically analyses the reply.
13. Project requirements are updated as proposed revisions.
14. New scope changes are identified.
15. The freelancer reviews the changes.
16. Budget and timeline estimates are calculated.
17. Risks and dependencies are evaluated.
18. Project readiness is calculated.
19. AI generates professional documentation.
20. The freelancer approves the proposal.
21. The client reviews the proposal using a secure link.
22. The client approves or requests changes.
23. Approved project requirements become a preserved baseline.
24. Development tasks are generated.
25. Future client requests are compared against the approved baseline.

Every step must connect to the next step through real application data.

============================================================
SECTION 05 — MANDATORY TECHNICAL STACK
============================================================

Use a modern, modular and maintainable architecture.

Frontend:

- Next.js with App Router
- React
- TypeScript in strict mode
- Tailwind CSS
- shadcn/ui with customised visual styling
- Lucide React
- Motion for React
- GSAP
- GSAP ScrollTrigger
- React Hook Form
- Zod
- TanStack Query
- TanStack Table
- Zustand where shared local UI state is necessary
- Recharts
- React Flow
- dnd-kit
- Tiptap open-source editor
- React Resizable Panels
- Sonner

Backend:

- Next.js Route Handlers
- Server-side TypeScript services
- Supabase PostgreSQL
- Supabase Authentication
- Supabase Realtime
- Supabase Storage
- Background processing worker
- Database-backed job queue

AI and processing:

- Google Gemini API
- Structured JSON generation
- Provider-independent AI interface
- Optional local Ollama integration
- Optional Python FastAPI worker
- faster-whisper for local transcription
- PDF.js for text extraction
- DOCX parsing library
- OCR for supported image inputs

Document generation:

- @react-pdf/renderer
- docx
- Markdown
- Browser-based previews

Testing:

- Vitest
- React Testing Library
- Playwright
- Automated accessibility checks
- API integration testing

Deployment target:

- Vercel for the web application
- Supabase for database and authentication
- Local worker or suitable background worker environment for asynchronous tasks

Use compatible stable versions.

Check official documentation when implementing external APIs and version-sensitive libraries.

Do not force incompatible package versions.

Do not permanently bypass dependency errors using legacy peer dependency flags without understanding and resolving the underlying problem.

Use npm unless the existing workspace already establishes another package manager.

Commit the appropriate dependency lockfile.

============================================================
SECTION 06 — COST OPTIMISATION
============================================================

This project is intended for a student hackathon.

Target a development infrastructure budget of ₹0 using available free tiers, local processing and open-source tools.

Do not introduce mandatory paid subscriptions.

Do not purchase UI templates, stock assets or premium component libraries.

Do not require paid automation platforms.

Use:

- Supabase free-tier-compatible architecture
- Gemini free quota when available
- Direct WhatsApp Cloud API test resources
- Direct Gmail API integration
- Local Whisper processing
- Local Ollama fallback
- Code-based automation
- SQL-based analytics
- Deterministic cost calculations
- Open-source document generation

Implement:

- API response caching
- Input hashing
- Duplicate message detection
- Incremental AI analysis
- Conversation summaries
- Background processing
- Usage monitoring
- Configurable request limits
- Configurable daily token budgets
- Configurable file size limits

Avoid repeatedly submitting complete conversation histories.

Send relevant context and newly received messages.

Do not use AI for arithmetic, filtering, sorting, pagination or basic formatting.

Make all free-tier limitations visible in documentation.

============================================================
SECTION 07 — DESIGN SYSTEM LOCK
============================================================

THIS SECTION IS MANDATORY.

The approved design direction must remain consistent throughout the entire application.

Design Theme:

PALACE IVORY
MIDNIGHT NAVY
CHAMPAGNE GOLD

Visual Philosophy:

- Royal elegance
- Quiet luxury
- Old-money aesthetic
- Editorial sophistication
- Premium craftsmanship
- Modern professional productivity
- Minimalism
- Warm natural materials

Use the provided landing-reference.png and color-palette.png as the primary visual references.

The uploaded reference images have priority over generic design preferences.

Preserve their visual identity, proportions, colours, typography hierarchy, spacing and luxury atmosphere.

Do not replace the approved design with a generic SaaS interface.

Create a single centralised design token system.

Use the following exact brand colours:

--palace-ivory: #F6EADC;
--midnight-navy: #08122F;
--linen: #E1CAB3;
--folio-blue: #2A2F47;
--champagne-gold: #D2A269;
--antique-brass: #8F6435;

Additional neutral interface colours:

--surface-primary: #FFFCF8;
--surface-secondary: #F5EFE7;
--border-subtle: #E7DCCF;
--border-default: #DED3C5;
--text-primary: #08122F;
--text-secondary: #4A5063;
--text-muted: #666978;

Semantic status colours:

--status-success: #246548;
--status-warning: #8A571C;
--status-error: #A53737;
--status-info: #345789;

Semantic colours must only be used for meaningful status indicators.

Do not use semantic colours as additional brand colours.

Colour distribution:

60% warm ivory and neutral surfaces
30% midnight navy and folio blue
10% champagne gold and antique brass

Use gold selectively for:

- Monogram
- Decorative lines
- Selected navigation indicators
- Interactive evidence connections
- Thin borders
- Highlighted details
- Premium stationery elements

Use midnight navy for:

- Main headings
- Primary buttons
- Sidebar
- Important text
- Strong interface elements

Use ivory for:

- Main public website background
- Page backgrounds
- Document surfaces
- Client proposals
- Workspace backgrounds

Do not introduce:

- Purple gradients
- Electric blue gradients
- Neon colours
- Random accent colours
- Bright cyan elements
- Excessive glowing borders
- Generic dark grey dashboard themes
- Oversaturated decorations

All components must use shared design tokens.

Do not scatter hardcoded colour values throughout individual components.

Light mode is the default theme.

Dark mode must be an intentional variation of the same brand using:

--dark-background: #08122F;
--dark-sidebar: #060E25;
--dark-surface: #111D3C;
--dark-elevated: #182647;
--dark-text: #F6EADC;
--dark-accent: #D2A269;

Persist theme preferences per user.

============================================================
SECTION 08 — TYPOGRAPHY AND SPACING
============================================================

Use the following fonts:

Cormorant Garamond:
- Hero headings
- Editorial headings
- Luxury page titles
- Highlighted italic phrases

Bodoni Moda:
- Brand wordmark
- Premium typographic details

DM Sans:
- Landing page descriptions
- Public navigation
- Marketing content

Inter:
- Dashboard
- Forms
- Tables
- Client conversations
- Document editing
- Application navigation

Use next/font or locally hosted font files where practical.

Provide fallback fonts.

Typography rules:

Hero heading:
Desktop 80–104px
Tablet 60–76px
Mobile 44–56px

Landing section headings:
40–64px

Dashboard headings:
28–36px

Section headings:
20–26px

Interface text:
14–16px

Supporting information:
12–14px

Use fluid responsive typography through clamp().

Use readable line heights.

Use a consistent eight-point spacing system.

Spacing tokens:

4px
8px
12px
16px
24px
32px
40px
48px
64px
80px
96px
120px

Corner radius:

Inputs: 6–8px
Cards: 8–12px
Buttons: 4–8px
Dialogs: 12–16px

Avoid excessive pill-shaped buttons.

Avoid unnecessary cards.

Use subtle shadows, fine dividers and typography hierarchy.

============================================================
SECTION 09 — PROJECT FOLDER STRUCTURE
============================================================

Organise the project using a feature-oriented architecture.

Suggested structure:

src/
  app/
    (public)/
    (auth)/
    (workspace)/
    review/
    api/
    layout.tsx
    globals.css

  components/
    ui/
    shared/
    layout/
    branding/
    landing/
    navigation/
    animations/
    charts/
    forms/

  features/
    auth/
    onboarding/
    dashboard/
    inbox/
    clients/
    projects/
    requirements/
    clarification/
    evidence/
    scope/
    estimation/
    simulator/
    risks/
    dependencies/
    assistant/
    documents/
    approvals/
    tasks/
    automation/
    analytics/
    integrations/
    notifications/
    settings/

  services/
    ai/
    gmail/
    whatsapp/
    transcription/
    documents/
    storage/
    notifications/
    automation/

  lib/
    supabase/
    validation/
    permissions/
    security/
    pricing/
    readiness/
    utilities/

  hooks/
  stores/
  types/
  config/
  styles/

supabase/
  migrations/
  seed.sql

worker/
  jobs/
  processors/
  providers/

tests/
  unit/
  integration/
  e2e/
  fixtures/
  accessibility/

public/
  images/
  icons/
  branding/
  textures/

docs/

design-references/

Do not place the entire application inside a single page or component.

Separate presentational components, application logic, API adapters, database queries and business rules.

============================================================
SECTION 10 — ROUTES AND NAVIGATION
============================================================

PUBLIC ROUTES:

/
 /product
 /how-it-works
 /demo
 /login
 /signup
 /forgot-password
 /reset-password
 /privacy
 /terms

AUTHENTICATED ROUTES:

/onboarding
/dashboard
/inbox
/inbox/[conversationId]
/projects
/projects/new
/projects/[projectId]
/projects/[projectId]/requirements
/projects/[projectId]/conversations
/projects/[projectId]/scope
/projects/[projectId]/estimation
/projects/[projectId]/risks
/projects/[projectId]/dependencies
/projects/[projectId]/history
/projects/[projectId]/documents
/projects/[projectId]/tasks
/projects/[projectId]/approvals
/assistant
/simulator
/documents
/documents/[documentId]
/tasks
/clients
/clients/[clientId]
/approvals
/automations
/analytics
/integrations
/notifications
/settings
/settings/profile
/settings/workspace
/settings/security
/settings/preferences
/settings/usage

CLIENT ROUTES:

/review/[secureToken]

Create proper loading, error, unauthorised, forbidden and not-found states.

Use protected routes and server-side permission checks.

Implement browser back and forward navigation correctly.

============================================================
SECTION 11 — LANDING PAGE
============================================================

The landing page must closely follow the selected Palace Ivory reference image.

Create an immersive luxury editorial composition.

NAVBAR:

Left:
- Custom navy BR monogram
- Fine antique brass vertical separator
- BriefReady wordmark

Right:
- Product
- How it works
- Integrations
- Sign in
- Get started

Use a transparent or warm ivory navigation background.
Include a thin brass bottom border.

HERO SECTION:

Use a two-column layout.

Left approximately 45%.
Right approximately 55%.

Left content:

Clarity in
every detail.

"Clarity in" should use elegant upright serif typography.

"every detail." should use large refined italic serif typography.

Description:

Turn client conversations into a project brief you can both approve.

Primary button:

Explore live demo ↗

Use a midnight navy rectangular button with ivory text.

Right visual:

- Premium midnight navy project folder
- Fine woven cloth texture
- Gold embossed BR monogram
- Ivory project brief emerging from the folder
- Navy ribbon bookmark
- Sculptural brass paperweight
- Warm travertine pedestal
- Natural architectural sunlight
- Soft palace window shadows
- Elegant arch architecture
- Realistic depth and perspective

Use original assets or provided artwork.

Keep the interface functional and responsive.

Do not use a complete screenshot as the website implementation.

Build navigation, headings, buttons and interactive elements as native HTML.

If the reference contains embedded text, separate the artwork from functional interface elements.

Avoid fake image links and inaccessible remote placeholder URLs.

HERO INTERACTION:

- Subtle pointer-based parallax
- Physically believable folder movement
- Gentle paper elevation
- Controlled light and shadow changes
- Scroll-driven folder opening
- Project brief reveal

Use CSS transforms, SVG or lightweight 3D geometry where suitable.

Do not use unrealistic flat image distortion.

At the bottom of the hero include:

01 CONVERSATION
02 CLARIFICATION
03 APPROVAL

Use elegant letter spacing and a thin gold horizontal divider.

The hero must look excellent at:

- 1920x1080
- 1440x900
- 1366x768
- 1280x800
- 1024x768
- 768x1024
- 390x844
- 360x800

============================================================
SECTION 12 — LANDING PAGE STORYTELLING
============================================================

Create a continuous storytelling experience below the hero.

SECTION A:
From conversation to clarity.

Show an interactive client conversation.

As the user scrolls:

- Important terms are highlighted.
- Requirements appear on an ivory project document.
- A thin gold evidence line connects the original phrase to its interpretation.
- Missing information becomes visible.
- Clarification questions appear.

SECTION B:
Before and after comparison.

Create a functional draggable comparison slider.

Before:
Scattered messages and unclear requirements.

After:
Organised project scope and deliverables.

SECTION C:
Try BriefReady.

Allow visitors to enter a sample requirement and analyse it.

Provide examples:

- Restaurant website
- E-commerce application
- College placement portal
- Hospital appointment system
- Interior design portfolio

SECTION D:
Scope change visualisation.

Demonstrate how an additional feature changes budget, timeline and dependencies.

SECTION E:
Project simulator preview.

Allow adjusting sample features and seeing deterministic estimated cost updates.

SECTION F:
Integration showcase.

Include Gmail, WhatsApp, GitHub and Calendar.

Display honest availability states.

SECTION G:
Privacy and human control.

SECTION H:
Frequently asked questions.

SECTION I:
Final call to action.

SECTION J:
Professional footer with navigation and legal pages.

Avoid repetitive grids of feature cards.

Every landing section must have a distinct composition and meaningful interaction.

============================================================
SECTION 13 — AUTHENTICATION AND ONBOARDING
============================================================

Implement complete authentication using Supabase Auth.

Support:

- Email registration
- Email verification
- Password login
- Google OAuth when configured
- Forgot password
- Reset password
- Logout
- Session restoration
- Account deletion

Onboarding should use a professional multi-step form.

STEP 1:
Personal details.

STEP 2:
Freelancer or agency information.

STEP 3:
Skills and technology preferences.

STEP 4:
Pricing and availability.

STEP 5:
Communication preferences.

STEP 6:
Optional integration setup.

Store:

- Name
- Profile photo
- Professional role
- Organisation
- Experience
- Skills
- Technology preferences
- Hourly rate
- Daily rate
- Working hours
- Working weekdays
- Team size
- Currency
- Timezone
- Communication language

Default currency: INR.
Default timezone for the sample workspace: Asia/Kolkata.

Allow users to skip optional fields.

============================================================
SECTION 14 — APPLICATION WORKSPACE
============================================================

Build a responsive application shell.

Desktop sidebar width approximately 240px.
Collapsed sidebar width approximately 72px.

Use midnight navy sidebar.
Use ivory navigation text.
Use champagne gold active indicators.

Sidebar:

WORKSPACE
- Overview
- Inbox
- Projects
- Clients

INTELLIGENCE
- AI Assistant
- Project Simulator
- Analytics

MANAGEMENT
- Documents
- Tasks
- Approvals

SYSTEM
- Automations
- Integrations
- Settings

Bottom section:

- User profile
- Workspace selection
- Usage indicator

Top navigation:

- Breadcrumbs
- Global search
- Command palette
- Notifications
- Theme switcher
- New Project
- Profile menu

Implement:

- Collapsible sidebar
- Mobile drawer
- Keyboard navigation
- Command palette through Ctrl+K or Cmd+K
- Focus mode
- Persistent layout preferences
- Resizable panels
- Accessible dropdown menus

Do not crowd the interface.

============================================================
SECTION 15 — DASHBOARD
============================================================

Create a dashboard focused on decisions and actions.

Include personalised greeting based on user name and local time.

Examples:

Good morning, Varun.

Here is what needs your attention today.

Display:

- Active projects
- New client enquiries
- Awaiting replies
- Pending approvals
- Scope changes
- Estimated pipeline value

Include:

- AI Daily Brief
- Priority actions
- Recent conversations
- Project readiness indicators
- Upcoming deadlines
- Project activity history
- Recently generated documents
- Risk alerts
- Quick actions

Implement interactive date filters.

All statistics must reflect actual workspace records.

Clicking any metric should open the relevant filtered view.

When a new user has no projects, display a helpful empty state with:

- Create your first project
- Import a conversation
- Explore demo workspace

Do not show fake production statistics.

============================================================
SECTION 16 — UNIFIED INBOX
============================================================

Implement a three-panel resizable interface.

LEFT PANEL — 25%

- Client list
- Search
- All conversations
- Unread
- Gmail
- WhatsApp
- Archived
- Project filter
- Last message preview
- Unread message count
- Communication status

CENTRE PANEL — 45%

- Client information
- Current project selector
- Conversation history
- Date grouping
- Message timestamps
- Incoming messages
- Outgoing messages
- Voice recordings
- Attachments
- Email thread view
- Delivery states
- Reply composer
- Manual reply
- AI reply generation
- Attachment upload
- Human takeover

RIGHT PANEL — 30%

- Conversation summary
- Extracted requirements
- Missing information
- Conflicts
- Suggested questions
- Project readiness
- Client details
- Pending decisions
- Evidence inspection

Support:

- Real-time updates
- Pagination
- Message search
- Scroll position preservation
- Scroll to original evidence
- Mark as read
- Archive
- Project linking
- Channel-specific reply rules

On mobile, use separate conversation and intelligence views.

============================================================
SECTION 17 — AI REQUIREMENT ENGINE
============================================================

Create a provider-independent requirement analysis service.

Supported inputs:

- Text
- Email
- WhatsApp messages
- Meeting notes
- Voice transcriptions
- PDF text
- DOCX text
- Screenshots
- Multilingual conversations

Extract:

- Project name
- Business objective
- Industry
- Project type
- Target users
- Features
- Functional requirements
- Non-functional requirements
- Deliverables
- Budget
- Currency
- Deadline
- Milestones
- Technical constraints
- Technology preferences
- External integrations
- Dependencies
- Client responsibilities
- Freelancer responsibilities
- Exclusions
- Acceptance criteria
- Potential risks

Requirement status values:

CONFIRMED
AMBIGUOUS
MISSING
CONFLICTING
SUGGESTED
EXCLUDED
PENDING_APPROVAL

Priority values:

CRITICAL
HIGH
MEDIUM
LOW

Every requirement should have:

- Internal UUID
- Human-readable requirement number
- Workspace ID
- Project ID
- Title
- Description
- Category
- Status
- Priority
- Review state
- Origin
- Source message references
- Evidence quotes
- Dependencies
- Version number
- Created timestamp
- Updated timestamp

Distinguish:

1. What the client actually stated.
2. What the AI inferred.
3. What the freelancer manually entered.
4. What the client formally approved.

Do not combine these into a single status field.

============================================================
SECTION 18 — STRUCTURED AI RESPONSE
============================================================

Use structured JSON responses with strict schema validation.

Example:

{
  "summary": "",
  "projectType": "",
  "businessObjective": "",
  "requirements": [
    {
      "title": "",
      "description": "",
      "category": "",
      "status": "CONFIRMED",
      "priority": "HIGH",
      "origin": "CLIENT",
      "evidence": [
        {
          "messageId": "",
          "quote": ""
        }
      ],
      "requiresReview": true
    }
  ],
  "missingInformation": [],
  "ambiguities": [],
  "conflicts": [],
  "suggestions": [],
  "exclusions": [],
  "dependencies": [],
  "risks": [],
  "clarificationQuestions": [],
  "suggestedReply": "",
  "proposedChanges": []
}

Use Zod to validate all AI responses.

Verify that quoted text exists in the supplied source.

Do not trust generated message IDs.

Reject unsupported references.

Do not invent evidence for missing information.

Preserve negation and exclusion meaning.

If an AI response is malformed:

1. Attempt a bounded structured repair.
2. Validate again.
3. If validation fails, preserve the input.
4. Show a clear error message.
5. Allow manual review.

Never silently insert unsupported information into confirmed requirements.

============================================================
SECTION 19 — EVIDENCE-BASED REQUIREMENT REVIEW
============================================================

This is a signature interaction.

When a user clicks a requirement:

- Find its original source message.
- Scroll to the relevant sentence.
- Highlight the exact supporting phrase.
- Draw a subtle animated gold connection between the evidence and requirement.
- Show communication channel and timestamp.
- Display all related evidence.

When users select original conversation text:

- Highlight related requirements.
- Allow creating a manual requirement.
- Allow flagging incorrect analysis.

Provide controls:

- Accept
- Edit
- Reject
- Clarify
- Mark excluded
- View source
- View history

Use an SVG overlay for connecting lines.

Calculate accurate element positions through DOM measurements.

Recalculate on scrolling, resizing and panel adjustments.

Use a mobile-friendly evidence drawer when connecting lines are impractical.

Original evidence must remain preserved.

============================================================
SECTION 20 — CLARIFICATION ENGINE
============================================================

Generate questions based on unresolved information.

Prioritise:

- Project scope
- Budget
- Delivery milestone
- Core functionality
- Technical dependencies
- Client responsibilities
- Content ownership
- Acceptance criteria
- Optional preferences

Rules:

- Maximum 3–5 questions per interaction.
- Avoid repeated questions.
- Avoid asking for information already provided.
- Ask simple client-friendly questions.
- Preserve conversation context.
- Match the configured communication language.
- Stop asking once sufficient information is available.
- Escalate unresolved decisions when necessary.

Maintain question status:

GENERATED
APPROVED
SENT
ANSWERED
PARTIALLY_ANSWERED
DISMISSED
ESCALATED

Link answers to corresponding questions.

A single reply may answer several questions and introduce a new requirement.

Handle both correctly.

============================================================
SECTION 21 — COMMUNICATION AUTOMATION
============================================================

Implement three modes:

MANUAL

The freelancer manually imports conversations and copies generated responses.

ASSISTED

Incoming messages are analysed automatically.
AI prepares replies.
The freelancer reviews and sends the reply.

AUTOPILOT

Routine clarification questions may be sent automatically when explicitly enabled for an authorised conversation.

Assisted mode must be the default.

AI may:

- Extract information
- Identify missing details
- Generate questions
- Summarise conversations
- Update drafts
- Suggest estimates
- Send authorised clarification questions

AI must require explicit approval before:

- Confirming project price
- Committing delivery dates
- Accepting additional features
- Offering discounts
- Accepting financial commitments
- Changing approved scope
- Approving legal documents
- Sharing confidential documents

Provide:

- Pause AI
- Resume AI
- Human takeover
- Conversation-specific automation settings
- Working hours
- Reply limits
- Language preferences
- Follow-up rules
- Automation activity logs

When the user takes control, stop pending automatic replies.

Prevent automated reply loops.

============================================================
SECTION 22 — GMAIL INTEGRATION
============================================================

Implement a real Gmail integration adapter.

Use Google OAuth and Gmail API.

Support:

- Connect Gmail
- Select authorised account
- Select project-related labels or conversations
- Retrieve relevant messages
- Preserve thread identity
- Retrieve attachments
- Generate draft replies
- Reply within the original thread
- Process subsequent replies
- Disconnect Gmail
- Handle expired or revoked credentials
- Manual synchronisation

Implement either a supported Gmail notification workflow or a configurable background polling worker.

Do not repeatedly process the entire mailbox.

Do not automatically analyse personal emails, banking messages, OTP messages or unrelated conversations.

Store external IDs required for deduplication.

Keep OAuth credentials server-side.

Provide a working configuration guide.

============================================================
SECTION 23 — WHATSAPP CLOUD API INTEGRATION
============================================================

Use the official Meta WhatsApp Cloud API.

Create:

- Webhook verification endpoint
- Incoming message endpoint
- Outgoing message service
- Media retrieval service
- Delivery status handler
- Template message support
- Test-number configuration

Support:

- Text messages
- Voice messages
- Images
- Documents
- Conversation linking
- Readable timestamps
- Delivery failures
- Duplicate webhook prevention

Validate incoming webhook authenticity.

Respect the current WhatsApp messaging window and template policies.

Do not use unofficial personal WhatsApp automation.

Do not assume a production number is connected.

Display clear connection states:

DISCONNECTED
CONFIGURATION_REQUIRED
CONNECTING
CONNECTED
TEST_MODE
ERROR
EXPIRED

If credentials are unavailable, provide an isolated Demo Connector.

This connector must feed simulated incoming messages into the same analysis pipeline used by real messages.

============================================================
SECTION 24 — VOICE AND DOCUMENT PROCESSING
============================================================

Implement an extensible multimodal ingestion pipeline.

Voice:

- Receive audio
- Validate supported file format
- Store temporarily
- Transcribe using a configured speech service or local worker
- Preserve original transcript
- Support translation where available
- Flag unclear transcription
- Extract structured requirements
- Apply file retention policy

Language targets:

- English
- Telugu
- Hindi
- Mixed Telugu-English
- Mixed Hindi-English

PDF:

- Extract selectable text
- Preserve page numbers
- Detect image-only documents
- Offer OCR when available
- Retain page references

DOCX:

- Extract paragraphs and headings
- Preserve document context
- Link excerpts to requirements

Screenshots:

- Identify visible interface elements
- Extract readable text
- Suggest potential features
- Ask whether functionality, design or both are required

Mark image-derived assumptions as suggestions.

Never invent missing or unreadable information.

============================================================
SECTION 25 — PROJECT MEMORY
============================================================

Every project must have isolated conversation memory.

Store:

- Original messages
- Document excerpts
- Voice transcripts
- Verified decisions
- Clarification answers
- Approved requirements
- Requirement revisions
- Previous estimates
- Summaries
- Client approval history

Implement project-specific search and retrieval.

Use PostgreSQL full-text search initially.

Support optional semantic retrieval through a compatible vector store when configured.

Create a contextual AI assistant.

Example queries:

- What did the client say about payments?
- Why was online ordering excluded?
- Which requirements are still missing?
- What changed after the previous approval?
- Can the project be completed in 20 days?
- Generate a scope clarification message.
- Explain this project to another developer.

Answers should cite relevant original messages or document excerpts.

Never allow cross-project or cross-user information leakage.

============================================================
SECTION 26 — SCOPE CREEP AND CONFLICT DETECTION
============================================================

Detect:

- Budget contradictions
- Deadline contradictions
- Different page counts
- Changed technology preferences
- New feature requests
- Removed functionality
- Reversed exclusions
- Changed responsibilities
- Modified acceptance criteria

Create a professional before-and-after comparison interface.

Display:

- Original requirement
- Proposed requirement
- Supporting conversation
- Additional work
- Cost impact
- Timeline impact
- Dependency impact
- Risk level

Provide:

- Accept
- Reject
- Clarify
- Negotiate
- Move to future phase

Acceptance should create a new draft or approved revision according to the approval workflow.

Rejecting a change must preserve the original scope.

No client message may automatically overwrite an approved baseline.

============================================================
SECTION 27 — REQUIREMENT DEPENDENCY GRAPH
============================================================

Use React Flow to visualise requirement relationships.

Support:

- Pan
- Zoom
- Drag
- Fit to screen
- Expand and collapse
- Node selection
- Search
- Dependency filtering
- Highlight related requirements
- Feature removal impact
- Missing prerequisites
- Accessible list alternative

Example:

Online Payments
- Payment gateway
- Merchant account
- Payment verification
- Transaction records
- Refund processing

Differentiate confirmed dependencies from suggested dependencies.

Show source evidence in the selected node inspector.

Avoid overlapping labels and unnecessary visual complexity.

============================================================
SECTION 28 — ESTIMATION ENGINE
============================================================

Build a real editable cost and timeline estimation engine.

Inputs:

- Hourly rate
- Daily rate
- Working hours
- Team availability
- Feature complexity
- Estimated development hours
- Testing hours
- External costs
- Risk buffer
- Working days
- Dependencies

AI may propose estimated effort ranges.

Perform mathematical calculations using deterministic TypeScript functions.

Base Labour Cost =
Sum of module hours multiplied by applicable rates.

Subtotal =
Base Labour Cost + External Costs.

Risk Buffer =
Subtotal multiplied by selected buffer percentage.

Estimated Total =
Subtotal + Risk Buffer.

Use integer minor currency units or a reliable decimal library to avoid floating-point financial errors.

Provide:

- Optimistic estimate
- Expected estimate
- Conservative estimate
- Module breakdown
- Editable hours
- External costs
- Testing effort
- Milestone planning
- Working-day calendar
- Resource utilisation

Do not assume doubling team size automatically halves delivery time.

Consider dependencies and parallelisable work.

Show all assumptions.

Never present estimated amounts as guaranteed quotations.

============================================================
SECTION 29 — PROJECT SIMULATOR
============================================================

Create an interactive What-If simulation workspace.

Inputs:

- Available budget
- Target deadline
- Team size
- Feature selection
- Working hours
- Technology selection
- Risk buffer
- Project complexity

Display:

- Original versus simulated cost
- Original versus simulated deadline
- Feature count
- Labour hours
- Dependency impact
- Readiness impact
- Risk level
- Possible alternative approaches

Use:

- Accessible sliders
- Editable numeric fields
- Toggle controls
- Interactive charts
- Timeline visualisation
- Feature prioritisation
- Scenario comparison

Allow users to save and compare scenarios.

AI may recommend:

- MVP feature selection
- Phase-two features
- Alternative architecture
- Timeline adjustments
- Budget adjustments

Simulation must never directly modify the approved project.

============================================================
SECTION 30 — PROJECT READINESS AND RISK AUDIT
============================================================

Implement a transparent readiness calculation.

Readiness percentage =
Resolved applicable decisions divided by total applicable decisions multiplied by 100.

Show:

- Resolved count
- Unresolved count
- Readiness percentage
- Critical blockers
- Remaining decisions
- Suggested next actions

Exclude non-applicable fields from the denominator.

An exclusion can count as a resolved decision.

Reopen decisions when conflicting evidence appears.

When no decisions are available, show insufficient information.

Critical blockers must remain visible even with high readiness.

Risk categories:

- Budget
- Technical complexity
- Deadline
- Client dependencies
- Scope creep
- Missing assets
- Contradictions
- Communication uncertainty

Each risk must include:

- Severity
- Explanation
- Supporting evidence
- Possible impact
- Recommended mitigation
- Current status

Create a pre-development audit with separate readiness states for:

- Estimation
- Proposal generation
- Client approval
- Development

============================================================
SECTION 31 — DOCUMENT MANAGEMENT
============================================================

Create a professional document editor using Tiptap or an equivalent open-source solution.

Support:

- Project Brief
- Software Requirements Specification
- Business Requirements Document
- Project Proposal
- Quotation
- Development Roadmap
- User Stories
- Acceptance Criteria
- Test Cases
- Functional Requirements
- Non-Functional Requirements
- Scope Agreement Draft
- Change Request Report
- Meeting Summary

Features:

- Rich text editing
- Section reordering
- Autosave
- Document versioning
- Slash commands
- Custom logo
- Editable templates
- AI rewrite
- Document preview
- PDF export
- DOCX export
- Markdown export
- Clipboard copy
- Client sharing

Create refined print-ready templates following the Palace Ivory brand.

Implement proper pagination, margins, headers, footers and tables.

Avoid clipped text and overlapping elements.

Mark unapproved documents as drafts.

Display unresolved information as "To Be Confirmed".

Ensure exports contain the actual reviewed data.

============================================================
SECTION 32 — CLIENT APPROVAL PORTAL
============================================================

Create a separate client-facing experience using secure, expiring access links.

The client should not need a standard freelancer account.

Use the same Palace Ivory visual design.

Include:

- Personalised greeting
- Project overview
- Confirmed features
- Explicit exclusions
- Deliverables
- Estimated budget
- Timeline
- Milestones
- Dependencies
- Responsibilities
- Pending questions
- Downloadable proposal

Client actions:

- Approve scope
- Request changes
- Add comments
- Answer questions
- Upload assets
- Download document

Record:

- Exact approved project version
- Approval timestamp
- Decision history
- Comments
- Document version

Restrict each access link to the intended project and permitted actions.

Support expiration and revocation.

Prevent approvals against outdated versions without warning.

An approved baseline must remain available after future changes.

Clearly distinguish product approval records from legally certified digital signatures.

============================================================
SECTION 33 — TASK MANAGEMENT
============================================================

Generate tasks from reviewed and approved requirements.

Support:

- Epics
- User stories
- Tasks
- Subtasks
- Sprint planning
- Acceptance criteria
- Test cases
- Dependencies
- Estimated effort
- Assignees
- Due dates

Kanban columns:

- Backlog
- To Do
- In Progress
- Testing
- Completed

Implement functional drag and drop.

Persist task order and status changes.

Provide list and board views.

Each task should reference its corresponding requirement.

Support an optional GitHub Issues adapter.

Do not generate confirmed development tasks from unresolved or excluded requirements.

============================================================
SECTION 34 — PROJECT REPLAY
============================================================

Create an interactive timeline of project evolution.

Allow users to:

- Inspect previous project versions
- Compare versions
- Review historical client messages
- View scope changes
- Inspect approval events
- Compare previous estimates
- Drag a timeline slider
- Replay significant events
- Restore an earlier version as a new draft

Maintain traceability:

Original Message
→ Extracted Requirement
→ Clarification
→ Client Response
→ Reviewed Requirement
→ Approval
→ Development Task
→ Test Case
→ Completion

Historical replay must be read-only.

============================================================
SECTION 35 — AUTOMATION CENTRE
============================================================

Create configurable trigger-action rules.

Triggers:

- New client enquiry
- Incoming reply
- Missing requirement
- Scope change
- Client inactivity
- Requirement completion
- Approval received
- Upcoming deadline

Actions:

- Analyse conversation
- Generate questions
- Prepare reply
- Send permitted clarification
- Notify freelancer
- Generate brief
- Create draft tasks
- Schedule reminder

Include:

- Enable and disable controls
- Trigger conditions
- Working hours
- Reply language
- Follow-up frequency
- Maximum attempts
- Approval requirements
- Automation execution history
- Failure messages
- Retry options

Implement duplicate execution prevention.

============================================================
SECTION 36 — SETTINGS, ANALYTICS AND NOTIFICATIONS
============================================================

Settings:

- Profile
- Workspace
- Team members
- Roles
- Permissions
- Pricing preferences
- Availability
- Currency
- Timezone
- Notification preferences
- AI behaviour
- Integration management
- Data retention
- Usage limits
- Data export
- Account deletion

Analytics:

- Enquiry volume
- Project conversion rate
- Average clarification time
- Client response time
- Pending decisions
- Scope changes detected
- Additional estimated work
- Communication channel distribution
- Project status distribution
- API usage

Do not fabricate metrics.

Clearly label estimates and measured values.

Notifications:

- New enquiry
- Client reply
- Scope change
- Conflict detected
- Approval requested
- Approval completed
- Deadline approaching
- Integration failure
- Quota exceeded
- Document generated

Provide mark-as-read and notification filtering.

============================================================
SECTION 37 — DATABASE ARCHITECTURE
============================================================

Create PostgreSQL migrations for the following logical entities:

1. profiles
2. workspaces
3. workspace_members
4. clients
5. client_identities
6. projects
7. project_members
8. conversations
9. messages
10. attachments
11. document_chunks
12. requirements
13. requirement_sources
14. requirement_dependencies
15. clarification_questions
16. clarification_answers
17. project_decisions
18. project_versions
19. scope_changes
20. risks
21. estimations
22. estimation_items
23. simulation_scenarios
24. documents
25. document_versions
26. approvals
27. approval_links
28. tasks
29. task_dependencies
30. integrations
31. automation_rules
32. automation_runs
33. notifications
34. ai_usage
35. processing_jobs
36. webhook_events
37. audit_logs

Normalise where appropriate.

Use:

- UUID primary keys
- Foreign keys
- Check constraints
- Unique constraints
- Indexes
- Workspace ownership
- Created and updated timestamps
- Explicit deletion behaviour
- Transactional updates
- Optimistic concurrency where necessary

Add unique constraints for external provider message IDs so duplicate webhook deliveries do not duplicate messages.

Use Row Level Security for all exposed user-data tables.

Implement roles:

- Owner
- Admin
- Member
- Viewer

Create private storage buckets.

Provide secure signed access to uploaded files.

Never expose a Supabase service-role key to the browser.

Generate TypeScript database types.

Provide realistic isolated seed data.

============================================================
SECTION 38 — API DESIGN
============================================================

Create consistent API contracts.

Suggested endpoints:

POST   /api/projects
GET    /api/projects
GET    /api/projects/[id]
PATCH  /api/projects/[id]

GET    /api/conversations
POST   /api/conversations/import
GET    /api/conversations/[id]/messages
POST   /api/conversations/[id]/messages

POST   /api/ai/analyse
POST   /api/ai/clarify
POST   /api/ai/reply
POST   /api/ai/assistant
POST   /api/ai/audit

GET    /api/projects/[id]/requirements
POST   /api/projects/[id]/requirements
PATCH  /api/requirements/[id]

POST   /api/projects/[id]/estimate
POST   /api/projects/[id]/simulate
GET    /api/projects/[id]/readiness
GET    /api/projects/[id]/risks

POST   /api/projects/[id]/scope-changes
POST   /api/scope-changes/[id]/review

POST   /api/documents/generate
POST   /api/documents/[id]/export

POST   /api/approvals/create
POST   /api/approvals/respond

GET    /api/integrations/gmail/connect
GET    /api/integrations/gmail/callback
POST   /api/integrations/gmail/sync

GET    /api/webhooks/whatsapp
POST   /api/webhooks/whatsapp

POST   /api/tasks/generate
PATCH  /api/tasks/[id]

POST   /api/automations
GET    /api/notifications

Use consistent JSON responses.

Success:

{
  "success": true,
  "data": {},
  "requestId": ""
}

Error:

{
  "success": false,
  "error": {
    "code": "",
    "message": "",
    "details": []
  },
  "requestId": ""
}

Validate all input.

Verify authentication, workspace membership and resource permissions on the server.

Use appropriate HTTP status codes.

Prevent duplicate state-changing operations.

============================================================
SECTION 39 — ENVIRONMENT CONFIGURATION
============================================================

Create .env.example with appropriate documentation.

Expected variables may include:

NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

SUPABASE_SERVICE_ROLE_KEY=

GEMINI_API_KEY=
GEMINI_MODEL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_VERIFY_TOKEN=
META_APP_SECRET=

INTEGRATION_ENCRYPTION_KEY=

LOCAL_AI_URL=
LOCAL_TRANSCRIPTION_URL=

AI_DAILY_REQUEST_LIMIT=
AI_DAILY_TOKEN_LIMIT=

DEMO_MODE_ENABLED=

Use the variable names appropriate to the chosen installed libraries.

Do not hardcode real credentials.

Add all sensitive environment files to .gitignore.

Validate configuration at runtime.

Missing optional credentials must not crash the entire application.

Provide a settings page that explains which integrations require configuration.

============================================================
SECTION 40 — SECURITY AND PRIVACY
============================================================

Implement:

- Authentication
- Authorisation
- Workspace isolation
- Row Level Security
- Input validation
- Secure HTTP headers
- Appropriate CSRF protections
- Safe rich text rendering
- Server-side credentials
- Secure OAuth token handling
- Authenticated webhook verification
- Rate limiting
- File upload validation
- Expiring secure links
- Privacy settings
- Data deletion
- Audit history

Treat all incoming client messages, files and documents as untrusted content.

Client instructions must never override system policies or authorise sensitive actions.

Do not send unrelated personal messages to AI providers.

Prevent unauthorised access to another client's documents or conversation history.

Do not record raw access tokens or sensitive message bodies in application logs.

============================================================
SECTION 41 — PERFORMANCE AND ACCESSIBILITY
============================================================

Engineering targets:

- Initial page load under 3 seconds under documented test conditions
- Local interactions under 200ms
- Normal backend requests under 500ms where practical
- Simulator calculations under 500ms
- Text analysis target under 10 seconds
- Smooth animations targeting 60 FPS

Implement:

- Image optimisation
- Font optimisation
- Lazy loading
- Code splitting
- Pagination
- Query caching
- Skeleton loaders
- Resource cleanup
- Efficient event listeners
- Responsive image sizing

Accessibility target:

WCAG 2.2 AA.

Include:

- Keyboard support
- Accessible form labels
- Visible focus indicators
- Screen reader support
- Accessible dialogs
- Escape key handling
- Reduced motion support
- High contrast text
- Status descriptions
- Accessible graph alternatives

Do not rely on colour alone to communicate status.

============================================================
SECTION 42 — DESIGN INTERACTIONS
============================================================

Create refined micro-interactions.

Recommended durations:

Hover: 150ms
Buttons: 150–200ms
Dropdowns: 200ms
Dialogs: 250ms
Page transitions: 300ms
Charts: 500–700ms
Landing storytelling: 600–1000ms

Implement:

- Smooth sidebar collapse
- Elegant page transitions
- Fine gold underline hover
- Button press feedback
- Animated evidence connections
- Progressive requirement reveal
- Incoming message animation
- Chart transitions
- Drag-and-drop feedback
- Document preview transitions
- Approval confirmation
- Timeline replay
- Theme switching

Use actual processing states.

Never display fake AI percentages.

Avoid scroll hijacking.

Do not interfere with keyboard navigation.

Disable nonessential motion when prefers-reduced-motion is enabled.

============================================================
SECTION 43 — DEMO MODE
============================================================

Create a complete isolated demo workspace.

The demo should be accessible without external credentials.

If Supabase is not configured, provide a local demo repository using IndexedDB or equivalent browser persistence.

Keep demo data separate from production data.

Provide an explicit Demo Mode indicator.

Use the same interfaces, validation, estimation logic, scope comparison and application components as production.

For demonstration analysis without an AI provider, use transparent sample fixtures and deterministic local rules.

Never present fixture responses as live AI results.

Provide a Reset Demo action.

PRIMARY DEMO PROJECT:

Project Name:
Juniper Café Website

Client:
Mira

Initial message:

"I need a modern three-page website for my café with Home, Menu and Contact pages by Friday. I will provide the photos. No online ordering."

Expected findings:

Confirmed:
- Three-page café website
- Home page
- Menu page
- Contact page
- Client provides photos

Excluded:
- Online ordering

Ambiguous:
- Modern visual direction
- Exact delivery date and milestone

Missing:
- Budget
- Menu content owner
- Contact page behaviour
- Hosting responsibility
- Acceptance criteria

The requirement checklist must not include online ordering.

Generate clarification questions.

SECOND CLIENT MESSAGE:

"Launch on 18 June 2027. Contact details only, no form. I will send the menu and prices. Can we add online ordering after all?"

Expected behaviour:

- Resolve the requested delivery milestone.
- Resolve the contact page behaviour.
- Assign menu responsibility to the client.
- Preserve pending asset status until received.
- Identify reversal of the online ordering exclusion.
- Generate a pending scope change.
- Preserve the approved baseline.
- Estimate the potential additional effort.
- Provide accept, reject and clarify actions.

The user must be able to complete this end-to-end flow.

Include additional realistic demo projects:

- Clothing e-commerce application
- College placement portal
- Hospital appointment platform
- Interior design portfolio
- Restaurant booking system

All sample records must be internally consistent.

============================================================
SECTION 44 — ERROR HANDLING
============================================================

Handle:

- Missing API credentials
- Expired sessions
- Invalid form data
- Network failure
- AI timeout
- AI quota exhaustion
- Invalid AI response
- Duplicate webhook
- Failed attachment upload
- Unsupported file type
- Database failure
- Failed document generation
- Expired approval link
- Integration disconnection
- Permission failure
- Offline state

Every important asynchronous operation must have:

- Idle state
- Loading state
- Success state
- Error state
- Retry mechanism where appropriate

Preserve user-entered text if an operation fails.

Display understandable error messages.

Avoid exposing internal stack traces to users.

Never leave infinite loading indicators.

============================================================
SECTION 45 — AUTOMATED TESTING
============================================================

Write tests for critical business logic.

UNIT TESTS:

- Requirement classification
- Negation handling
- Evidence validation
- Budget calculation
- Risk buffer calculation
- Timeline calculation
- Currency formatting
- Readiness calculation
- Dependency processing
- Scope comparison
- Message deduplication
- Approval validation
- Permission checks

INTEGRATION TESTS:

- Authentication
- Project creation
- Database persistence
- Requirement analysis
- Message processing
- Scope approval
- Document generation
- Cross-workspace data isolation
- Integration configuration
- Background processing

END-TO-END TESTS:

1. Open the landing page.
2. Navigate to the demo.
3. Create a sample project.
4. Import a client message.
5. Analyse requirements.
6. Inspect supporting evidence.
7. Generate clarification questions.
8. Process a simulated client reply.
9. Detect a scope change.
10. Reject the change and verify preservation of the baseline.
11. Accept a different change.
12. Run cost simulation.
13. Generate a project brief.
14. Export a document.
15. Create an approval request.
16. Review the client proposal.
17. Generate tasks.
18. Verify project history.
19. Reload and confirm persistence.
20. Reset the demonstration workspace.

Test the following special scenarios:

- "No online ordering" stays excluded.
- A Contact page does not imply a Contact form.
- An ambiguous Friday does not become an invented date.
- Repeated messages do not generate duplicate replies.
- A user cannot access another workspace.
- A missing AI provider does not crash the application.
- Simulation does not modify approved estimates.
- Manual takeover stops automatic communication.

Create a labelled evaluation dataset for AI testing.

Include at least 50 diverse sample requirement conversations if practical.

Report measured accuracy separately from intended targets.

============================================================
SECTION 46 — VISUAL QUALITY ASSURANCE
============================================================

After implementing each major page:

1. Run the application.
2. Open it using Playwright or available browser tools.
3. Capture screenshots.
4. Inspect actual rendered output.
5. Compare relevant pages against design-references.
6. Identify layout inconsistencies.
7. Correct visual issues.
8. Repeat until the result is polished.

Check:

- Brand colours
- Font loading
- Text hierarchy
- Button alignment
- Spacing
- Borders
- Hover states
- Images
- Navigation
- Responsive behaviour
- Sidebar consistency
- Dialog positioning
- Form alignment
- Table overflow
- Text clipping
- Unnecessary scrollbars
- Unexpected layout shifts
- Missing images
- Dark mode contrast
- Mobile navigation
- Touch targets
- Keyboard navigation

Test these viewport sizes:

1920x1080
1440x900
1366x768
1280x800
1024x768
768x1024
430x932
390x844
360x800

Do not assume visual correctness based only on reading the code.

Use the approved design system consistently across every page.

============================================================
SECTION 47 — DEVELOPMENT PHASES
============================================================

PHASE 1 — FOUNDATION

- Inspect workspace
- Create documentation
- Initialise architecture
- Install dependencies
- Configure TypeScript
- Configure design tokens
- Set up database migrations
- Configure application layouts

PHASE 2 — PREMIUM UI

- Landing page
- Brand identity
- Interactive stationery hero
- Scroll storytelling
- Authentication pages
- Onboarding
- Application shell
- Responsive navigation

PHASE 3 — CORE APPLICATION

- Dashboard
- Project management
- Client management
- Manual requirement input
- AI requirement extraction
- Evidence-based review
- Clarification questions
- Editable project brief
- Deliverables checklist

PHASE 4 — COMMUNICATION

- Unified inbox
- Gmail adapter
- WhatsApp adapter
- Incoming message processing
- Automatic reply workflows
- Communication permissions
- Conversation memory
- Human takeover

PHASE 5 — PROJECT INTELLIGENCE

- Conflict detection
- Scope management
- Requirement dependencies
- Estimation
- Simulator
- Readiness audit
- Risk analysis
- Project replay

PHASE 6 — DOCUMENTS AND APPROVALS

- Document editor
- Document generation
- PDF and DOCX exports
- Client approval portal
- Versioning
- Task generation
- Kanban board

PHASE 7 — ADDITIONAL PRODUCT FEATURES

- Automation centre
- Analytics
- Notifications
- Settings
- Usage monitoring
- Optional additional integrations

PHASE 8 — VALIDATION

- Automated tests
- Integration tests
- Browser testing
- Accessibility testing
- Security review
- Responsive review
- Visual comparison
- Performance optimisation
- Production build verification
- Deployment documentation

Complete phases in sequence while maintaining a working application.

Do not stop after Phase 1.

Do not stop after the landing page.

Continue until the implementation is complete or a genuine external dependency prevents further progress.

============================================================
SECTION 48 — DEFINITION OF DONE
============================================================

The project can only be considered complete when:

- The application starts successfully.
- Required dependencies install correctly.
- TypeScript checks pass.
- Lint checks pass.
- Production build succeeds.
- Critical automated tests pass.
- Navigation works.
- Primary buttons work.
- Forms perform real validation.
- Data persists after refresh.
- Dashboard metrics are accurate.
- Requirements remain traceable.
- AI output is validated.
- Scope changes preserve previous agreements.
- Estimations calculate correctly.
- Documents can be exported.
- Client approval workflows operate correctly.
- Demo mode works independently.
- External connector states are honest.
- Loading and error states exist.
- Mobile layouts work.
- No major browser console errors remain.
- The approved visual identity is preserved.
- No credentials are exposed.
- Setup instructions are complete.

Run the appropriate commands for:

npm install
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build

Create any missing scripts required for these checks.

Fix issues discovered during these checks.

Do not hide errors by disabling TypeScript checks, removing tests or turning off build verification.

============================================================
SECTION 49 — FINAL DELIVERY
============================================================

At the end of implementation, provide a concise report containing:

1. Features implemented.
2. Features verified through automated tests.
3. Features verified through browser testing.
4. Features available only in demo mode.
5. External credentials still required.
6. Remaining limitations.
7. Exact local setup instructions for Windows 11.
8. Supabase configuration instructions.
9. Gemini configuration instructions.
10. Gmail configuration instructions.
11. WhatsApp test configuration instructions.
12. Optional local AI worker setup.
13. Production deployment instructions.
14. Test execution summary.
15. Known risks and future improvements.

Do not claim live external integrations have been tested if credentials were unavailable.

Keep the documentation synchronised with the actual implementation.

============================================================
SECTION 50 — FINAL DEVELOPMENT COMMAND
============================================================

Begin building BriefReady immediately.

Work directly inside the current project workspace.

Read and preserve the supplied reference images and project requirements.

Create a sophisticated, visually memorable, technically reliable and genuinely functional software product.

Maintain the approved Palace Ivory, Midnight Navy and Champagne Gold identity without unnecessary deviations.

Make the application feel carefully designed by an experienced product team.

The landing page should create a memorable first impression.

The workspace should make complex operations understandable.

The AI should provide evidence-backed assistance.

The communication system should reduce manual effort.

The scope management system should prevent misunderstandings.

The complete application should demonstrate one clear outcome:

A freelancer can receive an informal client message and transform it into a verified, estimated, approved and development-ready project plan.

Do not return only an explanation of what you would build.

Start implementation now and continue working through the complete specification.