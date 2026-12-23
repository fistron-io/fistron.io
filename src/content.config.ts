import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { parse } from "yaml";
import { withStatus } from "./lib/capabilities.mjs";
import { CAPABILITIES } from "./lib/status";
import { POSES } from "./lib/poses.mjs";

/**
 * Homepage copy lives in YAML under src/content/<locale>/ so it can be edited
 * without touching layout. English is the only locale for now.
 */
const dir = "src/content/en";

/**
 * Each capability's one status (capabilities.yaml, the founder's decisions of
 * 2026-11-30): an item that names a `capability` gets its `status` from there, and
 * a text's {status:<id>} is written out as "(in development)" or "(planned)".
 */
const read = (text: string) => withStatus(parse(text), CAPABILITIES);

/**
 * Loads a YAML list and keeps the order of the file: the content store sorts
 * entries by id, so each item gets its position as `order`.
 */
function orderedList(name: string) {
  return file(`${dir}/${name}.yaml`, {
    parser: (text) => (read(text) as Record<string, unknown>[]).map((item, order) => ({ ...item, order })),
  });
}

/** A status, from capabilities.yaml: available now (also while it is being
 * validated, which the text says), in development or planned. The item names
 * its capability; the status is filled in when the file is read. */
const status = z.enum(["available", "in-development", "planned"]);
const capability = z.string().regex(/^[a-z0-9-]+$/);

const sections = defineCollection({
  loader: file(`${dir}/sections.yaml`, { parser: read }),
  schema: z.object({
    eyebrow: z.string().optional(),
    title: z.string(),
    intro: z.string().optional(),
    paragraphs: z.array(z.string()).optional(),
    note: z.string().optional(),
    // the labels of a plan's stage on a solution's page
    planNeeds: z.string().optional(),
    planWaits: z.string().optional(),
    planTold: z.string().optional(),
    caption: z.string().optional(),
    groups: z.array(z.string()).optional(),
    primaryCta: z.string().optional(),
    secondaryCta: z.string().optional(),
    demoCta: z.string().optional(),
    // Fistron for GitHub beside the Pilot form (Fistron ADR 0225 step 11)
    githubTitle: z.string().optional(),
    githubText: z.string().optional(),
    githubCta: z.string().optional(),
    githubPermissions: z.string().optional(),
    githubPermissionsLink: z.string().optional(),
    linkLabel: z.string().optional(),
    linkHref: z.string().optional(),
    // a line that stands for a page elsewhere (the homepage's of expert help), and what a
    // card bought by card says it is (the founder's brief of 2026-12-04)
    line: z.string().optional(),
    bought: z.string().optional(),
    // the vision and mission's short lines on the homepage, their whole texts folded under
    // them (the founder's choice of 2026-11-29)
    lead: z.string().optional(),
    missionTitle: z.string().optional(),
    missionLead: z.string().optional(),
    // a section's points, each with its state by the site's rule and the pages that do it today;
    // in the hero each with Fištrónek's pose and what the picture shows (the founder's request
    // of 2026-12-02: pictures with the words that say them)
    points: z
      .array(
        z.object({
          title: z.string(),
          text: z.string(),
          capability,
          status,
          note: z.string().optional(),
          profile: z.string().regex(/^[a-z-]+$/).optional(),
          films: z.array(z.string()).min(1).optional(),
          pose: z.enum(POSES).optional(),
          picture: z.string().optional(),
          links: z.array(z.object({ label: z.string(), href: z.string() })).min(1),
        }),
      )
      .optional(),
    quip: z.string().optional(),
    promise: z.string().optional(),
    promiseLink: z.string().optional(),
    faxLabel: z.string().optional(),
    faxJoke: z.string().optional(),
    successLabel: z.string().optional(),
    successTitle: z.string().optional(),
    successText: z.string().optional(),
    errorText: z.string().optional(),
    /** The forms' answers by the Worker's error (forms/worker.mjs), on formMessages. */
    messages: z.record(z.string(), z.string()).optional(),
  }),
});


/** Position in the YAML file, added by orderedList. */
const order = z.number();

const simpleItem = z.object({
  order,
  title: z.string(),
  text: z.string(),
});

/** The homepage's problems; one may lead to the solution that answers it. */
const problems = defineCollection({
  loader: orderedList("problems"),
  schema: simpleItem.extend({
    link: z.object({ label: z.string(), href: z.string().startsWith("/") }).optional(),
  }),
});
const fistroneer = defineCollection({ loader: orderedList("fistroneer"), schema: simpleItem });
const pricingExtras = defineCollection({ loader: orderedList("pricing-extras"), schema: simpleItem });
/** The services on /pricing/: by contract and invoice only, never online (2026-12-04). */
const pricingServices = defineCollection({ loader: orderedList("pricing-services"), schema: simpleItem });
/** Worked examples of the yearly price (Fistron ADR 0118 point 7). */
const pricingExamples = defineCollection({
  loader: orderedList("pricing-examples"),
  schema: simpleItem.extend({
    plan: z.string(),
    committers: z.number().int().positive(),
    lines: z.number().int().nonnegative().optional(),
    yearly: z.number().int().positive(), // checked against the core's prices (check-plans.mjs)
  }),
});
/** The features of the plans in the product's words (Fistron ADR 0122), with plans.json. */
const planFeatures = defineCollection({
  loader: orderedList("plan-features"),
  schema: z.object({ order, title: z.string() }),
});

/** How each plan is used: the command line, the GUI on your machine, the team's GUI
 * (Fistron's install-overview.md); scripts/check-plans.mjs checks the plans named. */
const planInterfaces = defineCollection({
  loader: orderedList("plan-interfaces"),
  schema: z.object({ order, title: z.string(), plans: z.array(z.string()) }),
});

/** The cloud's models AaaP's name follows (the AaaP definition on /platform/). */
const aaapModels = defineCollection({
  loader: orderedList("aaap-models"),
  schema: z.object({ order, term: z.string(), name: z.string(), delivers: z.string() }),
});

/** The page of the term AaaP (/aaap/), after its definition: each part a heading and its
 * paragraphs or items, **a term** in bold; Fistron only in the parts origin and fistron. */
const aaapTerm = defineCollection({
  loader: orderedList("aaap-term"),
  schema: z.object({
    order,
    heading: z.string(),
    paragraphs: z.array(z.string()).optional(),
    items: z.array(z.string()).optional(),
    ordered: z.boolean().optional(),
    link: z.object({ label: z.string(), href: z.string() }).optional(),
  }),
});

/** How AaaP works in Fistron (the AaaP definition on /platform/). */
const aaapSteps = defineCollection({
  loader: orderedList("aaap-steps"),
  schema: simpleItem,
});

/** The Fistron Sovereign variants: how Fistron decides (ADR 0102 of Fistron). */
const sovereign = defineCollection({
  loader: orderedList("sovereign"),
  schema: z.object({
    order,
    title: z.string(),
    tagline: z.string(),
    text: z.string(),
    capability,
    status,
  }),
});

/** The model options on /pricing/ (Fistron ADR 0140). */
const models = defineCollection({
  loader: orderedList("models"),
  schema: z.object({
    order,
    title: z.string(),
    sovereign: z.string(),
    where: z.string(),
    paid: z.string(),
    capability,
    status,
  }),
});

/** The tiers on /pricing/ (Fistron ADR 0118); a price only where the founder set one. */
const pricing = defineCollection({
  loader: orderedList("pricing"),
  schema: z.object({
    order,
    name: z.string(),
    price: z.string(),
    priceNote: z.string().optional(),
    minimum: z.string().optional(), // the tier's yearly minimum
    for: z.string(),
    features: z.array(z.string()).min(1),
    note: z.string().optional(), // what it does not include or what is coming
    // bought by card through Paddle: the card says it is a software licence (2026-12-04)
    bought: z.boolean().default(false),
    // the expert help a contract includes, apart from the software (2026-12-04)
    services: z.array(z.string()).optional(),
    cta: z.string(),
    // where the button leads: the Pilot form, /contact/, or the purchase by card on
    // account.fistron.io (Paddle's go-live, fistron-ops docs/account.md step 11)
    href: z
      .string()
      .refine((h) => h.startsWith("/") || h.startsWith("https://account.fistron.io/"), {
        message: "a page of this website, or of account.fistron.io",
      })
      .default("/#trial"),
    featured: z.boolean().default(false),
    // a second way, as paying by invoice
    more: z.object({ label: z.string(), href: z.string().startsWith("/") }).optional(),
  }),
});
/** A programme on a plan, a way in beside the Pilot on /pricing/ (Fistron ADR 0192). */
const pricingProgrammes = defineCollection({
  loader: orderedList("pricing-programmes"),
  schema: z.object({
    order,
    name: z.string(),
    plan: z.string(), // the core's plan its licence is (check-plans.mjs)
    price: z.string(),
    priceNote: z.string().optional(),
    for: z.string(),
    features: z.array(z.string()).min(1),
    note: z.string().optional(),
    cta: z.string(),
    href: z.string().startsWith("/"),
    more: z.object({ label: z.string(), href: z.string().startsWith("/") }),
  }),
});

/** The contact form's purposes on /contact/ (forms/validate.mjs has the same ids). */
const contactPurposes = defineCollection({
  loader: orderedList("contact-purposes"),
  schema: z.object({
    order,
    label: z.string(),
    note: z.string().optional(),
    committers: z.boolean().default(false), // asks how many active committers
    message: z.boolean().default(false), // needs a message: a question, a problem, a feature
  }),
});

/** The page /startups/: Fistron for Startups (Fistron ADR 0192). */
const startups = defineCollection({
  loader: orderedList("startups"),
  schema: simpleItem.extend({ part: z.enum(["included", "excluded", "who"]) }),
});
/** The page /support/: where to turn, and what each plan includes (2026-11-29). */
const support = defineCollection({
  loader: orderedList("support"),
  schema: simpleItem.extend({
    part: z.enum(["channel", "plan"]),
    links: z.array(z.object({ label: z.string(), href: z.string() })).optional(),
  }),
});
const steps = defineCollection({ loader: orderedList("steps"), schema: simpleItem });
const trust = defineCollection({ loader: orderedList("trust"), schema: simpleItem });
const governance = defineCollection({ loader: orderedList("governance"), schema: simpleItem });
const deployment = defineCollection({ loader: orderedList("deployment"), schema: simpleItem });

const audiences = defineCollection({
  loader: orderedList("audiences"),
  schema: simpleItem.extend({ example: z.string() }),
});

const outcomes = defineCollection({
  loader: orderedList("outcomes"),
  schema: simpleItem.extend({ label: z.string() }),
});

const messages = defineCollection({
  loader: orderedList("messages"),
  schema: z.object({
    order,
    title: z.string(),
    lines: z.array(z.string()).min(1),
    // a pillar under the lines: a promise, its line and the solutions it links to
    pillar: z
      .object({
        title: z.string(),
        text: z.string(),
        // its words on the homepage, where the pillars stand side by side
        short: z.string().optional(),
        links: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })).default([]),
      })
      .optional(),
  }),
});

const signals = defineCollection({
  loader: orderedList("signals"),
  schema: z.object({ order, value: z.string(), text: z.string(), source: z.string(), url: z.string().url() }),
});

const partnerModels = defineCollection({
  loader: orderedList("partner-models"),
  schema: simpleItem.extend({ label: z.string() }),
});

const engagement = defineCollection({ loader: orderedList("engagement"), schema: simpleItem });
const guarantees = defineCollection({ loader: orderedList("guarantees"), schema: simpleItem });
const included = defineCollection({ loader: orderedList("included"), schema: simpleItem });

const questions = defineCollection({
  loader: orderedList("questions"),
  schema: z.object({ order, question: z.string(), answer: z.string(), capability, status }),
});

const integrations = defineCollection({
  loader: orderedList("integrations"),
  schema: z.object({ order, name: z.string(), capability, status }),
});

const platforms = defineCollection({
  loader: orderedList("platforms"),
  schema: z.object({
    order,
    name: z.string(),
    // none where the owner allows its logo only by licence or to partners: the name alone
    logo: z.string().regex(/^[a-z0-9-]+$/).optional(),
    capability,
    status,
    detail: z.string(),
    featured: z.boolean().default(false),
  }),
});

const roadmap = defineCollection({
  loader: orderedList("roadmap"),
  schema: z.object({
    order,
    // what the stage's status does not say: how far it is validated, what comes next
    note: z.string().optional(),
    // available: filled checkbox, green; in-development: empty checkbox; planned: no checkbox
    capability,
    status,
    title: z.string(),
    detail: z.string(),
    current: z.boolean().default(false),
    // the stage's milestones, each with its own capability
    parts: z
      .array(
        z.object({
          // a milestone's name, where its text does not start with it
          label: z.string().optional(),
          text: z.string(),
          capability,
          status,
          href: z.string().startsWith("/").optional(), // a solution's page, when it is one
        }),
      )
      .default([]),
    // Fištrónek at the foot of the stage's card, with what he does for screen readers
    art: z.object({ pose: z.enum(POSES), label: z.string() }).optional(),
  }),
});

/** A solution: a card on the homepage and a page at /solutions/<id>/. */
const solutions = defineCollection({
  loader: orderedList("solutions"),
  schema: z.object({
    order,
    title: z.string(),
    for: z.string(),
    // the column of the Solutions menu, labelled in src/config/site.ts
    group: z.enum(["quality", "compliance", "control", "growth"]),
    short: z.string(),
    // one sentence for the solution's card (/solutions/, the profile pages); `short` stays
    // the lead of its own page (the founder's approval of 2026-12-23)
    card: z.string(),
    // its card among the homepage's few that work today: its place, who it is for and its
    // words there; only an available solution has one (src/lib/homepage.test.mjs)
    home: z
      .object({ order: z.number().int().positive(), for: z.string(), title: z.string(), text: z.string() })
      .optional(),
    capability,
    status,
    stage: z.string(),
    problem: z.string(),
    gets: z.array(z.string()).min(1),
    // a way in steps, each with what Fistron does and the solutions that do it
    steps: z
      .array(
        z.object({
          step: z.string(),
          does: z.string(),
          links: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })).default([]),
        }),
      )
      .default([]),
    // a plan in stages: what each involves, needs and waits for, and what tells it worked
    plan: z
      .object({
        title: z.string(),
        intro: z.string(),
        stages: z
          .array(
            z.object({
              stage: z.string(),
              involves: z.string(),
              needs: z.string(),
              waits: z.string(),
              told: z.string(),
            }),
          )
          .min(1),
        note: z.string().optional(),
      })
      .optional(),
    // ids from questions.yaml, checked when the page is built
    questions: z.array(z.string()).default([]),
    // homepage sections shown on the solution's page
    related: z.array(z.enum(["offer", "open-core", "ci", "outcomes", "trust", "governance"])).default([]),
    // ids of other solutions it links to, checked when the page is built
    see: z.array(z.string()).default([]),
    // a note under the solution's state, e.g. an attribution
    note: z.string().optional(),
    // it runs in the team's own CI: the step Add it to your CI (Fistron ADR 0170)
    ci: z.boolean().default(false),
    // a distinct part of the solution with its own anchor and call to action
    // (Fistron ADR 0169: the code audit on request), also named on /solutions/
    part: z
      .object({
        id: z.string().regex(/^[a-z][a-z0-9-]*$/),
        title: z.string(),
        capability,
        status,
        intro: z.string(),
        gets: z.array(z.string()).min(1),
        cta: z.object({ label: z.string(), href: z.string().startsWith("/") }),
      })
      .optional(),
    // Fištrónek in the page's header, with what he does for screen readers
    art: z.object({ pose: z.enum(POSES), label: z.string() }).optional(),
  }),
});

/**
 * The ad's films (films.yaml): one story drawn in a variant for each solution it
 * shows, public/films/<id>.mp4 with its still <id>.jpg. An illustration, never
 * Fistron's GUI. Pre-release concepts are explicitly marked as previews.
 */
const films = defineCollection({
  loader: orderedList("films"),
  schema: z.object({
    order,
    // an id of solutions.yaml, checked when the pages are built
    solution: z.string(),
    // the playlist the gallery's filter puts it in
    audience: z.enum(["engineering", "management"]),
    preview: z.boolean().default(false),
    featured: z.number().int().positive().optional(),
    // the film's name, for its player and under it
    label: z.string(),
    // what it shows, for those who do not watch it
    shows: z.string(),
    // its name in the visitor's words and its punchline, where a playlist names films by
    // their problem (the homepage's; the founder's approval of 2026-12-23)
    problem: z.string().optional(),
    punchline: z.string().optional(),
    // its length in seconds, said under it
    seconds: z.number().int().positive().default(21),
    // when each step of its solution is on screen: [start, end] in seconds, in the steps' order
    steps: z.array(z.tuple([z.number().nonnegative(), z.number().positive()])).default([]),
  }),
});

/** How Fistron differs from a category of alternatives (never a named product). */
const differentiators = defineCollection({
  loader: orderedList("differentiators"),
  schema: z.object({ order, title: z.string(), instead: z.string(), others: z.string(), fistron: z.string() }),
});

const dogfood = defineCollection({
  loader: orderedList("dogfood"),
  schema: z.object({ order, when: z.string(), text: z.string() }),
});

/** Figures stay as measured; see the comment in dogfood-stats.yaml. */
const dogfoodStats = defineCollection({
  loader: orderedList("dogfood-stats"),
  schema: z.object({ order, value: z.string(), text: z.string() }),
});

/**
 * The hero's role switch (hero-roles.yaml, the founder's approval of 2026-12-23): each
 * item's id is a work profile of engineeringProfiles, which gives its name, question
 * and capability.
 */
const heroRoles = defineCollection({
  loader: orderedList("hero-roles"),
  schema: z.object({
    order,
    label: z.string(),
    lines: z.array(z.string()).length(3),
    pose: z.enum(POSES),
    picture: z.string(),
    caption: z.string(),
    linkLabel: z.string(),
    linkHref: z.string().startsWith("/").optional(),
    more: z.string(),
  }),
});

/**
 * What a work profile's page says to the person deciding (profile-pages.yaml, the
 * founder's approval of 2026-12-23): who it is for, Fištrónek's line, a Monday without
 * and with Fistron, and the profile whose view it pairs with. An item's id is the profile.
 */
const profilePages = defineCollection({
  loader: orderedList("profile-pages"),
  schema: z.object({
    order,
    kind: z.enum(["engineer", "manager"]),
    for: z.string(),
    does: z.string(),
    intro: z.string().optional(),
    caption: z.string(),
    pose: z.enum(POSES),
    picture: z.string(),
    before: z.array(z.string()).min(3),
    after: z.array(z.string()).min(3),
    pair: z.string().regex(/^[a-z-]+$/).optional(),
  }),
});

/** The signpost on /pricing/ (pricing-chooser.yaml): an item's id is the anchor of the card it leads to. */
const pricingChooser = defineCollection({
  loader: orderedList("pricing-chooser"),
  schema: z.object({ order, label: z.string() }),
});

/**
 * The legal pages (the founder's handover of 2026-11-28): one Markdown file per
 * document and language under src/content/<locale>/legal/, so the advocate's final
 * wording replaces a file without touching code. A draft is shown with a notice that it
 * is not in force; a final text names the day it takes effect (scripts/check-legal.mjs).
 */
const legal = defineCollection({
  loader: glob({ pattern: "*.md", base: `${dir}/legal` }),
  schema: z
    .object({
      title: z.string(),
      summary: z.string(),
      order: z.number(),
      effective: z.date().nullable().optional(),
      draft: z.boolean(),
    })
    .refine((page) => page.draft || page.effective, { message: "a final legal text names its effective date" }),
});

export const collections = {
  solutions,
  fistroneer,
  sovereign,
  pricing,
  pricingProgrammes,
  startups,
  support,
  pricingExtras,
  pricingServices,
  pricingExamples,
  planFeatures,
  planInterfaces,
  aaapModels,
  aaapSteps,
  aaapTerm,
  models,
  differentiators,
  dogfood,
  dogfoodStats,
  sections,
  problems,
  steps,
  trust,
  governance,
  deployment,
  audiences,
  outcomes,
  messages,
  engagement,
  guarantees,
  included,
  signals,
  partnerModels,
  questions,
  integrations,
  platforms,
  roadmap,
  legal,
  contactPurposes,
  films,
  heroRoles,
  profilePages,
  pricingChooser,
};
