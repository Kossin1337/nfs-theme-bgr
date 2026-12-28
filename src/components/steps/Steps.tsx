import { motion } from "motion/react";

import { fadeIn } from "../../utils/motion";

import "./Steps.scss";

const STEPS = [
  { title: "Pick", text: "Choose a car in the 3D showroom or straight from the fleet list." },
  { title: "Request", text: "Send us your dates and any questions with the contact form." },
  { title: "Confirm", text: "We get back to you with availability, the price and the paperwork." },
  { title: "Drive", text: "Take the keys and go make those memories." },
];

const Steps = () => {
  return (
    <section className="steps" id="how-it-works">
      <h2 className="steps-title">Ready, set, go</h2>
      <ol>
        {STEPS.map(({ title, text }, index) => (
          <motion.li
            key={title}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.4 }}
            variants={fadeIn("up", "tween", index * 0.12, 0.5)}
          >
            <span className="number" aria-hidden="true">
              {index + 1}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
};

export default Steps;
