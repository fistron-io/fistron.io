import { getCollection, type CollectionEntry } from "astro:content";

/** The legal pages (src/content/en/legal/*.md) in their order, each at /legal/<id>/. */
export async function legalPages(): Promise<CollectionEntry<"legal">[]> {
  return (await getCollection("legal")).sort((a, b) => a.data.order - b.data.order);
}

export const legalHref = (id: string) => `/legal/${id}/`;
