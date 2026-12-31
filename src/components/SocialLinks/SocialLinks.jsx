import { SITE } from "../../content/site";
import "./SocialLinks.css";

/* =========================================================
   SOCIAL LINKS — the logos in the hero, beside "Open to internships".
   Which ones, and in what order: SITE.heroSocials (src/content/site.js).
   The addresses come from the footer and the menu, so each one is written once.
   Logos: Phosphor Icons (LinkedIn, Instagram) and GitHub's Octicons, both MIT.
   ========================================================= */
const LOGOS = {
  linkedin: { name: "LinkedIn", box: 256, d: "M216,24H40A16,16,0,0,0,24,40V216a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V40A16,16,0,0,0,216,24ZM96,176a8,8,0,0,1-16,0V112a8,8,0,0,1,16,0ZM88,96a12,12,0,1,1,12-12A12,12,0,0,1,88,96Zm96,80a8,8,0,0,1-16,0V140a20,20,0,0,0-40,0v36a8,8,0,0,1-16,0V112a8,8,0,0,1,15.79-1.78A36,36,0,0,1,184,140Z" },
  instagram: { name: "Instagram", box: 256, d: "M176,24H80A56.06,56.06,0,0,0,24,80v96a56.06,56.06,0,0,0,56,56h96a56.06,56.06,0,0,0,56-56V80A56.06,56.06,0,0,0,176,24ZM128,176a48,48,0,1,1,48-48A48.05,48.05,0,0,1,128,176Zm60-96a12,12,0,1,1,12-12A12,12,0,0,1,188,80Zm-28,48a32,32,0,1,1-32-32A32,32,0,0,1,160,128Z" },
  github: { name: "GitHub", box: 24, d: "M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943" },
};

const ALL = [...SITE.footer.socials.lines.flat(), ...SITE.nav];
const LINKS = (SITE.heroSocials || [])
  .map((id) => ({ id, ...LOGOS[id], href: ALL.find((l) => l.label.toLowerCase() === id)?.href }))
  .filter((l) => l.d && l.href);

export default function SocialLinks(props) {
  if (!LINKS.length) return null;
  return (
    <div className="socials" {...props}>
      {LINKS.map((l) => (
        <a key={l.id} className={`socials__link socials__link--${l.id}`} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.name} title={l.name}>
          <svg viewBox={`0 0 ${l.box} ${l.box}`} fill="currentColor" aria-hidden="true"><path d={l.d} /></svg>
        </a>
      ))}
    </div>
  );
}
