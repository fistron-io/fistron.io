// A content text's **terms** in bold (the page of the term AaaP): the text split
// into its plain and its bold parts, the bold ones odd. Nothing else is markup,
// and the page escapes every part as text.

/**
 * The parts of ``text`` between its pairs of ``**``: even ones plain, odd ones bold.
 * @param {string} text
 * @returns {string[]}
 */
export function emphasised(text) {
  return text.split("**");
}
