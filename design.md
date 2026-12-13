# CalculixHub design system

Locked on 2026-12-07. This is the one system every screen of the product stands on:
the landing page, the sign-in screens, the placement test and the workspace. A new
screen joins it; it does not start another. Change a rule here first, then in the code.

## The idea

**Paper for pages, slate for the one instrument, and a single amber mark for "you are here".**

- A page is warm paper with blue-black ink on it. It is calm, and it is read.
- At most one thing on a page is *slate*: a dark surface that shows the learner's own
  record or something live (the ladder of levels, the next match, the standing, the plan
  they are on). Slate is dark in both themes.
- Amber appears once per view and always means the same thing: this is you, this is
  where you are, this is the step you chose. It is never decoration.

The audience is a student. Screens say what they are in plain words. No model jargon,
no decorative formulas, no invented numbers.

## Genre and structure

- **Genre**: modern-minimal. Tone: plain, candid, precise, calm.
- **Marketing (the landing page)**: Workbench. One sentence that says what the product is,
  beside the product at a glance (a real problem to answer and the ladder of four levels);
  then the four contests, the four things an account is for (a card each, with a picture
  drawn in code), and how it works with the placement running. A floating pill for
  navigation, a closing statement for a footer.
- **On the way in (sign-in, placement test)**: one task per screen. A form or a question on
  paper, the instrument on slate beside it (below it on a phone).
- **App (the workspace)**: desk, sheet and cards. A page opens with one heading, carries at
  most one slate instrument, then its controls, then its content.

Pages in the same family share the family's shape. They vary in what the instrument is and
in what the content needs, never in type, colour or the voice of their controls.

## Where the tokens live

| Scope | Selector | File | Names |
| --- | --- | --- | --- |
| Landing, sign-in, placement test | `.lx`, `.cq-auth`, `.lv` | `tokens.css` (project root) | `--color-*`, `--font-*`, `--text-*`, `--space-*`, `--radius-*`, `--ease-*`, `--dur-*` |
| Product palette (both themes) | `:root`, `:root[data-theme='dark']` | `src/styles/refresh.css` | `--sf*`, `--ct*`, `--ln*`, `--ac*` |
| Workspace shell | `:root` (layout only on `.ws`) | `src/styles/shell.css` | `--ws-*` |
| Meaning (right, careful, wrong) | `:root` | `src/styles/tokens.css` | `--st-positive`, `--st-caution`, `--st-critical`, `--pf` |
| One screen | the screen's root class | that screen's stylesheet | `--se-*` Settings, `--pl-*` Plan, `--pf-*` Profile, `--ls-*`/`--lr-*` Learn, `--al-*` Arena, `--lb-*` Leaderboard, `--xa-*` Archive, `--dh-*` Home, `--cm-*` Community, `--ib-*` Inbox, `--tu-*` Tutor, `--tk-*` the tutor's key steps, `--scratch-*` Scratch paper |

Rules:

- A colour, a font family, an easing or a shadow colour is written once, as a token, and
  read by name everywhere else. The only raw values outside a token block are `#000`
  inside masks and the fallback inside a `var()`.
- A screen's own tokens point at the shared ones (`--se-brass: var(--ws-mark, #e6bd73)`).
  A screen invents a value only for something no other screen has.
- The `--ws-*` colours sit on `:root`, not on the shell, because the tutor button, the
  badge toast and the dialogs float beside the shell and read the same ones.
- `tokens.css` at the root is append-only: add a token with a comment saying what it was
  added for; never repurpose one.
- The theme is the resolved theme on `<html data-theme>`, set before first paint by the
  boot script in `index.html` and owned by `src/lib/theme.ts`. Nothing reads
  `prefers-color-scheme` on its own.

## Surfaces

Three papers, and every paper surface is one of them.

| Step | Token | Light | Dark | Used for |
| --- | --- | --- | --- | --- |
| Desk | `--ws-desk` | `#efece4` | `#141d22` | Behind the sheet; the sidebar sits straight on it |
| Sheet | `--sf` | `#f7f5ef` | `#1b272d` | The page |
| Card | `--sf-raised` | `#fdfcf7` | `#22333b` | Cards, toolbars, fields that are raised |
| Well | `--sf-sunken` | `#eeede7` | `#182329` | Tracks, segment grooves, quiet insets |

Lines are `--ln` (default), `--ln-faint` (inside a card) and `--ln-strong` (a control's edge).
The first frame painted by `index.html` repeats the desk and sheet colours and the
sidebar's width; change them in both places.

Slate is one family, shared by every instrument:

`--ws-slate` `#0f1d23` (night `#0b161b`) · `--ws-slate-hi` `#1b3039` (night `#15262e`) ·
`--ws-slate-ink` `#f1ece2` · `--ws-slate-muted` · `--ws-slate-faint` · `--ws-slate-line` ·
`--ws-slate-line-strong` · `--ws-slate-veil` · `--ws-slate-shade` · `--ws-slate-drop`.

On the landing page the same surface is `--color-slate*`; a stretch of slate re-points the
paper tokens at their slate counterparts, so parts work on either surface with one set of rules.

**One slate thing per page.** If a second dark card seems needed, the page has two
subjects; make the second one paper.

## Ink

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--ct` | `#293d46` | `#eeeae0` | Headings, body, figures |
| `--ct-muted` | `#4c5b61` | `#b5c0c0` | Supporting sentences |
| `--ct-subtle` | `#5e6a6d` | `#9eaeae` | Labels, counts, placeholders |
| `--ct-rail` | `#56656a` | `#a4b4b5` | The sidebar's resting labels |

**Contrast floor.** Every word reads at 4.5:1 or better on the surface it is on (3:1 for
text of 24px, or 18.66px bold). The two quieter inks are set so that the quietest still
passes on the page, a card, a well and the desk. Do not lighten them, and do not fade
text with `opacity`; pick the next ink down instead.

## Colour with a meaning

**Slate-blue, `--ac`** (`#426c7b`, night `#afcbd3`) is the working colour: links
(`--ac-text`), the focus ring on paper, the edge of a field that is being typed in, the
selected state of a chip. It never fills a primary button.

**Amber** is three tokens, because marks and words need different depths:

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--ws-brass` | `#a8742a` | `#e6bd73` | Marks, icons and edges on paper |
| `--ws-brass-ink` | `#8f6120` | `#e6bd73` | Words on paper that have to be read |
| `--ws-mark` | `#e6bd73` | `#e6bd73` | The same mark on slate |

On the landing page it is `--color-signal` (paper) and `--color-slate-signal` (slate).
Amber marks the learner's level on the ladder, their row on the board, the current step,
the option they chose, an earned badge. It is flat (no gradient, no glow), and a view
carries it once.

**Status lights** say one thing each and are not used for anything else:
`--ws-live` (a match is on; words use `--ws-live-ink`), `--ws-wait` (something is
pending), `--ws-ok` (all is well), `--ws-alert` with `--ws-on-alert` (something needs
you), `--ws-bad` with `--ws-on-bad` (something went wrong, and the fill of an action that
cannot be undone, which appears only inside its confirmation). Right and wrong answers
use `--st-positive` and `--st-critical`.

Topic hues (`--cx-hue`, `--hu-*`) colour a dot or a thin edge that names a topic. Words in
a topic colour are mixed toward ink until they pass the floor.

## Type

- **Geist** for everything that is read or pressed. **Geist Mono** for figures, timers,
  counts and the small uppercase labels. Both are self-hosted (`@fontsource-variable`,
  `src/styles/fonts.css`); Geist is preloaded.
- **Newsreader** only where mathematics is set in running text, and for the Archive's
  paper titles. **Caveat** only for a handwritten margin note. Neither is used for a
  page heading.
- Headings are roman, always. Emphasis inside a heading is a pencil stroke drawn under
  the phrase (`.pg-title em`), never italic and never a second face.
- Workspace page title: Geist 560, `clamp(30px, 3.3vw, 44px)`, line-height 1.05,
  tracking `-.042em`, balanced. Section title: Geist 560, `clamp(20px, 2vw, 24px)`.
  Body 14.5 to 15.5px at 1.6. Nothing that is read is smaller than 12px.
- Landing scale: `--text-poster`, `--text-display`, `--text-heading`, `--text-title`,
  `--text-lede`, `--text-body`, `--text-small`, `--text-micro`, `--text-figure`,
  `--text-question`.
- Figures that change (clocks, scores, counts) use `font-variant-numeric: tabular-nums`.

## Layout

- **The shell** (`src/components/WorkspaceShell.tsx`, `src/styles/shell.css`): the desk,
  a sidebar on it (264px, or folded to 68px), and the sheet with one rounded corner
  carrying the top bar (56px) and the page. Below 768px the sidebar becomes a drawer over
  the page, and a bar at the foot of the window carries the four main places and the way
  to the rest.
- **How a page opens.** `PageHead` (`src/components/surface/PageHead.tsx`): one `<h1>`,
  one or two sentences on what the page is for, and at most one thing beside it (a tally
  or the page's main action). No label above the title; the top bar already says where
  you are. The pages whose subject is itself the heading keep their own first line and
  still carry exactly one `<h1>`: Home (the stage), a question being solved, Profile (the
  person), Inbox, Community.
- **What follows**, in this order: the one instrument if the page has one, then the
  controls that filter (`.pg-toolbar`), then the content. The first screen answers "what
  is this and what do I do next" without scrolling.
- Shared pieces live in `src/styles/page.css` as `pg-*`: heading, tally, section head,
  toolbar, search, segment, chip, button, empty state. Use them before writing a new one.
- Landing, sign-in and placement are laid out for the narrowest window first and open up
  at 23rem, 40rem and 60rem (the landing page once more at 68rem). On a phone the
  placement test keeps its two buttons at the foot of the window.
- Every screen holds at 320, 375, 414 and 768px with no sideways scroll. Image and
  content tracks are `minmax(0, 1fr)`. Text that is pressed stays on one line.

## Controls

| Control | On paper | On slate |
| --- | --- | --- |
| Primary (one per view) | Ink: `background: var(--ct); color: var(--sf)`; hover mixes 12% of `--ac` into the ink | Paper: slate-ink background, slate text |
| Quiet | Card background, `--ln-strong` edge | Glass: `--ws-slate-veil` with a `--ws-slate-line-strong` edge |
| Destructive | `--ws-bad` fill, in a confirmation only | the same |

- Height 40px for a mouse, 44px under a finger. Radius 11px for buttons and fields, 999px
  for chips, 18 to 22px for cards.
- **Chip** (`.pg-chip`): a filter that can be on or off. On is a tint of its hue with an
  ink label, not a filled pill. **Segment** (`.pg-segment`): a choice of one; the chosen
  cell is a raised card in a sunken groove.
- **Field**: a `--ln` edge that turns `--ac` with a soft ring on focus. The label sits
  above it. An error is said in words next to the field.
- **Empty state** (`.pg-empty`): a dashed frame, one sentence on what will be here and
  one action that puts something here.
- No coloured stripe down the side of a callout. A notice is a card with an icon and a
  sentence.
- Every control has all of its states written: rest, hover, focus-visible, pressed,
  disabled, busy, error, done.

## Interaction

- **Hover** rules sit inside `@media (hover: hover) and (pointer: fine)`. A finger never
  triggers one. Anything a hover reveals (a row's menu, a hint) is shown outright under
  `@media (hover: none)`.
- **Tap targets** are at least 44 by 44px on a coarse pointer, in the frame, the tutor and
  the scratch paper as much as on a page. When the drawn control must stay small, it keeps
  its size and an `::after` with a negative `inset` takes the tap. A keyboard hint
  (`Ctrl K`) is not shown to a finger.
- **Focus** is always visible: a 2px ring offset from the control, slate-blue (`--ac`) on
  paper and the amber mark (`--ws-mark`) on slate, where blue would not show. Home's stage
  takes the same amber mark; the Exam Archive's sky and its paper covers take that page's
  star gold. On paper the ring is never amber, so "focused" is never taken for "chosen". A
  field shows focus on its own edge instead (`--ac` with a soft ring), and the input inside
  it draws no second ring. Never `outline: none` without a replacement.
- **Press**: `transform: scale(.97)` on `:active` (chips `.96`), 100 to 160ms.
- Tooltips wait .35s before they show, so sweeping the pointer does not light up a row.

## Motion

- Animate `transform` and `opacity` (and `clip-path` on the landing page). Never layout
  properties. Colour may transition.
- Easings are named tokens: `--ws-ease` in the workspace, `--ease-out`, `--ease-in-out`
  and `--ease-in` on the landing page. Things arrive with ease-out. Nothing enters from
  `scale(0)`; start at `.6` or above together with opacity.
- Workspace motion stays under 300ms and never plays on a keyboard action or anything
  used many times a minute (the command palette, switching pages, typing an answer).
- A loop is allowed only while work is in progress (a busy button, a live dot, a demo
  replaying) and ends with it.
- `prefers-reduced-motion: reduce` turns every animation off and the screen stands in its
  finished state.
- **The landing page is the exception, on purpose and at the owner's request**: it moves
  more than the rest (the headline's lines, the rule that draws under it, the amber marker
  that follows the visitor down the page, sections that rise as they are reached). The
  same rules above still hold there, and its durations are tokens (`--dur-*`).

## Named exceptions

These are deliberate. Do not "fix" them, and do not copy them elsewhere.

1. **Home's stage** uses three stops of its own (`--dh-night-top`, `-mid`, `-bottom`)
   rather than the two-stop slate: it is the largest dark surface in the product and
   needs the extra step to keep depth.
2. **The Exam Archive** keeps a night-blue sky (`--xa-sky-*`) instead of slate, with a
   star colour per contest. It is the one place with its own atmosphere, because it is a
   library to wander in, not a record of the learner.
3. **Leaderboard metals** (`.lb-gold`, `.lb-silver`, `.lb-bronze`) are their own small
   token set; gold's word colour is the amber ink.
4. **Admin screens and the two device prototypes** (`admin.css`, `arena-admin.css`,
   `iphone-prototype.css`, `macbook-prototype.css`) are outside this system.

## What every page shares, and where pages may differ

Shared, always: the wordmark; Geist and Geist Mono; the three papers and the one slate;
amber's meaning; the ink primary and the shape of controls; the way a page opens; the
contrast floor, the hover gate, the tap size and the motion rules.

May differ: what the instrument is (a ladder, a countdown, a standing, a plan); how the
content below it is laid out; the screen's own illustrations when they draw the learner's
data. Only the landing page may use enrichment that is not data, and only code-drawn.

## Voice

- Sentence case. A heading says what the page is; a button says what happens when it is
  pressed ("Start the test", "Find it on the board").
- Numbers come from the learner's own record or the server. When there is nothing yet,
  the screen says so and offers the first step. Never a made-up figure, name or quote.
- An error says what went wrong and what to do next, and never blames the reader.

## Adding or changing a screen

1. Open with `PageHead` and one `<h1>`.
2. Build from `pg-*` and the shared tokens. Add screen tokens only for what is new, and
   point them at shared ones.
3. At most one slate surface, and amber once.
4. Write every state of every control, the empty state, the loading state and the error.
5. Check at 320, 375, 414, 768 and 1440px, in both themes, with reduced motion on:
   no sideways scroll, no pressed text on two lines, targets of 44px under a finger,
   every word at 4.5:1.
6. Presentation only. A redesign never changes what is stored, sent or fetched: props,
   handlers, storage keys and everything under `src/services`, `src/domain`,
   `src/context`, `src/platform`, `src/hooks`, `server`, `api`, `shared` and `supabase`
   stay as they are.

## Exports

The tokens are not copied here, so they cannot drift from the code. The canonical values
are the token blocks named under "Where the tokens live": `tokens.css` at the project root
for the landing family, `src/styles/refresh.css` for the product palette and
`src/styles/shell.css` for the workspace.
