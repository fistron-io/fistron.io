// The same page can appear in both menus. Keep links stable when groups move.
export function workPage(mode, page) {
  const name = page.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase();
  return "work-" + mode + "-" + name.replace(/[^a-z0-9]+/g, "-");
}
