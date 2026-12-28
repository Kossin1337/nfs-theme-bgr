import { motion } from "motion/react";

import ArrowLeft from "../../../assets/icons/ArrowLeft";
import ArrowRight from "../../../assets/icons/ArrowRight";

import "./ImageScroll.scss";

interface ImageScrollProps {
  prevImage: () => void;
  nextImage: () => void;
}

const appear = {
  initial: { opacity: 0.5, scale: 0.5 },
  animate: { opacity: 1, scale: 1 },
  transition: { type: "spring", stiffness: 170, damping: 26, delay: 0.35 },
} as const;

const ImageScroll = ({ prevImage, nextImage }: ImageScrollProps) => {
  return (
    <div className="image-scroll">
      <motion.button type="button" {...appear} className="arrow prev" onClick={prevImage} aria-label="Previous slide">
        <ArrowLeft />
      </motion.button>
      <motion.button type="button" {...appear} className="arrow next" onClick={nextImage} aria-label="Next slide">
        <ArrowRight />
      </motion.button>
    </div>
  );
};

export default ImageScroll;
