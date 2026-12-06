# Hosting the site

Where the site and its other hosts run, how they are deployed, and the
steps before the site goes public. Moved from the README, which keeps
what does not age fast.

## Hosting

Cloudflare Workers with static assets, configured in `wrangler.jsonc`: the
Worker `fistron-io` serves `dist/` on the custom domain fistron.io, with
`404.html` for unknown paths. It has no `*.workers.dev` address and no
preview URLs, so the only way in is fistron.io, protected by Cloudflare
Access while the site is private.

Deployment runs on Cloudflare (Workers Builds) on every push to `main`:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Manual deployment from a workstation: `npx wrangler login`, then
`npm run deploy`. `npx wrangler deploy --dry-run` validates the
configuration without deploying.

## The forms' Worker

The same Worker runs code on `/api/*` and `/films/*` only (`main:
forms/worker.mjs`, `assets.run_worker_first: ["/api/*", "/films/*"]`): every
other page and asset is served as a static asset without running it, so a
flood of page requests costs no invocation. The films (the ad, beside the
Pilot form and on solutions' pages) run it because static assets answer a
request for a range of bytes with the whole file, and Safari plays no video
it cannot ask for in ranges: `forms/films.mjs` takes the file from the
assets (`assets.binding: "ASSETS"`) and answers one range with its bytes in a
206, a range past the end with 416. The founder's handover of 2026-11-28 and decisions:

| Path | What it does |
|---|---|
| `GET /api/challenge` | A proof-of-work challenge (ALTCHA's `altcha-lib`, MIT, self-hosted: PBKDF2/SHA-256, signed, ten minutes) |
| `POST /api/contact` | The contact form (/contact/): one e-mail to the forms' mailbox from `FORMS_FROM`, Reply-To the visitor, subject `[fistron.io] <purpose>: <name> (<company>)` |
| `POST /api/pilot` | The Pilot form: passed on to the control plane's pilots (`PILOT_URL`) with the header `X-Fistron-Form-Key` |

The layers, all first-party (`forms/handler.mjs`): the same origin; the
hidden field `website` (filled: the same answer as a success, nothing done);
the proof solved, at least three seconds after it was issued, used once;
the fields checked on the server (`forms/validate.mjs`); then the limits of
one Durable Object, `FormGate` with SQLite (`forms/gate.mjs`): 5
submissions in 10 minutes per address (kept as its SHA-256 for those 10
minutes and no longer: the object's alarm forgets each address 10 minutes
after it was counted, also when no other form comes), 100 e-mails a day from
all forms, 20 pilots an hour. Nothing else is stored: what the contact form
sends lives in the mailbox only, a pilot in the control plane's record of
it. The privacy policy (`src/content/en/legal/privacy.md`, sections 3 and 7)
says exactly this; a change here changes it there. Without JavaScript
a form is not shown and the page gives the public address instead.

Set up once, in Cloudflare's dashboard and with wrangler:

1. fistron.io in Cloudflare's Email Service, both ways (Compute > Email
   Service; as Cloudflare's documentation has it on 2026-11-29):
   - **Email Sending** > Onboard Domain > fistron.io: the sender
     `FORMS_FROM`, `forms@fistron.io`, must be on a domain onboarded for
     sending (records on `cf-bounce`, and `_dmarc` when there is none);
   - **Email Routing** > Onboard Domain > fistron.io (MX, SPF and DKIM on
     the root: they replace mail received elsewhere), and the forms' mailbox
     as a **verified destination address** (Email Routing > Destination
     Addresses). On the Workers Free plan the binding `FORMS_MAIL` sends
     only to verified addresses. The mailbox may be on any domain; the
     sender may not.
   - Routing rules (Email Routing > fistron.io > Routing Rules): `forms` to
     the forms' mailbox (a reply to the sender is not lost) and `security`
     to the founder's (security@fistron.io is published on /legal/ and
     /support/).
2. The secrets, never in the repository (with wrangler, or in the
   dashboard under the Worker fistron-io > Settings > Variables and
   Secrets, of type Secret):
   `npx wrangler secret put ALTCHA_HMAC_KEY` (e.g. `openssl rand -hex 32`),
   `npx wrangler secret put FORMS_TO` (the forms' mailbox),
   `npx wrangler secret put PILOT_FORM_KEY` (the same value as the control
   plane's `FISTRON_CP_TRIAL_FORM_KEY`).
3. Deploy (`npm run deploy`): the migration `forms-1` creates the Durable
   Object. Then `site.trialFormAction = "/api/pilot"` opens the Pilot form
   once the control plane's pilots are open.

Without a setting, a form answers 503 and the page says to write to the
public address. `https://fistron.io/api/challenge` shows the first part: a
challenge (JSON) once `ALTCHA_HMAC_KEY` is set, `{"error":"unavailable"}`
without it, the site's 404 page when the deployed Worker is older than the
forms. A contact form that still does not go through then lacks `FORMS_TO`
(503) or could not send (502: the mailbox not verified, or fistron.io not
onboarded for sending); the browser's network tab shows the status.
Locally: `npm run build`, then `npx wrangler dev --var
ALTCHA_HMAC_KEY:test --var FORMS_TO:mailbox@example.com` serves the site and
the Worker, and writes each e-mail to `.wrangler/tmp/email/` instead of
sending it. `npm run check` runs the forms' tests (`forms/*.test.mjs`), with
the proof solved as a browser solves it.

## get.fistron.io, dl.fistron.io and registry.fistron.io

Where customers install from, without GitHub (Fistron ADR 0155 point 1).
Two Workers of their own, with no assets, never behind Cloudflare Access
(hosts download without a person); each custom domain makes its DNS record
and its certificate at Cloudflare.

**`get-fistron-io`** (`get/worker.mjs`, `get/wrangler.jsonc`) on
get.fistron.io and dl.fistron.io, reading the R2 bucket `fistron-dl`
(binding `DL`), which Fistron's and the core's release workflows fill
(`scripts/release.sh`) and fistron-ops' `release-chain.sh` names the
channels of (`scripts/channel.sh`):

- get.fistron.io: `/` and `/install.sh` serve the `stable` channel's
  `install.sh` (what production runs; cached a minute), `/staging` the
  staging channel's, `/v<version>` that version's. No channel yet: a 503
  that says so. Anything else: a 404 that says how to get the installer.
- dl.fistron.io: `/fistron/<version>/<file>` (open: the wheel,
  `install.sh`, `SHA256SUMS`, its signature, the Sigstore bundles),
  `/channels/<staging|stable>.json` (open), and `/core/<version>/<file>`
  (the closed core) and `/bundle/<version>/<file>` (the air-gapped bundle,
  whose images include the core), only with a valid licence or pilot as
  the bearer token (`get/licence.mjs`: verified as the core
  verifies it, with the keys `LICENCE_KEYS`, `TRIAL_KEYS` and
  `ONLINE_KEYS`; an expired licence, the free licence and another key's are
  refused, and the answer never repeats the token). An online key's licence
  (fistron-account's: bought by card, a trial, one CI run's) is of the plans
  trial, individual and team only, and gives the core, not the bundle.

**`registry-fistron-io`** (`registry/worker.mjs`, `registry/wrangler.jsonc`)
on registry.fistron.io: a pull-only proxy of `ghcr.io/fistron-io`, with the
OCI token flow. `REPOSITORIES` names what exists: `fistron` and
`charts/fistron` open, `fistron-core` and `fistron-control-plane` with a
licence (`podman login registry.fistron.io -u licence --password-stdin <
licence.paseto`). An image is also found by the chart's name for it,
with the owner (`fistron-io/fistron-core`), under `global.imageRegistry`. Its secrets: `GHCR_TOKEN` (read:packages for
fistron-io's packages; it never leaves the Worker) and `TOKEN_SECRET`
(signs its own five-minute tokens): `npx wrangler secret put GHCR_TOKEN -c
registry/wrangler.jsonc`.

Deploy: `npm run deploy:get` and `npm run deploy:registry`. The binding of
`get-fistron-io` names the bucket and its **jurisdiction** (`"jurisdiction":
"eu"`), which must be the bucket's that Fistron's workflows write through
`R2_ENDPOINT` (`https://<account>.eu.r2.cloudflarestorage.com`): a bucket of
the same name in another jurisdiction is another, empty one (2026-11-13:
404 and 503 on get. and dl.fistron.io while R2 had every release).
`npm run deploy:get` checks it first (`get/check-binding.mjs`; with
`R2_ENDPOINT` set, against it too); Fistron's `channel.sh` and `release.sh`
read back from dl.fistron.io what they wrote. `npm run check`
runs their tests (`node --test get/*.test.mjs registry/*.test.mjs`).

## Search engines, headers and the preview image

- `robots.txt` comes from `src/pages/robots.txt.ts`: crawling allowed and
  the sitemap named while `site.indexable`, which is on unless the build
  sets `PUBLIC_INDEXABLE=false` (a preview); then it disallows everything
  and every page says `noindex`. While Cloudflare Access protects the site
  no crawler reaches it, so the build is already what goes public.
- `sitemap.xml` is written after the build (`scripts/sitemap.mjs`, part of
  `npm run build`): every page but the 404 page, at its canonical address.
- `public/_headers`: the security headers of every page and asset (a
  Content-Security-Policy that allows only the site's own origin, HSTS,
  no framing, no sniffing) and a year's cache for the hashed `/_astro/`
  files. The forms' Worker sets its own (`no-store`).
- Each page's styles are in the page itself (`build.inlineStylesheets` in
  `astro.config.mjs`), never a stylesheet file of its own: a page from an
  earlier deployment, cached somewhere, never names a stylesheet the new
  deployment no longer has, and a page never shows without its styles.
- `public/og.png` (1200×630): the preview image of shared links, from the
  site's own origin; the wordmark, the category, the motto and Fištrónek.

## Going public

1. Set up the forms' Worker (above). The legal pages
   (`src/content/en/legal/`) are final since 2026-12-01: `draft: false`
   with their `effective` date (the founder's decisions of 2026-11-30).
2. Remove the Cloudflare Access application for fistron.io; then the
   checklist the founder runs right after (pages signed out, forms,
   links, the installer and the registry).
3. Have the mascot illustrations refined.
4. Re-verify the survey figures in `src/content/en/signals.yaml` against their
   sources, and remove any that cannot be confirmed.
