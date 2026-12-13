import { useEffect, useId, useRef, useState } from "react";
import Nav from "../Nav/Nav";
import BrandTooltip from "../BrandTooltip/BrandTooltip";
import ResumeButton from "../ResumeButton/ResumeButton";
import SoundToggle from "../SoundToggle/SoundToggle";
import { makeHeaderMap, supportsRefraction } from "../GlassNav/liquidGlass";
import { SITE } from "../../content/site";
import "./Header.css";

/* =========================================================
   HEADER
   The whole bar is a curved glass lens: anything passing
   underneath gets pulled up and bent (like the reference).
   ========================================================= */
export default function Header() {
  const headerRef = useRef(null);
  const filterRef = useRef(null);
  const imageRef = useRef(null);
  const lensId = "lens" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [active, setActive] = useState("home");
  const [tipOpen, setTipOpen] = useState(false);

  // scroll spy: a section becomes active once its top reaches the upper third of the screen
  useEffect(() => {
    const sections = SITE.nav.map((n) => document.getElementById(n.id)).filter(Boolean);
    if (!sections.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let current = sections[0].id;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el.id;
      // at the very bottom of the page, the last section wins
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections[sections.length - 1].id;
      setActive(current);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  // small grace period so the bubble doesn't close while moving from the name onto it
  const tipTimer = useRef(0);
  const openTip = () => { clearTimeout(tipTimer.current); setTipOpen(true); };
  const closeTip = () => { clearTimeout(tipTimer.current); tipTimer.current = setTimeout(() => setTipOpen(false), 220); };
  useEffect(() => () => clearTimeout(tipTimer.current), []);
  // phones: tap the logo/name to toggle the bubble; tap elsewhere or wait 4s to close
  const brandRef = useRef(null);
  const lastPointer = useRef("mouse");
  useEffect(() => {
    if (!tipOpen || lastPointer.current === "mouse") return;
    const outside = (e) => { if (!brandRef.current?.contains(e.target)) setTipOpen(false); };
    const auto = setTimeout(() => setTipOpen(false), 4000);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("pointerdown", outside); clearTimeout(auto); };
  }, [tipOpen]);

  // rebuild the lens map whenever the header size changes
  useEffect(() => {
    if (!supportsRefraction) return;
    let timer = 0;
    const build = () => {
      const r = headerRef.current.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return;
      // build at half size (fast), stretched to full size by the filter
      imageRef.current.setAttribute("href", makeHeaderMap(Math.ceil(w / 2), Math.ceil(h / 2)));
      for (const el of [filterRef.current, imageRef.current]) {
        el.setAttribute("width", w);
        el.setAttribute("height", h);
      }
    };
    build();
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(build, 150); });
    ro.observe(headerRef.current);
    return () => { ro.disconnect(); clearTimeout(timer); };
  }, []);

  return (
    <header className="header" ref={headerRef} data-no-heat>
      <div
        className={`header__lens ${supportsRefraction ? "" : "is-frosted"}`}
        style={supportsRefraction ? { backdropFilter: `url(#${lensId})`, WebkitBackdropFilter: `url(#${lensId})` } : undefined}
        aria-hidden="true"
      />

      <a
        className="header__brand reveal"
        style={{ "--d": 0 }}
        href="#home"
        data-float="0.7"
        aria-label={`${SITE.brandName}, home`}
        aria-describedby="brand-tip"
        ref={brandRef}
        onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") openTip(); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") closeTip(); }}
        onClick={(e) => {
          // touch / pen: a tap toggles the bubble instead of following the link
          if (lastPointer.current !== "mouse") {
            e.preventDefault();
            clearTimeout(tipTimer.current);
            setTipOpen((o) => !o);
          }
        }}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && openTip()}
        onBlur={() => { if (lastPointer.current === "mouse") closeTip(); }}
      >
        <img className="header__logo" src={SITE.logo} alt="" />
        <span className="header__name">{SITE.brandName}</span>
        {/* the bubble lives inside the link, so hovering it counts as hovering the name */}
        <BrandTooltip open={tipOpen} id="brand-tip" lines={SITE.brandTooltip} />
      </a>

      <Nav
        className="header__nav reveal"
        style={{ "--d": 1 }}
        data-float="0.5"
        items={SITE.nav}
        active={active}
        onNavigate={(item) => setActive(item.id)}
      />

      <div className="header__actions reveal" style={{ "--d": 2 }}>
        <ResumeButton href={SITE.resumeUrl} data-float="0.6" />
        <SoundToggle data-float="0.8" />
      </div>

      <svg className="header__defs" aria-hidden="true" width="0" height="0">
        <filter id={lensId} ref={filterRef} x="0" y="0" width="1440" height="90"
                filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={imageRef} x="0" y="0" width="1440" height="90" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="70" xChannelSelector="R" yChannelSelector="G" result="bent" />
          <feGaussianBlur in="bent" stdDeviation="1.2" />
        </filter>
      </svg>
    </header>
  );
}
