import type { CSSProperties } from "react";

import { Seen, Title } from "../reveal/Reveal";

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
      <Title className="steps-title">Ready, set, go</Title>
      <ol>
        {STEPS.map(({ title, text }, index) => (
          <Seen as="li" key={title} style={{ "--i": index } as CSSProperties}>
            <span className="number" aria-hidden="true">
              {index + 1}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </Seen>
        ))}
      </ol>
    </section>
  );
};

export default Steps;
