import { Seen } from "../../reveal/Reveal";

import "./Rainbow.scss";

const LAYERS = ["white", "orange", "red", "violet", "blue", "green", "yellow"];

const Line = ({ text, from }: { text: string; from: "left" | "right" }) => (
  <Seen as="ul" className={`c-rainbow from-${from}`} amount={0.25}>
    {LAYERS.map((layer, index) => (
      <li className={`c-rainbow__layer c-rainbow__layer--${layer}`} aria-hidden={index > 0} key={layer}>
        {text}
      </li>
    ))}
  </Seen>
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
