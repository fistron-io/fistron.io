// The pricing page's table of plans (src/pages/pricing.astro).

/**
 * A tier's price note as the head of the table shows it under the price: the
 * part before the first ";" ("a month, or EUR 144 a year; no commitment"
 * becomes "a month, or EUR 144 a year"), the tier's card has the rest.
 * @param {string} note
 * @returns {string}
 */
export function shortPriceNote(note) {
  return note.split(";")[0].trim();
}

/**
 * Whether a tier's line names something in development: Fištrónek works
 * beside it (the brand's pose "working").
 * @param {string} line
 * @returns {boolean}
 */
export function inDevelopment(line) {
  return /\bin development\b/i.test(line);
}

/**
 * An amount as the site writes it: "EUR 2,400".
 * @param {number} amount
 */
export function eur(amount) {
  return `EUR ${amount.toLocaleString("en", { maximumFractionDigits: 2 })}`;
}

/**
 * What a number of active committers pays at a plan's price per committer, at least the
 * plan's fewest priced: Team's 3 active committers a month are "EUR 75". None when the
 * core has no such price. Every price is in EUR (the founder, 2026-12-03): Paddle's
 * checkout may show it in the buyer's currency, converted at its rate.
 * @param {Record<string, any> | null | undefined} price the core's price of the plan (plans.json)
 * @param {"monthly_per_committer" | "yearly_per_committer"} key
 * @param {number} committers
 * @returns {string | undefined}
 */
export function committersPay(price, key, committers) {
  const each = price?.[key];
  if (typeof each !== "number") return undefined;
  return eur(Math.max(committers, price?.minimum_committers ?? 0) * each);
}
