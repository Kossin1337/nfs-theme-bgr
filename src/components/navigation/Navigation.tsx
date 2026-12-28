import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router";

import { useMediaQuery } from "../../hooks/useMediaQuery";
import { navMobileVariants, navVariants } from "../../utils/motion";
import ContactButton from "./components/ContactButton";
import MobileBurger from "./components/MobileBurger";

import "./Navigation.scss";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/#showroom", label: "Fleet" },
  { to: "/#offer", label: "Offer" },
  { to: "/#about", label: "About Us" },
];

// Keep in step with $nav-break in styles/_tokens.scss.
const NAV_BREAK = "(max-width: 960px)";

const Navigation = () => {
  const [open, setOpen] = useState(false);
  const isMobile = useMediaQuery(NAV_BREAK);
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

  const items = (
    <>
      {LINKS.map(({ to, label }) => (
        <li className="menu-item" key={to}>
          <Link to={to} onClick={close}>
            {label}
          </Link>
        </li>
      ))}
      <li className="menu-item special">
        <NavLink to="/contact" onClick={close}>
          <ContactButton />
        </NavLink>
      </li>
    </>
  );

  return (
    <motion.nav
      className="navigation"
      aria-label="Main"
      initial="hidden"
      animate="visible"
      variants={navVariants}
    >
      <div className="mobile-wrapper">
        <div className="logo">
          <Link to="/" onClick={close}>
            <span className="logo-text">BGR GARAGE</span>
          </Link>
        </div>
        <MobileBurger menuActive={menuOpen} handleClick={() => setOpen((value) => !value)} />
      </div>
      {isMobile ? (
        <motion.ul
          key="mobile"
          id="site-menu"
          className="menu"
          initial="hidden"
          animate={menuOpen ? "visible" : "hidden"}
          variants={navMobileVariants}
          inert={!menuOpen}
        >
          {items}
        </motion.ul>
      ) : (
        <ul key="desktop" className="menu">
          {items}
        </ul>
      )}
    </motion.nav>
  );
};

export default Navigation;
