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
  const navSlotRef = useRef(null);
  const navLayerRef = useRef(null);

  // keep the visible nav layer exactly on top of its (invisible) slot in the header
  useEffect(() => {
    const place = () => {
      const slot = navSlotRef.current, layer = navLayerRef.current;
      if (!slot || !layer) return;
      const r = slot.getBoundingClientRect();
      layer.style.left = r.left + "px";
      layer.style.top = r.top + "px";
      layer.style.width = r.width + "px";
      layer.style.height = r.height + "px";
    };
    navSlotRef.current?.setAttribute("inert", "");   // the copy can't be focused or clicked
    place();
    const ro = new ResizeObserver(place);
    ro.observe(navSlotRef.current);
    ro.observe(headerRef.current);
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); };
  }, []);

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
    <>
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

      {/* invisible copy: holds the nav's place in the header layout */}
      <div className="header__nav header__nav-slot" ref={navSlotRef} aria-hidden="true">
        <Nav items={SITE.nav} active={active} />
      </div>

      <div className="header__actions reveal" style={{ "--d": 2 }}>
        <ResumeButton href={SITE.resumeUrl} data-float="0.6" />
        <SoundToggle data-float="0.8" />
      </div>

      <svg className="header__defs" aria-hidden="true" width="0" height="0">
        <filter id={lensId} ref={filterRef} x="0" y="0" width="1440" height="90"
                filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={imageRef} x="0" y="0" width="1440" height="90" preserveAspectRatio="none" result="map" />
          {/* glass: strong bend + slight colour fringe, barely any blur */}
          <feDisplacementMap in="SourceGraphic" in2="map" scale="84" xChannelSelector="R" yChannelSelector="G" result="dr" />
          <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="92" xChannelSelector="R" yChannelSelector="G" result="dg" />
          <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="100" xChannelSelector="R" yChannelSelector="G" result="db" />
          <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" result="rgb" />
          <feGaussianBlur in="rgb" stdDeviation="0.35" />
        </filter>
      </svg>
    </header>

    {/* the visible nav lives in its own top layer so it can blend ("difference")
        with whatever scrolls behind the glass — always readable */}
    <div className="nav-blend" ref={navLayerRef} data-no-heat>
      <Nav
        className="nav-blend__nav"
        data-float="0.5"
        items={SITE.nav}
        active={active}
        onNavigate={(item) => setActive(item.id)}
      />
    </div>
    </>
  );
}
