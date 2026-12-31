import { navigate } from "./pageTransition";

/* What clicking a menu item does (SITE.nav). Shared by the header and the phone menu. */
export const isExternal = (item) => /^https?:/.test(item.href || "");
export const externalProps = (item) =>
  isExternal(item) && { target: "_blank", rel: "noopener noreferrer", "aria-label": `${item.label} (opens in a new tab)` };

export function openNavItem(item, e, onNavigate) {
  if (isExternal(item)) return;                           // GitHub: the link opens its own tab, the marker stays here
  const id = item.href?.startsWith("#") ? item.href.slice(1) : null;
  onNavigate?.(item, e);
  if (!id) return;                                        // a real page (e.g. /about): the link opens it
  e.preventDefault();
  const target = document.getElementById(id);
  if (!target) { navigate("/" + item.href); return; }     // on another page: go home, to that section
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", item.href);
}
