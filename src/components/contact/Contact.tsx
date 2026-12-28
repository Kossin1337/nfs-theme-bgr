import ContactForm from "./components/ContactForm";

import "./Contact.scss";

const Contact = () => {
  return (
    <section className="contact">
      <span className="bg-text" aria-hidden="true">
        Accelerate your life
      </span>
      <h2 className="title">Contact Us</h2>
      <ContactForm />
    </section>
  );
};

export default Contact;
