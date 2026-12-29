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
