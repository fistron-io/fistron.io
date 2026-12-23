// The AaaP page at /platform/, the partners' sentence and the Solutions
// menu's link (Martin's feedback of 2026-11-13).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sections = parse(read("../content/en/sections.yaml"));

test("the platform's page is AaaP, with its definition and how it works, and keeps its intro", () => {
  assert.equal(sections.platformPage.title, "AaaP – Assurance as a Platform");
  assert.equal(
    sections.platformPage.intro,
    "How Fistron works, the CI platforms and integrations it uses, and where it runs. One set of artifacts for Fistron Cloud, on-premises, air-gapped and hybrid.",
  );
  assert.match(sections.aaapDefinition.intro, /^Assurance as a Platform \(AaaP\) is /);
  assert.ok(sections.aaapDefinition.paragraphs[0].startsWith("The name follows the cloud's models"));
  const models = parse(read("../content/en/aaap-models.yaml")).map((m) => m.term);
  assert.deepEqual(models, ["IaaS", "PaaS", "SaaS", "AaaP"]);
  assert.equal(parse(read("../content/en/aaap-steps.yaml")).length, 4);
  assert.match(read("../pages/platform.astro"), /<Aaap \/>/);
  assert.match(read("../config/site.ts"), /\{ label: "AaaP", href: "\/platform\/" \}/);
});

test("platform partners offer Fistron's AaaP inside their own services", () => {
  assert.equal(
    sections.partnersPage.intro,
    "PaaS and SaaS providers can offer Fistron's AaaP for quality and compliance inside their own services.",
  );
});

test("Solutions in the header's menu is a link to /solutions/, the chevron opens the menu", () => {
  const menu = read("../components/SolutionsMenu.astro");
  assert.match(menu, /<a class:list=\{\["trigger", \{ current \}\]\} href=\{href\} aria-current=/);
  assert.match(menu, /class:list=\{\["toggle", \{ current \}\]\}[\s\S]*?data-dropdown-trigger/);
  assert.match(read("../config/site.ts"), /\{ label: "Solutions", href: "\/solutions\/", menu: "solutions" \}/);
});

// The term's own page (the founder's decision of 2026-11-29): an open term, defined once
test("/aaap/ and /platform/#aaap say the same definition, name and models, from one source", () => {
  const platform = read("../sections/Aaap.astro");
  const page = read("../pages/aaap.astro");
  for (const source of [platform, page]) {
    assert.match(source, /section\("aaapDefinition"\)/);
    assert.match(source, /<AaapModels \/>/);
  }
  // the section on /platform/ says no definition of its own, and links to the whole one
  assert.equal(sections.aaap.intro, undefined);
  assert.ok(!sections.aaap.paragraphs.some((p) => p.startsWith("The name follows")));
  assert.equal(sections.aaap.linkHref, "/aaap/");
  assert.equal(sections.aaap.linkLabel, "The full definition");
  assert.match(platform, /copy\.linkHref/);
});

test("the term's page is neutral: Fistron only in its origin and in Fistron and AaaP", () => {
  const parts = parse(read("../content/en/aaap-term.yaml"));
  const text = (p) => [...(p.paragraphs ?? []), ...(p.items ?? [])].join(" ");
  assert.deepEqual(
    parts.map((p) => p.id),
    ["platform", "traits", "degrees", "not", "origin", "fistron", "cite"],
  );
  for (const p of parts.filter((x) => !["origin", "fistron"].includes(x.id)))
    assert.doesNotMatch(text(p), /Fistron/, p.id);
  assert.doesNotMatch(sections.aaapDefinition.intro + sections.aaapDefinition.paragraphs.join(" "), /Fistron/);
  assert.equal(parts.find((p) => p.id === "traits").items.length, 6);
  assert.equal(parts.find((p) => p.id === "not").items.length, 6);
  // Fistron's sentence is the same as on /platform/, and the page's one link goes there
  const fistron = parts.find((p) => p.id === "fistron");
  assert.equal(fistron.paragraphs[0], sections.aaap.paragraphs.at(-1));
  assert.deepEqual(fistron.link, { label: "How Fistron works", href: "/platform/" });
  assert.equal(sections.aaapPage.title, "Assurance as a Platform (AaaP): definition");
});

test("the term for machines: an inline DefinedTerm, nothing fetched from elsewhere", () => {
  const page = read("../pages/aaap.astro");
  assert.match(page, /<script slot="head" type="application\/ld\+json" is:inline set:html=\{described\} \/>/);
  assert.match(page, /"@type": "DefinedTerm"/);
  assert.match(page, /alternateName: "AaaP"/);
  assert.match(page, /description: defined\.intro/);
  assert.doesNotMatch(page, /<script[^>]* src=|<link[^>]* href="https?:/);
  assert.match(read("../layouts/BaseLayout.astro"), /<slot name="head" \/>/);
});

test("the vision's title and the footer lead to the term; the menu's AaaP stays on /platform/", () => {
  assert.equal(sections.vision.linkHref, "/aaap/");
  // the homepage's vision is in its purpose band; the hero links the term by its name
  assert.match(read("../sections/Purpose.astro"), /<a href=\{vision\.linkHref\}>\{vision\.title\}<\/a>/);
  assert.match(read("../sections/Hero.astro"), /<a href=\{vision\.linkHref \?\? "\/aaap\/"\}>\{term\.title\}<\/a>/);
  assert.match(read("../pages/index.astro"), /<Purpose \/>/);
  assert.match(read("../components/Footer.astro"), /\{ label: "AaaP – Assurance as a Platform", href: "\/aaap\/" \}/);
  assert.match(read("../config/site.ts"), /\{ label: "AaaP", href: "\/platform\/" \}/);
});

test("the vision of 2026-12-03, the same on the homepage and on Why Fistron, its title the term's link", () => {
  assert.equal(sections.vision.title, "Assurance as a Platform that elevates engineering potential");
  assert.equal(
    sections.vision.lead,
    "Assurance that elevates engineers' potential: software assured, not assumed, and people free to do the work they enjoy.",
  );
  assert.equal(
    sections.vision.intro,
    "Infrastructure became a platform, software became a service. Assurance is next. We see engineering where " +
      "assurance runs as a platform (AaaP): every change, release and service ships with proof anyone can check, " +
      "and engineers, no longer chasing failures, raise their potential and grow by focusing on the work they enjoy " +
      "and do best.",
  );
  assert.match(read("../pages/why-fistron.astro"), /<OurVision \/>/);
  assert.match(read("../sections/OurVision.astro"), /<a href=\{vision\.linkHref\}>\{vision\.title\}<\/a>/);
  // the term's own name and its definition stay
  assert.equal(sections.aaapDefinition.title, "Assurance as a Platform (AaaP)");
});
