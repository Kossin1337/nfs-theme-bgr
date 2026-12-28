import { motion } from "motion/react";

import { fadeIn } from "../../../utils/motion";

import "./Rainbow.scss";

const LAYERS = ["white", "orange", "red", "violet", "blue", "green", "yellow"];

const Line = ({ text, from }: { text: string; from: "left" | "right" }) => (
  <motion.ul
    className="c-rainbow"
    initial="hidden"
    whileInView="visible"
    variants={fadeIn(from, "tween", 0.2, 1)}
    viewport={{ once: true, amount: 0.25 }}
  >
    {LAYERS.map((layer, index) => (
      <li className={`c-rainbow__layer c-rainbow__layer--${layer}`} aria-hidden={index > 0} key={layer}>
        {text}
      </li>
    ))}
  </motion.ul>
);

const Rainbow = ({ textOne, textTwo }: { textOne: string; textTwo: string }) => {
  return (
    <div className="wrapper">
      <Line text={textOne} from="left" />
      <Line text={textTwo} from="right" />
    </div>
  );
};

export default Rainbow;
