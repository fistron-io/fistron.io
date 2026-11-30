import { getCollection, type CollectionEntry } from "astro:content";

/** The legal pages (src/content/en/legal/*.md) in their order, each at /legal/<id>/. */
export async function legalPages(): Promise<CollectionEntry<"legal">[]> {
  return (await getCollection("legal")).sort((a, b) => a.data.order - b.data.order);
}

export const legalHref = (id: string) => `/legal/${id}/`;

/** The day a final text takes effect, as the pages say it: "1 December 2026". */
export const effectiveDay = (day: Date | null | undefined, locale = "en-GB") =>
  day?.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
