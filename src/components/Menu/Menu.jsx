import { useEffect, useRef, useState } from "react";
import { DesignToggle } from "../DesignSwitch/DesignSwitch";
import { externalProps, isExternal, openNavItem } from "../../lib/navItem";
import { SITE } from "../../content/site";

/* =========================================================
   MENU (phones) — the small button beside Resume. Opens a sheet
   under the header: the pages, then sound and the design switch.
   Used by both designs; each has its own Menu.css. (Creative shows
   GitHub instead of the pages, those are in its glass bar at the bottom.)
     const menu = useMenu();
     <MenuButton menu={menu} />  …inside the header's right side
     <MenuSheet menu={menu} pages active onNavigate sound={<SoundToggle />} />  …at the end of the header
   ========================================================= */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const sheet = useRef(null);

  // closes with a tap outside, Escape, or by scrolling on
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const outside = (e) => { if (!sheet.current?.contains(e.target) && !button.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const scroll = () => { if (Math.abs(window.scrollY - y) > 24) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll);
    };
  }, [open]);

  return { open, setOpen, button, sheet };
}

export function MenuButton({ menu }) {
  return (
    <button
      type="button"
      ref={menu.button}
      className={`menu-btn ${menu.open ? "is-open" : ""}`}
      aria-expanded={menu.open}
      aria-controls="menu-sheet"
      aria-label={menu.open ? "Close menu" : "Open menu"}
      onClick={() => menu.setOpen((o) => !o)}
    >
      <span className="menu-btn__bars" aria-hidden="true" />
    </button>
  );
}

export function MenuSheet({ menu, pages = false, active, onNavigate, sound }) {
  if (!menu.open) return null;
  const links = SITE.nav.filter(pages ? (i) => i.only !== "creative" : isExternal);
  return (
    <div className="menu" id="menu-sheet" ref={menu.sheet} data-no-heat>
      <nav className="menu__links" aria-label="Main">
        {links.map((item) => (
          <a
            key={item.id}
            className={`menu__row menu__link ${item.id === active ? "is-active" : ""}`}
            href={item.href}
            {...externalProps(item)}
            aria-current={item.id === active ? "page" : undefined}
            onClick={(e) => { menu.setOpen(false); openNavItem(item, e, onNavigate); }}
          >
            <span className={isExternal(item) ? "menu__as-is" : undefined}>{item.label}</span>
            {isExternal(item) && <span className="menu__note">{item.href.split("/").pop()}</span>}
          </a>
        ))}
      </nav>
      <div className="menu__row">{sound}</div>
      <div className="menu__row">
        <span>{SITE.menu.design}</span>
        <DesignToggle />
      </div>
    </div>
  );
}
