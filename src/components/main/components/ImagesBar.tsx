import "./ImagesBar.scss";

interface ImagesBarProps {
  count: number;
  active: number;
  onSelect: (index: number) => void;
}

const ImagesBar = ({ count, active, onSelect }: ImagesBarProps) => {
  return (
    <div className="images-bar-wrapper">
      <div className="bar">
        {Array.from({ length: count }, (_, index) => (
          <button
            type="button"
            className={`image-box ${index === active ? "active" : "disabled"}`}
            onClick={() => onSelect(index)}
            aria-label={`Slide ${index + 1}`}
            aria-current={index === active}
            key={index}
          />
        ))}
      </div>
    </div>
  );
};

export default ImagesBar;
