# Editing the site

What each page holds, where its copy lives and how it is checked, the
brand on the site, the services on other hosts, the legal pages, the pilot
form and the plans. Moved from the README, which keeps what does not age fast.

## Pages

| Page | What it holds |
|---|---|
| `/` | Nine bands: the hero that names the visitor's pain, with the role switch; where it hurts first (a failed CI and its example output); the problem; four films, each named by its problem; six solutions that work today; Fistron on Fistron; the two pillars with the principle and Fistron Sovereign in a line; our purpose with the vision and the mission; two ways in, the Pilot form beside the Startup Pilot |
| `/solutions/` and `/solutions/<id>/` | Every solution as a card, and a page each (`solutions.yaml`), with the questions Fistron answers. A switch above the cards leaves only the solutions available now |
| `/solutions/profiles/<profile>/` | A work profile's page for the person deciding: its question with the Pilot and its first film, a Monday without and with Fistron, the solutions behind its films, the films, the band that pairs the engineer's and the manager's view, and the profile's menu in Fistron |
| `/pricing/` | The signpost "Which one is yours?" (`pricing-chooser.yaml`), the two ways in, the plans and what they compare |
| `/why-fistron/` | How Fistron differs in detail, why now, Fistron on Fistron, starting with one project |
| `/platform/` | How it works, CI platforms, integrations, deployment |
| `/roadmap/` | The roadmap (`roadmap.yaml`) |
| `/partners/` | Platform partners |
| `/legal/` and `/legal/<id>/` | Who runs the site and sells Fistron, and the legal pages: privacy, terms and licence, refunds |
| `/contact/` | The contact form with a purpose (`contact-purposes.yaml`) |

The Pilot form lives on the homepage (`/#trial`, its card `/#pilot`, the Startup Pilot beside it `/#startup-pilot`); every other page ends with a band that links to it, or to the contact form (`/contact/?purpose=<id>`). How Fistron differs, how it works and where it stands left the homepage on 2026-12-23 for `/why-fistron/`, `/platform/` and `/roadmap/`; a link with a former band's fragment (`/#how`) is led there by the homepage's script.

## Editing content

All homepage copy is in `src/content/en/` and can be changed without
touching layout:

| File | Content |
|---|---|
| `sections.yaml` | Headings and short copy for every section, keyed by section |
| `problems.yaml` | The homepage's problems, shown in file order: four in a row, two by two or in one column. A problem may carry a `link` (label and path) to the solution that answers it |
| `steps.yaml`, `trust.yaml`, `governance.yaml`, `deployment.yaml`, `audiences.yaml`, `roadmap.yaml` | Section lists, shown in file order |
| `signals.yaml` | Market signals in the "Why now" section: third-party survey figures exactly as published, with source, link and date. Re-verify before going public |
| `partner-models.yaml` | The two platform partner models (marketplace add-on, own brand) in the partners section; Fistron ADR 0064 |
| `hero-roles.yaml` | The hero's role switch: four work profiles (an item's `id` is the profile), each with its button's label, three lines of what Fistron does for it, Fištrónek's pose and line, and the link to its page. The profile's name, question and status come from `engineeringProfiles` in `sections.yaml` |
| `profile-pages.yaml` | What each work profile's page says to the person deciding: who it is for, the cards' heading, Fištrónek's pose and line, a Monday without and with Fistron (`before`, `after`: an illustration, never a measurement; a line about what is not available yet names it with `{status:<id>}`), and the profile it pairs with |
| `pricing-chooser.yaml` | The signpost on `/pricing/`: who is asking and the card that answers; an item's `id` is the card's anchor (a plan's or a programme's id; the Pilot's is `pilot`) |
| `solutions.yaml` | The solutions: a card on `/solutions/` and on the work profiles' pages (its one line is `card`, at most 18 words; `short` stays for the solution's own page), six of them on the homepage (`home`: its order there, who it is for, a title and a line; only a solution available now), and a page of each at `/solutions/<id>/` (the problem, what you get, where it stands, the questions it answers by id from `questions.yaml`, the homepage sections shown with it). A solution may have a `plan`: stages with what each involves, needs and waits for and what tells it worked (Shift Left's, from Fistron's `src/fistron/shift_left`). Source: Fistron's `value-proposition.md`; each names its `capability` |
| `differentiators.yaml` | How Fistron differs from categories of alternatives (never named products), on the homepage and on `/why-fistron/` |
| `engagement.yaml`, `included.yaml`, `guarantees.yaml` | How an engagement runs, what every subscription includes besides the software, and what the offer commits to (offer section, "What we deliver"); no prices |
| `outcomes.yaml`, `messages.yaml` | The quality, schedule and cost baselines and what each audience gets (outcomes section, in development as a whole) |
| `questions.yaml`, `integrations.yaml` | Lists, each item naming its `capability` |
| `capabilities.yaml` | **Each capability's one status**: `available`, `in-development` or `planned` (below, "Statuses") |
| `platforms.yaml` | CI platforms, local logo names, exact support scope and featured candidates |
| `dogfood.yaml`, `dogfood-stats.yaml` | What runs on Fistron's own repositories, and figures measured on its own suite. Figures stay exactly as measured (source and date in the file); change value and text together |
| `ci-output.txt`, `evidence-item.txt` | Example CLI output and evidence item (shortened from a synthetic example case) |

The schemas in `src/content.config.ts` validate every file at build time: a
missing field or a typo in a status fails the build with a message.

### Statuses

The founder's decisions of 2026-11-30: one status for each capability, the
same three words on every page. `src/content/en/capabilities.yaml` holds it,
`id: status`:

| Status | Shown as | When |
|---|---|---|
| `available` | Available now (green, Fištrónek with his coffee) | It works today for a customer, also while it is still being validated: the text says that ("being validated", "in shadow mode"), never the badge |
| `in-development` | In development (Fištrónek at work) | Being built |
| `planned` | Planned (no crow) | Decided, not being built yet |

Every other file names the capability, never a status: an item has
`capability: <id>` and gets its `status` when the file is read
(`src/lib/capabilities.mjs`); a section's badge is `<StatusBadge
capability="<id>" />`; a text marks one with `{status:<id>}`, written out as
"(in development)" or "(planned)" and as nothing once it is available. A
change of status is one line in `capabilities.yaml`, and every page that
names the capability follows: the homepage's badges and status summary, the
solutions, the questions, the roadmap's stages and milestones, the
integrations and platforms, the models on /pricing/ and the plans' lines.

`scripts/check-status.mjs` (part of `npm run check`) fails on a status
written anywhere else (a `status`, `state` or `support` in a content file, a
"(in development)" typed in a text, a badge's status outside a legend), on an
id `capabilities.yaml` does not have, on one there that nothing names, and on
a stage number (V7.6) in a text: the roadmap's stages are named by what they
do, as the reader knows them.

### Product documentation baseline

Homepage copy was reconciled with the Fistron documentation on 2026-10-10,
and the roadmap on 2026-10-11 with ADR 0054 (user interface and setup as
V4 before general availability; test authoring after it as V5):
README, `docs/design/roadmap.md` (milestone status, dogfooding steps),
`docs/github.md`, `docs/ci-job.md`, `docs/baseline.md`, `docs/selection.md`
and ADRs 0047, 0048 and 0051–0053, after the earlier reconciliation with
`go-to-market.md`, `business-model.md`, `use-cases/measurable-quality.md`
and `docs/experiments.md` (2026-10-07). On 2026-10-15 the copy followed the
offer of `docs/design/value-proposition.md` and ADR 0061 (delivered solutions
with a stamp, compliance in the tool as V4.5, a time-limited pilot instead
of a free licence, no open-source edition for now): the offer section, the
compliance items in governance, four use-case questions, the security and
compliance audience, V4.5 in the roadmap, and the open-source link removed
from the navigation and footer. On 2026-10-16 the roadmap, the questions,
the integrations and the velocity copy were synced with the Fistron
repository's head (`docs/design/roadmap.md`: V3.2b and V3.3 done, V4b on
staging, V4.5a in development; ADRs 0063 and 0065–0068), and the offer
gained what every subscription includes (ADR 0068). On 2026-10-17 the hero,
the page title and the footer follow the positioning in
`docs/design/go-to-market.md`: the category "the end-to-end autonomous
assurance platform" is the headline and the page title, the motto
"Assured, not assumed." stands above it; the three-beat slogan was the supporting line in the
hero until 2026-10-25, when it was removed. On 2026-10-18 the roadmap, the questions,
the hero note and the offer note were synced with the Fistron head (V4.5,
V4.6 and V6a implemented and being validated, V7a in development, V5 after
general availability; ADRs 0069–0073). On 2026-10-21 Distributed
Continuous Verification (ADR 0075, V7.5) was added to the roadmap, the
audiences and the questions. On 2026-10-23 the roadmap and its intro
followed ADRs 0082 and 0083: authoring new tests (V5) in development and
before general availability, and the guide on every page (V4.6c) in
development and a condition of it. The same day the stages were synced
with reality: V3.5 (the suite map) added, V4b implemented and in
production for its first pilot, V7a implemented and being validated, V5
the current stage and shown before V6. On 2026-10-25 the site became a
homepage with pages: the solutions from `value-proposition.md` (each with
its page and its honest state), how Fistron differs from categories of
alternatives (never named products), the platform, the roadmap and the
partners on pages of their own, and the hero's grid of offerings replaced
by the solutions. The state followed the Fistron head: V4.6c implemented,
V6b and V7b decided (ADRs 0091, 0092), V7.5a in development with its kit,
runners, attestation signed by the participant's installation (ADR 0093)
and sharing implemented. On 2026-10-28 Migration
Assurance (Fistron ADR 0107) became a solution with its question, the
named architect installs and sets Fistron up (ADR 0068 point 2 as
amended), a question for deadline pressure joined the end-to-end
solution, and app.fistron.io and docs.fistron.io became live links. On 2026-10-29 the
homepage gained the Fistroneer (the named quality engineer every
subscription includes, 10 or 40 person-days a year) and Fistron Sovereign
(the rules and Fistron's own planned models, ADR 0102), and /pricing/ shows
the tiers (Pilot, Subscription from EUR 100,000 a year, Subscription Plus
on request) with the programmes and services; `fistroneer.yaml`,
`sovereign.yaml`, `pricing.yaml` and `pricing-extras.yaml` hold them. On 2026-10-31 the roadmap, the solutions, the questions,
the hero and the platforms were synced with the Fistron head: the Fast
Feedback Loop (V3.7, ADR 0119) implemented and being validated, a condition
of GA, and the current stage; tests in the customer's tools (V5b) and the
release gate (V7.5c) implemented; the verification log of a release (V7.8,
ADR 0117) added; Jenkins read-only (ADR 0074) with the tiers' change of a
declarative Jenkinsfile. Later that day the sovereignty solution gained the
data-flow ledger of every run and the policy that refuses a contact before
it is made (Fistron ADR 0121).

V1 functionality is implemented, with broader real-case validation ongoing.
V2.1 change assessment, V2.2 test plans, V2.3 extension points and the V2.4
delivery baseline are available in an early form, with human review and
further validation required. V3 (coverage gaps, the Suite Health audit with
mutation results, the evidence gate for AI-written changes and velocity in
the baseline) is implemented, with pilots on real pull requests continuing.
Evidence selection (V2.5), flaky quarantine (V1.5) and the Suite Health
audit run in shadow mode on Fistron's own repositories: they record what
they would do, nothing is skipped, quarantined or removed. The local
interface and setup (V4a) are released and being validated; the control
plane (V4b) is in production for its first pilot. Compliance in the tool
(V4.5), Fištrónek with measurable outcomes (V4.6), the Fast Feedback Loop
(V3.7), test authoring (V5), predictive quality (V6, the change risk in
shadow mode), the closed loop on existing tests (V7), Distributed Continuous
Verification (V7.5), Migration Assurance (V7.7) and the verification log
(V7.8) are implemented and being validated; Fistron Sovereign LLM (V7.6) is
in development. Enforcement and commercial packaging remain
planned. The proposed edition split is not a released offer or final
licence commitment.

### Status: available or in development

Every capability the site shows is either `available` (filled green checkbox,
"Available now") or `in-development` (empty checkbox, "In development"). Mark
something `available` only when it works in the Fistron repository today.
When a capability ships, change its `status` in `questions.yaml` or
`integrations.yaml`. Sections that are in development as a whole (outcomes, governance,
control-plane deployment options) say so in their component or copy.

Roadmap stages use the same checkboxes through `status` in `roadmap.yaml`:
`implemented` (filled green checkbox, green label), `in-development` (empty
checkbox) and `planned` (the default, no checkbox). Green means done; the
current stage is highlighted in indigo.

### CI platform support and logos

`platforms.yaml` distinguishes `available` (native adapter), `limited`
(a specific working subset) and `candidate` (no native adapter yet).
The displayed label and detail must describe the actual scope. GitLab CI
and GitHub Actions have native adapters (re-running a failed job works on
GitLab only); Jenkins supports supplied console logs only.
Candidate cards do not promise delivery dates. Generic artifact ingestion
is described separately from automatic collection or job execution.

Four featured platforms are visible by default; the other candidates are
in a native HTML disclosure. Logos are local SVGs in `public/platforms/`.
Source commits, hashes, brand metadata and licence copies are kept there;
no third-party asset requests or icon dependency are added. Azure DevOps,
AWS and Google Cloud marks identify the platform family named on the card.
The platform marks do not imply vendor endorsement or partnership.

### Sections and layout

`src/pages/index.astro` lists the homepage sections in order; each is a
component in `src/sections/`. Shared building blocks are in
`src/components/` (`Section` for a full-width band with its tone and contour
lines, `SectionHeading`, `StatusBadge`, `CheckIcon`, `Wordmark`, `Contours`).
Names, URLs and navigation are in `src/config/site.ts`.

The Solutions menu opens on the profile of the page you are reading,
or Development Engineer elsewhere. **By topic** keeps the solution groups.
**By profile** and the seven profile pages share
`src/lib/profile-menus.json`. Generate this file only from the trusted
Fistron checkout for the release you are describing. The script runs its
menu code. From the website root, run
`node scripts/sync-profile-menus.mjs ../Fistron/ui/src --check` to compare.
Omit `--check` to update, review the diff, then run `npm run check`.
Keep descriptions and film links in `src/lib/profile-tasks.mjs`.

Check the header on a wide and narrow screen. Follow Solutions →
Development Engineer → Control and changes → Daily CI review. The page
should scroll to the description. Switch to On my laptop in the header
and open Setup and settings → Model endpoints. Check that the local
menu opens even from a shared project page. A profile changes which
functions you see first. It cannot grant permissions or a licence.

### Languages

English only. `astro.config.mjs` has i18n configured with `en` as the default
locale and content lives under `src/content/en/`, so a translation adds a
locale there and a sibling content folder.

## Brand

| Token | Value | Use |
|---|---|---|
| Indigo | `#24305E` | Primary: wordmark, headings, buttons |
| Night | `#1A2347` | Dark sections, footer |
| Leaf | `#3FA66B` | Accent: the checkbox, success, "Available now" |
| Leaf text | `#2B7A4B` | Leaf as text on light backgrounds (contrast) |
| Leaf light | `#6CCB8F` | Leaf on dark backgrounds |
| Paper | `#F5F6F9` | Light-grey sections |

All tokens are in `src/styles/tokens.css`; components use only those.

### Light and dark theme

The site has a light and a dark theme. The switch in the header cycles
System, Light and Dark; "System" (the default) follows the operating system.
The choice is kept in the visitor's browser only (`localStorage`
`fistron.theme`, the same key as Fistron's local UI), and a small inline
script in `BaseLayout.astro` applies it before the page paints.

- Components use role tokens (`--surface-page`, `--surface-card`,
  `--color-heading`, `--btn-bg`, ...) rather than literal colours, so a
  colour that changes with the theme is changed in `tokens.css` only.
- The dark values are written twice in `tokens.css`: for an explicit choice
  (`:root[data-theme="dark"]`) and for "System" on a dark operating system
  (`@media (prefers-color-scheme: dark)`). `npm run check` fails if the two
  differ (`scripts/check-theme-tokens.mjs`).
- Dark bands (CI, demo, footer) look the same in both themes.
- Vendor logos sit on a white tile in the dark theme, because they are drawn
  for light backgrounds.
- In the dark theme Fištrónek works nights: his outline turns light
  (`--crow-outline`, `--crow-leg`) and he wears a headlamp.

- **Brand files** come from the brand repository (`fistron-io/brand`), copied
  unchanged with their names, so an update is a plain copy: `public/favicon.svg`,
  `favicon-32.png`, `apple-touch-icon.png` and `public/brand/` from its
  `logo/`; `src/brand/mascot/` and `src/brand/status/` from its `mascot/`
  and `status/`. `src/lib/brand-svg.mjs` inlines them: the ids unique on the
  page, the animation classes scoped (BaseLayout adds them once).
  `public/_redirects` keeps the old addresses of the F mark
  (`/brand/logo-mark*.svg`) working.
- **Wordmark:** "Fistron" with the brand checkbox above the "s", its bottom
  edge level with the bottom of the dot on the "i". Used
  in the header and footer (`Wordmark.astro`). In running text, write the
  name as plain "Fistron".
- **Logo mark:** Fištrónek's head in one colour holding the green checkbox.
  Used where space is small or the mark stands alone: favicon, app icon,
  avatars. Files in `public/brand/` (`fistron-mark.svg`,
  `fistron-mark-on-dark.svg`, `app-icon-512.png`) and `public/favicon.svg`,
  which follows the system theme.
- **Status icons:** the brand checkbox in the state's colour and shape
  (`StatusIcon.astro`): passed for what works today, running for what is in
  development, pending for what is planned, warning for limited support.
  Only states that can still change move; always next to a text.
- **Contour lines:** concentric ellipses on dark bands and light-grey bands
  only, never on white ones. The green signal ring appears only on the dark
  CI band and the demo band.
- **Name:** from the Czech *fištrón*, the knack of knowing how to get things
  done.

### Mascot and humour

**Fištrónek** is the Fistron crow: crows are clever and use the tools around
them, as Fistron does. **Flaky** is his opponent, the half-red, half-green
gremlin of flaky tests. Both are the brand's drawings in style C, inline
through `src/components/Fistronek.astro`, with seventeen poses
(`src/lib/poses.mjs`), each moving one
part (still under `prefers-reduced-motion`): `main` (checkbox in the beak), `investigating`
(magnifier), `skeptical` (with Flaky), `chase` (chasing Flaky), `telescope`
(looking ahead), `broom` (sweeping out tests that add no evidence), `stamp`
(approving a report), `conductor` (baton), `chef` (tasting Fistron's own
cooking), `desk` (at the local interface), `quarantine` (Flaky behind
tape, still running), `working` (hammering a checkbox not finished yet),
`lightbulb` (an idea: Why Fistron), `cloud` (on a platform's cloud:
partners), `abacus` (counting active committers: pricing), `journey` (on
the road: the roadmap) and `clipboard` (what each plan includes).
`HeadingWithArt.astro` puts one beside a section heading with a caption;
`PageHeader.astro`'s `art` beside a page's title. `Working.astro` is the
small working crow beside everything in development (every "In
development" badge, the roadmap's stages and parts, the pricing's models
and tiers' lines). Each group of solutions has its pose (`GROUP_POSES`),
on /solutions/ and in the Solutions menu, the same as in Fistron's GUI.

The tone is serious where it carries the message (how it works, CI
failure analysis, deployment) and playful around it. Since 2026-12-23 the
hero's headline names the visitor's pain in their own words ("You didn't
become an engineer to chase failed builds."); it stays a plain statement,
and Fištrónek stays out of headlines, table rows and prices:

- illustrations in the problem, questions (quarantine), outcomes (broom at
  the triangle), trust, dogfooding (chef), platforms (conductor), governance
  (stamp), deployment (desk), roadmap (telescope) and "Why Fistron" sections
  and on the 404 page
- dry self-irony from the QE world in short lines (`note`, `caption`,
  `quip` in `sections.yaml`), never in claims about what Fistron does
- easter eggs: the sent demo form, a note in the browser console
  (`site.consoleMessage`), the footer note (`site.footerNote`) and the
  wordmark checkbox in the header, which Fištrónek ticks back when clicked;
  the theme switch comments on the choice, and in the dark theme Fištrónek
  wears a headlamp

The drawings are sketches for the private phase; an illustrator should refine
the characters before launch.

### Solution films

Each solution has a silent illustration of 21 seconds; a film of another
length says it in `seconds` (`shift-left`: 35), and its caption says the
film's own length. Keep the entries in
`src/content/en/films.yaml` in display order. Each entry has a unique film
ID, a solution ID, an audience, a label and a description for readers.
Shared copy lives in `sections.yaml`. The detail page shows its own film.
The gallery at `/solutions/#films` offers the whole playlist.

A solution may have a second film, kept for the gallery: its detail page
shows the first in display order. `code-review-rules` has two, `code-review`
(its own) and `code-review-rules`; a new pair is named in
`src/lib/films.test.mjs`.

A film that shows its solution's steps one by one (`shift-left`) has
`steps`: when each step is on screen, `[start, end]` in seconds, one pair
for each step of the solution in `solutions.yaml` (the brand repository's
`shift-left.json`). On the detail page the step the film plays is marked,
and a step's number plays the film from that step.

`audience` is `engineering` or `management`, as the brand repository's
`ads/audiences.json` groups the films. The gallery filters its playlist by
it; the buttons' names are `filmGallery.groups` in `sections.yaml` (every
film first, then the audiences in that order). The homepage's playlist has
no filter.

Set `preview: true` on concepts until the capability becomes available.
The player labels previews. Positive, unique `featured` numbers set the
homepage playlist order; a film there shows what works today (never a
preview) and has a `problem` and a `punchline`, which the homepage's
playlist shows above the solution's name. The homepage advances
after each film ends unless the visitor disables it, pauses playback or
requests reduced motion. The gallery waits for user input.

Keep a film and its poster together in `public/films/`. For a Full HD
master from the brand repository, prepare the smaller web assets as follows:

```sh
ffmpeg -i master.mp4 -an -map_metadata -1 \
  -vf scale=1280:720:flags=lanczos -c:v libx264 -preset veryfast -crf 26 \
  -pix_fmt yuv420p -profile:v high -movflags +faststart public/films/flaky.mp4
ffmpeg -ss 9.87 -i master.mp4 -frames:v 1 \
  -vf scale=1280:720:flags=lanczos -q:v 4 public/films/flaky.jpg
```

The Worker handles byte ranges for Safari ([Hosting](hosting.md#the-forms-worker)).
Run `npm run check` to validate the catalogue, assets and feature availability.

## Services on other hosts

app.fistron.io, docs.fistron.io, support.fistron.io, fistron.org, the
demo (demo.fistron.io) and the pilots' address of the control plane
(pilot-app.fistron.io) are separate projects. `site.services` in
`src/config/site.ts` lists them with a `live` flag. While a service is not
live, `NavLink` shows its name with a "Coming soon" tag (a short "Soon" in
the header) instead of a link, so no page points at a host that doesn't
answer; the pilot's section shows "Try the demo" only once the demo is live,
and Install Fistron for GitHub only once `githubApp` is.
Set `live: true` once the host is up.

## Legal pages and the operator

The founder's handover of 2026-11-28: the Privacy Policy, the Terms of
Service and Licence and the Refund Policy, linked from the footer of every
page and from /pricing/; a Data Processing Agreement comes later. Each is
one Markdown file per document and language,
`src/content/en/legal/<id>.md`, so the final wording replaces a file and
no code. Its frontmatter: `title`, `summary`, `order`, `draft` and
`effective` (the day it takes effect). A draft is shown with a notice that
it is not in force; a final text (`draft: false`) names its `effective`
date, and the build fails without it; /legal/ shows each page's date. The
texts are final from 2026-12-01 (the founder's decisions of 2026-11-30): the
English version prevails, which each text says in its last section, and the
Czech and Italian translations come with the localisation, as
`src/content/cs/legal/` and `src/content/it/legal/`, each saying so too.

`site.operator` in `src/config/site.ts` is the company's identification in
the footer and on /legal/, with the one public address for contact,
support, complaints, refunds and privacy requests; vulnerabilities go to
security@fistron.io. `scripts/check-legal.mjs` (part of `npm run check`)
fails when a final text keeps a draft's note in brackets or has no
effective date, and when the site's sources hold any other e-mail address
than those two or one at a reserved example domain: the addresses of the
forms' mailbox and of suppliers' accounts are never shown.

## Pilot form and contact form

Two forms, both through the forms' Worker (docs/hosting.md, "The forms'
Worker"), each with the proof of work solved in the background once the
person starts on it (`src/lib/forms-client.ts`), the hidden field `website`,
and their answers from `formMessages` in `sections.yaml`. Without
JavaScript they are not shown; the page gives the public address instead.

- **The Pilot form** ("Start your pilot, free for 30 days", `#trial` on the
  homepage, Fistron ADR 0122; the Trial renamed the Pilot by ADR 0192): the
  name, the work e-mail and the company, through `/api/pilot` to the
  control plane's pilots. While `site.trialFormAction` is unset, submitting
  shows a note instead of sending; set to `"/api/pilot"`, it shows the
  success panel ("Evidence: 1. Confidence: high.": check your e-mail) or the
  Worker's answer.
- **Install Fistron for GitHub**, beside the Pilot form (Fistron ADR 0225
  step 11), while `site.services.githubApp` is live: a team whose code is
  on GitHub starts its pilot by installing the App instead. The button
  leads to the control plane's `/github/install` at the pilots' address,
  which sends the browser on to the App's installation page on github.com;
  a pilot runs at that address until it pays. Its words are the `github*`
  fields of `demo` in `sections.yaml`, and its note links the App's
  permissions in the guide (`use-fistron-for-github/#permissions`). A
  preview build for the end-to-end test against staging sets
  `PUBLIC_GITHUB_APP_URL` to staging's `/github/install`: the button is
  then shown and leads there, so the test starts where a visitor starts.
- **The contact form** (`/contact/`, the founder's decision of
  2026-11-28): one form with a purpose from `contact-purposes.yaml` (a demo,
  a question, Fistron for Startups, Team by invoice, Individual, a feature
  for a licence), which a button preselects with `/contact/?purpose=<id>`;
  `&message=<text>` fills the message too (Fistron's GUI does, with the
  request Ask for it prepares on a control plane without an operator:
  `?purpose=licence&message=...`); a purpose's `note` is
  shown when it is chosen, and `committers: true` asks for the active
  committers. The ids are the Worker's (`forms/validate.mjs`), and a test
  compares them. Get Individual and Buy Team on /pricing/ (`href` in
  `pricing.yaml`) and Apply for the Startup Pilot lead here while paying by
  card is not open.

## The plans on /pricing/

`src/content/en/plans.json` is the core's table of plans (fistron-core's
`plans()`, Fistron ADR 0122), regenerated when it changes;
`plan-features.yaml` has each feature in the product's words.
`scripts/check-plans.mjs` (part of `npm run check`) fails when the tiers of
`pricing.yaml` are not the core's plans or a feature has no words, and when
a price differs from the core's (Fistron ADR 0118): a tier's price and
minimum, the lines included and their price (`pricing-extras.yaml`), and
each worked example's yearly price (`pricing-examples.yaml`: `plan`,
`committers`, `lines`, `yearly`) by the formula; the pilot's days and
Individual's yearly price (Fistron ADR 0139). A tier's `note` says what it
does not include or what is coming. The model pool per active committer
and Individual's variant with a model are checked against the core's
prices too (Fistron ADR 0140); `models.yaml` holds the model options of
"Models: your choice", each with its state today. Every tier's button goes to the form
at `#trial` (the site's contact), also "Get Individual" until the card
payment exists.

The page leads with two ways in (Fistron ADR 0192): the Pilot (the core's
plan `trial`, the first tier of `pricing.yaml`) beside each programme on a
plan in `pricing-programmes.yaml`, today the Startup Pilot of Fistron for
Startups (`plan: team`, checked to be a core's plan; its button "Apply"
goes to the contact form, its `more` link to `/startups/`). The plans
follow, and the table of what each plan includes keeps the core's plans
only: a programme is its plan's column. `/startups/` takes its words from
`startups.yaml` (`part`: included, excluded, who) and `startupsPage` in
`sections.yaml`; Expand and grow your business links it as its `part`.
"Trial" is not said as a tier's name: the words "free trial" stay once,
in the Pilot's `for`.

### People in the profile menu

Each work profile in `src/lib/profile-menus.json` has a matching symbol
in `public/profile-faces.svg`. The two menu layouts, the Solutions overview and the profile headers share this file.
The name carries the meaning, so the portrait is decorative.
Keep the same person in the close-ups of a profile film. Fištrónek
remains the guide in the action scenes.

For a film, take the symbol with its definitions and set the reference
on its `expression` element to `#tired`, then `#frustrated` or `#worried`,
and finally `#happy`. The menu uses the last frame. Keep the glasses,
hair, headset and palette fixed across shots. Check the result at
portrait size and in motion. A shared film may appear in several
playlists. Preview a cut separately before replacing any shared asset.

Use the group IDs from the menu export for the symbols in
`src/components/WorkSymbols.astro`. Copy the static geometry of
`GROUP_ICONS` in the matching release's `ui/src/nav.tsx`. Services has
a pulse here until the product supplies its own symbol. Keep the
disclosure chevron on the group and the arrow on each destination.

### Film cuts for work profiles

The seven profile galleries use `public/films/profiles/<profile>/<film>.mp4`.
They share the original posters, which show the task. The home page, topic
pages and general gallery keep the originals in `public/films/`.

After changing a portrait, playlist or source film, check the scene boundaries
before rendering. The source must be silent 1280 × 720 video at 30 fps.
For the 21-second films, the portrait shots occupy frames 0–53, 150–173
and 312–386. For Shift Left they occupy 0–26, 105–119 and 810–854.
Count from zero. Keep the timing of the steps, the action and the end card.

With the site dependencies, FFmpeg and ffprobe installed, run
`node scripts/profile-films.mjs platform-engineer` for one profile or
`node scripts/profile-films.mjs` for all profiles. Check playback of each
changed cut, including the first and last frame of every transition.
Check both the initial player and a second choice from its playlist.
