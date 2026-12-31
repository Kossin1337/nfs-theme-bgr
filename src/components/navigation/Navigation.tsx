import { type CSSProperties, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { useActiveSection } from "../../hooks/useActiveSection";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import Logo from "../logo/Logo";
import MobileBurger from "./components/MobileBurger";

import "./Navigation.scss";

/** `sections`: the parts of the home page during which this link is the current one. */
const LINKS = [
  { to: "/", label: "Home", sections: ["home"] },
  { to: "/#showroom", label: "Fleet", sections: ["showroom", "fleet"] },
  { to: "/#offer", label: "Offer", sections: ["offer", "how-it-works"] },
  { to: "/#about", label: "About Us", sections: ["about"] },
];
const SECTIONS = LINKS.flatMap(({ sections }) => sections);

// Keep in step with $nav-break in styles/_tokens.scss.
const NAV_BREAK = "(max-width: 960px)";

const Navigation = () => {
  const [open, setOpen] = useState(false);
  const isMobile = useMediaQuery(NAV_BREAK);
  const { pathname } = useLocation();
  const section = useActiveSection(SECTIONS, pathname);
  const menuOpen = isMobile && open;
  const close = () => setOpen(false);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("menu-open");
    };
  }, [menuOpen]);

  return (
    <nav className="navigation" aria-label="Main">
      <div className="mobile-wrapper">
        <Link className="logo" to="/" onClick={close} aria-label="OG Garage, home">
          <Logo />
        </Link>
        <MobileBurger menuActive={menuOpen} handleClick={() => setOpen((value) => !value)} />
      </div>
      <ul id="site-menu" className={menuOpen ? "menu open" : "menu"} inert={isMobile && !menuOpen}>
        {LINKS.map(({ to, label, sections }, i) => {
          const active = section !== null && sections.includes(section);
          return (
            <li className="menu-item" key={to} style={{ "--i": i } as CSSProperties}>
              <Link to={to} onClick={close} className={active ? "active" : undefined} aria-current={active ? "location" : undefined}>
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
        <li className="menu-item" style={{ "--i": LINKS.length } as CSSProperties}>
          <NavLink to="/contact" onClick={close}>
            <span>Contact</span>
          </NavLink>
        </li>
      </ul>
    </nav>
  );
};

export default Navigation;
