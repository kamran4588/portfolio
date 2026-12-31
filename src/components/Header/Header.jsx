import { useEffect, useRef, useState } from "react";
import Nav from "../Nav/Nav";
import BrandTooltip from "../BrandTooltip/BrandTooltip";
import ResumeButton from "../ResumeButton/ResumeButton";
import SoundToggle from "../SoundToggle/SoundToggle";
import { MenuButton, MenuSheet, useMenu } from "../Menu/Menu";
import useMedia, { PHONE } from "../../hooks/useMedia";
import { SITE } from "../../content/site";
import "../Menu/Menu.css";
import "./Header.css";

const NAV = SITE.nav.filter((i) => i.only !== "creative");      // GitHub is a logo in the hero here

/* =========================================================
   HEADER — logo + name, nav, resume, sound. Text only.
   Phones: name, resume and a menu button that holds the rest.
   ========================================================= */
export default function Header({ page = "home" }) {
  // other pages: their own nav item stays lit · home: start on the section in the URL (/#works → Works)
  const [active, setActive] = useState(() =>
    page === "home" ? (SITE.nav.find((i) => i.href && i.href === window.location.hash)?.id || "home") : page);

  // scroll spy (home): a section is current once its top reaches the upper third of the screen
  useEffect(() => {
    if (page !== "home") return;
    const sections = SITE.nav.map((n) => document.getElementById(n.id)).filter(Boolean);
    if (!sections.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let current = sections[0].id;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el.id;
      setActive(current);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [page]);

  const phone = useMedia(PHONE);
  const menu = useMenu();
  const onNavigate = (item) => setActive(item.id);

  // the note under the name: hover (mouse), focus (keyboard) or tap (touch)
  const [tipOpen, setTipOpen] = useState(false);
  const brandRef = useRef(null);
  const lastPointer = useRef("mouse");
  useEffect(() => {
    if (!tipOpen || lastPointer.current === "mouse") return;
    const outside = (e) => { if (!brandRef.current?.contains(e.target)) setTipOpen(false); };
    const auto = setTimeout(() => setTipOpen(false), 4000);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("pointerdown", outside); clearTimeout(auto); };
  }, [tipOpen]);

  return (
    <header className="header" data-no-heat>
      <div className="wrap split header__in">
        <a
          className="header__brand"
          href={page === "home" ? "#home" : "/"}
          data-float="0.7"
          aria-label={`${SITE.brandName}, home`}
          aria-describedby="brand-tip"
          ref={brandRef}
          onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setTipOpen(true); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setTipOpen(false); }}
          onClick={(e) => {
            // touch: a tap shows the note instead of following the link (Home is in the nav)
            if (lastPointer.current !== "mouse") { e.preventDefault(); setTipOpen((o) => !o); }
          }}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setTipOpen(true)}
          onBlur={() => { if (lastPointer.current === "mouse") setTipOpen(false); }}
        >
          <img className="header__logo" src={SITE.logo} alt="" />
          <span className="header__name">{SITE.brandName}</span>
          <BrandTooltip open={tipOpen} id="brand-tip" lines={SITE.brandTooltip} />
        </a>

        <div className="header__bar">
          {!phone && <Nav items={NAV} active={active} onNavigate={onNavigate} data-float="0.5" />}
          <div className="header__actions">
            <ResumeButton href={SITE.resumeUrl} data-float="0.6" />
            {phone ? <MenuButton menu={menu} /> : <SoundToggle data-float="0.8" />}
          </div>
        </div>
      </div>
      {phone && <MenuSheet menu={menu} pages active={active} onNavigate={onNavigate} sound={<SoundToggle />} />}
    </header>
  );
}
