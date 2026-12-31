import "./MobileBurger.scss";

interface MobileBurgerProps {
  menuActive: boolean;
  handleClick: () => void;
}

const MobileBurger = ({ menuActive, handleClick }: MobileBurgerProps) => {
  return (
    <button
      type="button"
      className={menuActive ? "burger-menu open" : "burger-menu"}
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
