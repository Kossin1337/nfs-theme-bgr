import { Title } from "../reveal/Reveal";
import ContactForm from "./components/ContactForm";

import "./Contact.scss";

const Contact = () => {
  return (
    <section className="contact">
      <span className="bg-text" aria-hidden="true">
        Accelerate your life
      </span>
      <div className="contact-body">
        <Title as="h1" className="title">
          Contact Us
        </Title>
        <ContactForm />
      </div>
    </section>
  );
};

export default Contact;
