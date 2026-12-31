import "./PixelButton.css";

/* =========================================================
   BUTTON — the site's one solid button (the old pixel-glitch
   version is in git history).
     <PixelButton href="/x">Label</PixelButton>            → <a>
     <PixelButton onClick={fn}>Label</PixelButton>         → <button>
     <PixelButton variant="light">Label</PixelButton>      → soft grey
   ========================================================= */
export default function PixelButton({ href, children, className = "", variant = "dark", ...rest }) {
  const Tag = href ? "a" : "button";
  const tagProps = href ? { href } : { type: "button" };
  return (
    <Tag className={`btn btn--${variant} ${className}`.trim()} {...tagProps} {...rest}>
      {children}
    </Tag>
  );
}
