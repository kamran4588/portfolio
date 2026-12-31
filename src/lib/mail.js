import { SITE } from "../content/site";

// Where the "Email me" buttons go: a new Gmail message in a new tab (a plain mailto link does nothing
// on computers without a mail app). SITE.footer.emailOpen: "gmail" (default) or "mailapp".
const F = SITE.footer;
export const mailLink = F.emailOpen === "mailapp"
  ? { href: `mailto:${F.email}` }
  : { href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(F.email)}`, target: "_blank", rel: "noopener noreferrer" };
