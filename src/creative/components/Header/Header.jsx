import { useEffect, useId, useMemo, useRef, useState } from "react";
import Nav from "../Nav/Nav";
import BrandTooltip from "../BrandTooltip/BrandTooltip";
import ResumeButton from "../ResumeButton/ResumeButton";
import SoundToggle from "../SoundToggle/SoundToggle";
import { makeHeaderMap, makePillMap, supportsRefraction } from "../GlassNav/liquidGlass";
import { MenuButton, MenuSheet, useMenu } from "../../../components/Menu/Menu";
import useMedia, { PHONE } from "../../../hooks/useMedia";
import { isExternal } from "../../../lib/navItem";
import { SITE } from "../../content/site";
import "../Menu/Menu.css";
import "./Header.css";

/* =========================================================
   HEADER
   The whole bar is a curved glass lens: anything passing
   underneath gets pulled up and bent (like the reference).
   ========================================================= */
export default function Header({ page = "home" }) {
  const headerRef = useRef(null);
  const filterRef = useRef(null);
  const imageRef = useRef(null);
  const lensId = "lens" + useId().replace(/[^a-zA-Z0-9]/g, "");
  // other pages: their own nav item stays lit · home: start on the section in the URL (/#works → Works),
  // so arriving from another page the line is already where it stretched to
  const [active, setActive] = useState(() =>
    page === "home" ? (SITE.nav.find((i) => i.href && i.href === window.location.hash)?.id || "home") : page);
  const [tipOpen, setTipOpen] = useState(false);
  // phones: GitHub, sound and the design switch are in the menu beside Resume, the pill keeps the pages
  const phone = useMedia(PHONE);
  const menu = useMenu();
  const items = useMemo(() => (phone ? SITE.nav.filter((i) => !isExternal(i)) : SITE.nav), [phone]);
  const navSlotRef = useRef(null);
  const navLayerRef = useRef(null);

  const pillFilterRef = useRef(null);
  const pillImageRef = useRef(null);
  const pillId = "pill" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const pillSize = useRef("");

  // keep the visible nav layer exactly on top of its (invisible) slot in the header
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    const place = () => {
      const slot = navSlotRef.current, layer = navLayerRef.current;
      if (!slot || !layer) return;

      // phones: liquid-glass refraction inside the bottom pill (Chromium only)
      if (mobile.matches && supportsRefraction) {
        const w = Math.round(slot.offsetWidth), h = Math.round(slot.offsetHeight);
        if (w && h && pillSize.current !== w + "x" + h) {
          pillSize.current = w + "x" + h;
          pillImageRef.current.setAttribute("href", makePillMap(w, h, { bezel: 0.5, strength: 0.6, magnify: 0.05 }));
          for (const el of [pillFilterRef.current, pillImageRef.current]) { el.setAttribute("width", w); el.setAttribute("height", h); }
        }
        const f = `url(#${pillId}) blur(5px) saturate(1.35)`;   // light bend at the rim + soft frost
        slot.style.backdropFilter = f;
        slot.style.webkitBackdropFilter = f;
        slot.classList.add("is-refractive");
      } else {
        slot.style.backdropFilter = "";
        slot.style.webkitBackdropFilter = "";
        slot.classList.remove("is-refractive");
      }
      // phones: the nav layer is anchored by CSS to the same spot as the pill
      // (moves with it when the address bar slides) — no JS positioning
      if (mobile.matches) {
        for (const k of ["left", "top", "width", "height"]) layer.style[k] = "";
        return;
      }
      // desktop: line up with the nav copy inside the slot
      const r = (slot.querySelector(".nav") || slot).getBoundingClientRect();
      const lift = headerRef.current?.getBoundingClientRect().top || 0;   // ignore the header sliding away (it has its own slide)
      layer.style.left = r.left + "px";
      layer.style.top = r.top - lift + "px";
      layer.style.width = r.width + "px";
      layer.style.height = r.height + "px";
    };
    navSlotRef.current?.setAttribute("inert", "");   // the copy can't be focused or clicked
    place();
    const ro = new ResizeObserver(place);
    ro.observe(navSlotRef.current);
    ro.observe(headerRef.current);
    window.addEventListener("resize", place);
    mobile.addEventListener("change", place);
    document.fonts?.ready.then(place);
    // the pill slides up after the loader — keep the nav glued to it while it moves
    let follow = 0;
    const track = () => { place(); follow = requestAnimationFrame(track); };
    const onRun = () => { cancelAnimationFrame(follow); track(); };
    const onEnd = () => { cancelAnimationFrame(follow); place(); };
    const slotEl = navSlotRef.current;
    slotEl.addEventListener("transitionrun", onRun);
    slotEl.addEventListener("transitionend", onEnd);
    slotEl.addEventListener("transitioncancel", onEnd);
    return () => {
      ro.disconnect(); cancelAnimationFrame(follow);
      window.removeEventListener("resize", place); mobile.removeEventListener("change", place);
      slotEl.removeEventListener("transitionrun", onRun);
      slotEl.removeEventListener("transitionend", onEnd);
      slotEl.removeEventListener("transitioncancel", onEnd);
    };
  }, []);

  // inside Selected Works (home) or the work grid (playground): scrolling down slides the nav away,
  // scrolling up brings it back; leaving that area, or reaching the bottom of the page, brings it back
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY, away = false, raf = 0;
    const set = (v) => { if (v !== away) { away = v; root.classList.toggle("nav-away", v); } };
    const check = () => {
      raf = 0;
      const y = window.scrollY, dy = y - lastY;
      const line = headerRef.current?.offsetHeight || 80;
      const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 4;
      let inside;
      // home: Selected Works · playground: from the moment the cards (photo area) reach the nav
      const zone = document.getElementById("works") || document.querySelector(".pgpage__rows");
      if (!zone) { set(false); lastY = y; return; }
      const r = zone.getBoundingClientRect();
      inside = r.top < line && r.bottom > line;
      if (!inside || atBottom) set(false);                                 // outside, or reached the bottom → back
      else if (dy > 3) set(true);          // going down → away
      else if (dy < -3) set(false);        // going up → back
      if (Math.abs(dy) > 3) lastY = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); root.classList.remove("nav-away"); };
  }, []);

  // scroll spy: a section becomes active once its top reaches the upper third of the screen
  useEffect(() => {
    if (page !== "home") return;                          // only the home page has sections to follow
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

      {/* invisible copy: holds the nav's place (desktop header / phone glass pill) */}
      <div className="header__nav header__nav-slot" ref={navSlotRef} aria-hidden="true" data-no-heat>
        <Nav items={items} active={active} />
      </div>

      <div className="header__actions reveal" style={{ "--d": 2 }}>
        <ResumeButton href={SITE.resumeUrl} data-float="0.6" />
        {phone ? <MenuButton menu={menu} /> : <SoundToggle data-float="0.8" />}
      </div>
      {phone && <MenuSheet menu={menu} sound={<SoundToggle />} />}

      {/* liquid glass for the phone nav pill */}
      <svg className="header__defs" aria-hidden="true" width="0" height="0">
        <filter id={pillId} ref={pillFilterRef} x="0" y="0" width="300" height="44"
                filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={pillImageRef} x="0" y="0" width="300" height="44" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="18" xChannelSelector="R" yChannelSelector="G" result="dr" />
          <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="20" xChannelSelector="R" yChannelSelector="G" result="dg" />
          <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="22" xChannelSelector="R" yChannelSelector="G" result="db" />
          <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" />
        </filter>
      </svg>
      <svg className="header__defs" aria-hidden="true" width="0" height="0">
        <filter id={lensId} ref={filterRef} x="0" y="0" width="1440" height="90"
                filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={imageRef} x="0" y="0" width="1440" height="90" preserveAspectRatio="none" result="map" />
          {/* curved glass: up + outward stretch, slight colour fringe, light vertical smear (content stays visible) */}
          <feDisplacementMap in="SourceGraphic" in2="map" scale="112" xChannelSelector="R" yChannelSelector="G" result="dr" />
          <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="120" xChannelSelector="R" yChannelSelector="G" result="dg" />
          <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="128" xChannelSelector="R" yChannelSelector="G" result="db" />
          <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" result="rgb" />
          <feGaussianBlur in="rgb" stdDeviation="3.2 6" />
        </filter>
      </svg>
    </header>

    {/* the visible nav lives in its own top layer so it can blend ("difference")
        with whatever scrolls behind the glass — always readable */}
    <div className="nav-blend" ref={navLayerRef} data-no-heat>
      <Nav
        className="nav-blend__nav"
        data-float="0.5"
        items={items}
        active={active}
        onNavigate={(item) => setActive(item.id)}
      />
    </div>
    </>
  );
}
