import ArrowLeft from "../../assets/icons/ArrowLeft";
import ArrowRight from "../../assets/icons/ArrowRight";

import "./HeroControls.scss";

interface HeroControlsProps {
  labels: string[];
  active: number;
  /** The active bar fills up while the slide is on; when it is full, the next one comes. */
  playing: boolean;
  /** Left out for visitors who asked for less motion: nothing moves by itself then. */
  onPlaying?: (playing: boolean) => void;
  /** Holds the clock without the visitor having paused it. */
  held: boolean;
  onSelect: (index: number) => void;
  onStep: (by: 1 | -1) => void;
}

const HeroControls = ({ labels, active, playing, onPlaying, held, onSelect, onStep }: HeroControlsProps) => (
  <div className="hero-controls">
    <div className="hero-bars">
      {labels.map((label, index) => (
        <button type="button" key={label} onClick={() => onSelect(index)} aria-label={`Slide ${index + 1}: ${label}`} aria-current={index === active || undefined}>
          {index === active && (
            <span
              className={onPlaying && playing ? "running" : undefined}
              style={{ animationPlayState: held ? "paused" : undefined }}
              onAnimationEnd={() => onStep(1)}
            />
          )}
        </button>
      ))}
    </div>
    <div className="hero-steps">
      {onPlaying && (
        <button type="button" onClick={() => onPlaying(!playing)} aria-label={playing ? "Pause slides" : "Play slides"}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5l11 7-11 7z"} />
          </svg>
        </button>
      )}
      <button type="button" onClick={() => onStep(-1)} aria-label="Previous slide">
        <ArrowLeft />
      </button>
      <button type="button" onClick={() => onStep(1)} aria-label="Next slide">
        <ArrowRight />
      </button>
    </div>
  </div>
);

export default HeroControls;
