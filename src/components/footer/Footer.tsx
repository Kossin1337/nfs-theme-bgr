import type { ReactNode } from "react";
import { Link } from "react-router";

import Facebook from "../../assets/icons/Facebook";
import Instagram from "../../assets/icons/Instagram";
import TikTok from "../../assets/icons/TikTok";
import { SOCIAL_LINKS } from "../../data/site";
import Logo from "../logo/Logo";
import { Seen } from "../reveal/Reveal";

import "./Footer.scss";

const SOCIALS: { id: keyof typeof SOCIAL_LINKS; label: string; icon: ReactNode }[] = [
  { id: "instagram", label: "Instagram", icon: <Instagram /> },
  { id: "facebook", label: "Facebook", icon: <Facebook /> },
  { id: "tiktok", label: "TikTok", icon: <TikTok /> },
];

const Footer = () => {
  return (
    <Seen as="footer" className="footer-wrapper" amount={0.2}>
      <div className="footer">
        <Link className="title" to="/" aria-label="OG Garage, back to the start">
          <Logo />
        </Link>
        <div className="icons">
          {SOCIALS.map(({ id, label, icon }) =>
            SOCIAL_LINKS[id] ? (
              <a key={id} className={`social-icon ${id}`} href={SOCIAL_LINKS[id]} target="_blank" rel="noreferrer" aria-label={label}>
                {icon}
              </a>
            ) : (
              // No address yet (see data/site.ts): shown as a plain badge, not announced or styled as a link.
              <div key={id} className={`social-icon ${id}`} aria-hidden="true">
                {icon}
              </div>
            )
          )}
        </div>
      </div>
      <p className="legal">
        OG Garage is an independent rental company, not affiliated with or endorsed by any car manufacturer. Brand
        names and marks belong to their owners and only identify the vehicles. 3D models by
        independent artists, used under open licences: <Link to="/credits">credits</Link>.
      </p>
    </Seen>
  );
};

export default Footer;
