import type { APIRoute } from "astro";
import { site } from "../config/site";

/** robots.txt: crawling allowed with the sitemap, or none for a preview build (site.indexable). */
export const GET: APIRoute = () =>
  new Response(
    site.indexable ? `User-agent: *\nAllow: /\nDisallow: /checkout/\n\nSitemap: ${site.url}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n",
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
