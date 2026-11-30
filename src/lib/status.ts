import { parse } from "yaml";
import text from "../content/en/capabilities.yaml?raw";
import { capabilities, statusOf } from "./capabilities.mjs";

/** Each capability's one status (src/content/en/capabilities.yaml). */
export const CAPABILITIES = capabilities(parse(text));

export type Status = "available" | "in-development" | "planned";

/** A capability's status, for a page that names it outside the content's files (a section's badge). */
export const statusOfCapability = (id: string) => statusOf(CAPABILITIES, id) as Status;
