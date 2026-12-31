import { Seen, Title } from "../reveal/Reveal";
import Partners from "./partners/Partners";

import "./About.scss";

const About = () => {
  return (
    <section className="about" id="about">
      <Title className="special-text">About Us</Title>
      <Seen as="p" className="secondary-text">
        A company created out of a passion for automobiles
      </Seen>
      <Seen as="p" className="secondary-text">
        We got what you want
      </Seen>
      <Partners />
    </section>
  );
};

export default About;
