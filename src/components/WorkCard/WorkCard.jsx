import CoverPixels from "../CoverPixels/CoverPixels";
import "./WorkCard.css";

/* =========================================================
   WORK CARD — cover, project name + domain/year, description
   Shows a grey placeholder until `cover` has an image path.
   ========================================================= */
export default function WorkCard({ title, domain, year, description, cover, href = "#", index = 0, ...rest }) {
  return (
    <a className="work-card" href={href} style={{ "--i": index }} {...rest}>
      <div className="work-card__cover">
        {cover ? (
          <img src={cover} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="work-card__placeholder">Cover Page of Project</span>
        )}
        {/* hover: pixel blocks at the corners, coloured from the image */}
        <CoverPixels src={cover} />
      </div>
      <div className="work-card__meta">
        <h3 className="work-card__title">{title}</h3>
        <span className="work-card__domain">{domain}, {year}</span>
      </div>
      <p className="work-card__desc">{description}</p>
    </a>
  );
}
