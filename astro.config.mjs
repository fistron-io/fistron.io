// @ts-check
import { defineConfig } from "astro/config";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: "https://fistron.io",
  // Static HTML only: no server, works on any static host.
  output: "static",
  // Each page carries its own styles: a page never stands without them when its
  // stylesheet's file is not where the page says (a page of an earlier deployment
  // still cached, or a deployment's files not all there yet). The CSP allows the
  // inline styles already; scripts, fonts and images stay files.
  build: { inlineStylesheets: "always" },
  // English only for now; add locales here when translations arrive.
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },
});
