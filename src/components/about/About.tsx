import Partners from "./partners/Partners";

import "./About.scss";

const About = () => {
  return (
    <section className="about" id="about">
      <h2 className="special-text">About Us</h2>
      <span className="secondary-text">A company created out of a passion for automobiles</span>
      <span className="secondary-text">We got what you want</span>
      <Partners />
    </section>
  );
};

export default About;
