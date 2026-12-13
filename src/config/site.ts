/** Site-wide settings: names, URLs and navigation. */

export type ServiceKey = "app" | "docs" | "support" | "openSource" | "demo" | "githubApp";

/**
 * A link inside this site, or one of the separate services. `menu` makes it a
 * drop-down: "solutions" lists the solutions by their group.
 */
export type NavItem = { label: string; href?: string; service?: ServiceKey; menu?: "solutions" };

export const site = {
  name: "Fistron",
  url: "https://fistron.io",
  description:
    "Fistron, the end-to-end autonomous Assurance as a Platform (AaaP): it orchestrates the tools you already run to deliver quality and compliance, under your control, with proof auditors accept. Assured, not assumed.",
  /** The motto, shown under the category in the footer. */
  slogan: "Assured, not assumed.",
  /** The category: the page title and the footer lead with it. */
  category: "End-to-end autonomous Assurance as a Platform (AaaP)",

  /**
   * Who runs the site and sells Fistron: shown in the footer of every page and on
   * /legal/ (the founder's handover of 2026-11-28). The one public address for contact,
   * support, complaints, refunds and privacy requests; vulnerabilities go to
   * security@fistron.io.
   */
  operator: {
    name: "KEYSTAR TECHNOLOGY, spol.\u00a0s\u00a0r.o.", // the legal form kept on one line
    address: "Chrlické náměstí 65/1, 643 00 Brno-Chrlice, Czech Republic",
    companyId: "60727616",
    vatId: "CZ60727616",
    register: "Registered in the Commercial Register kept by the Regional Court in Brno, section C, file 17132",
    email: "fistron-support@keystartechnology.cz",
  },

  /** Small jokes outside the main story. */
  footerNote: "No flaky tests were harmed in the making of this website. A few were caught.",
  consoleMessage: [
    "Hi, developer. Fištrónek checked this console.",
    "0 errors, 0 warnings, 0 flaky tests.",
    "Your own pipeline? We'd need evidence for that.",
    "The docs are at docs.fistron.io.",
  ],

  /**
   * Separate services on their own hosts. While `live` is false the site shows
   * the name with "Coming soon" instead of a link. Set it to true once the
   * host is up.
   */
  services: {
    app: { url: "https://app.fistron.io", live: true },
    docs: { url: "https://docs.fistron.io", live: true },
    /** Until it runs, the footer's Support opens the page /support/ (2026-11-29). */
    support: { url: "https://support.fistron.io", live: false },
    openSource: { url: "https://fistron.org", live: false },
    /** The demo (Fistron ADR 0122): every page with invented data, without an account. */
    demo: { url: "https://demo.fistron.io", live: false },
    /**
     * Fistron for GitHub (Fistron ADR 0225 step 11): the control plane's way to the
     * GitHub App's installation page, at the pilots' address, where a pilot runs until it
     * pays. Beside the Pilot form while live; live once the App is registered there. A
     * preview build for the end-to-end test against staging sets PUBLIC_GITHUB_APP_URL to
     * staging's, which shows the button leading there.
     */
    githubApp: import.meta.env.PUBLIC_GITHUB_APP_URL
      ? { url: String(import.meta.env.PUBLIC_GITHUB_APP_URL), live: true }
      : { url: "https://pilot-app.fistron.io/github/install", live: false },
  },

  nav: [
    { label: "Solutions", href: "/solutions/", menu: "solutions" },
    { label: "Why Fistron", href: "/why-fistron/" },
    { label: "AaaP", href: "/platform/" },
    { label: "Roadmap", href: "/roadmap/" },
    { label: "Partners", href: "/partners/" },
    { label: "Pricing", href: "/pricing/" },
    { label: "Docs", service: "docs" },
  ] as NavItem[],

  /** The columns of the Solutions menu, in order; each solution names its group. */
  solutionGroups: [
    { id: "quality", label: "Quality and delivery" },
    { id: "compliance", label: "Compliance, certifications and sovereignty" },
    { id: "control", label: "Control and capacity" },
    { id: "growth", label: "Readiness and growth" },
  ],

  /**
   * Whether search engines may index the site: robots.txt allows crawling and
   * names the sitemap, and no page says noindex. On by default, so removing
   * Cloudflare Access is the only step to go public (while Access protects
   * the site, no crawler reaches it); a preview build sets
   * PUBLIC_INDEXABLE=false.
   */
  indexable: import.meta.env.PUBLIC_INDEXABLE !== "false",

  /**
   * The Pilot form (Fistron ADR 0122): "/api/pilot", the forms' Worker
   * (forms/worker.mjs), which passes it on to the control plane's pilots. While
   * undefined, the form says pilots open soon instead of sending anything. Open
   * since the control plane's pilots are and the Worker has PILOT_FORM_KEY (the
   * founder's decision of 2026-11-30).
   */
  trialFormAction: "/api/pilot" as string | undefined,
};
