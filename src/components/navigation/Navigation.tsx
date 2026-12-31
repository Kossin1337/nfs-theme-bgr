import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { useActiveSection } from "../../hooks/useActiveSection";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import Logo from "../logo/Logo";
import MobileBurger from "./components/MobileBurger";
import { useNavMark } from "./useNavMark";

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

/** Pixels of scrolling after which the bar closes up. */
const COMPACT_AFTER = 40;

const Navigation = () => {
  const [open, setOpen] = useState(false);
  const isMobile = useMediaQuery(NAV_BREAK);
  const { pathname } = useLocation();
  const section = useActiveSection(SECTIONS, pathname);
  const menuOpen = isMobile && open;
  const close = () => setOpen(false);

  const { scrollY, scrollYProgress } = useScroll();
  const [compact, setCompact] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > COMPACT_AFTER));

  // The bar under the words marks the current section, and follows the pointer while it is over the menu.
  const menu = useRef<HTMLUListElement>(null);
  const [pointedAt, setPointedAt] = useState<string>();
  const current = LINKS.find(({ sections }) => section !== null && sections.includes(section))?.to;
  useNavMark(menu, pointedAt ?? current);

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
    <nav className={["navigation", compact && "compact", menuOpen && "menu-shown"].filter(Boolean).join(" ")} aria-label="Main">
      <Link className="logo" to="/" onClick={close} aria-label="OG Garage, home">
        <Logo />
      </Link>
      <MobileBurger menuActive={menuOpen} handleClick={() => setOpen((value) => !value)} />
      <ul id="site-menu" ref={menu} className={menuOpen ? "menu open" : "menu"} inert={isMobile && !menuOpen} onPointerLeave={() => setPointedAt(undefined)}>
        {LINKS.map(({ to, label }, i) => (
          <li className="menu-item" key={to} style={{ "--i": i } as CSSProperties} onPointerEnter={({ pointerType }) => pointerType === "mouse" && setPointedAt(to)}>
            <Link to={to} onClick={close} className={to === current ? "active" : undefined} aria-current={to === current ? "location" : undefined}>
              <span data-to={to}>{label}</span>
            </Link>
          </li>
        ))}
        <li className="menu-item contact-item" style={{ "--i": LINKS.length } as CSSProperties} onPointerEnter={() => setPointedAt(undefined)}>
          <NavLink to="/contact" onClick={close}>
            <span>Contact</span>
          </NavLink>
        </li>
      </ul>
      <motion.i className="nav-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
    </nav>
  );
};

export default Navigation;
