import "./Loader.scss";

const PUFFS = 16;

/** Car drifting in circles, leaving smoke behind. */
interface LoaderProps {
  label?: string;
  /** A small one, for a button or a caption. */
  compact?: boolean;
}

const Loader = ({ label = "Loading", compact = false }: LoaderProps) => {
  return (
    <div className={compact ? "loader compact" : "loader"} role="status" aria-label={label}>
      <svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        {Array.from({ length: PUFFS }, (_, i) => (
          <g key={i} transform={`rotate(${(i / PUFFS) * 360} 160 160)`}>
            <circle className="puff" cx="160" cy="40" r="6" style={{ animationDelay: `${(i / PUFFS) * 2 - 2}s` }} />
          </g>
        ))}
        <g className="car">
          <path
            transform="translate(137 29) rotate(14 23 11)"
            d="M45.6,16.9l0-11.4c0-3-1.5-5.5-4.5-5.5L3.5,0C0.5,0,0,1.5,0,4.5l0,13.4c0,3,0.5,4.5,3.5,4.5l37.6,0C44.1,22.4,45.6,19.9,45.6,16.9z M31.9,21.4l-23.3,0l2.2-2.6l14.1,0L31.9,21.4z M34.2,21c-3.8-1-7.3-3.1-7.3-3.1l0-13.4l7.3-3.1C34.2,1.4,37.1,11.9,34.2,21z M6.9,1.5c0-0.9,2.3,3.1,2.3,3.1l0,13.4c0,0-0.7,1.5-2.3,3.1C5.8,19.3,5.1,5.8,6.9,1.5z M24.9,3.9l-14.1,0L8.6,1.3l23.3,0L24.9,3.9z"
          />
        </g>
      </svg>
    </div>
  );
};

export default Loader;
