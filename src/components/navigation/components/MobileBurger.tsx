import "./MobileBurger.scss";

interface MobileBurgerProps {
  menuActive: boolean;
  handleClick: () => void;
}

const MobileBurger = ({ menuActive, handleClick }: MobileBurgerProps) => {
  return (
    <button
      type="button"
      className={`icon burger-menu ${menuActive ? "open" : "disabled"}`}
      onClick={handleClick}
      aria-expanded={menuActive}
      aria-controls="site-menu"
      aria-label={menuActive ? "Close menu" : "Open menu"}
    >
      <span></span>
      <span></span>
      <span></span>
    </button>
  );
};

export default MobileBurger;
