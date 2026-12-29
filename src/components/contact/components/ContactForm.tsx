import { type FormEvent, useState } from "react";
import { useSearchParams } from "react-router";

import { brandName } from "../../../data/brands";
import { findCar } from "../../../data/fleet";
import { displayText } from "../../../utils/displayText";
import Loader from "../../loader/Loader";

import "./ContactForm.scss";

type Status = "idle" | "sending" | "sent" | "failed" | "unconfigured";

const today = () => new Date().toLocaleDateString("sv"); // yyyy-mm-dd in local time

const ERRORS: Partial<Record<Status, string>> = {
  failed: "Your message didn't go through. Please check your connection and try again.",
  unconfigured: "Online messages aren't set up yet, so nothing was sent. Please contact us another way.",
};

const ContactForm = () => {
  const [params, setParams] = useSearchParams();
  const car = findCar(params.get("car"));
  const [status, setStatus] = useState<Status>("idle");
  const [pickUp, setPickUp] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT;
    if (!endpoint) {
      setStatus("unconfigured");
      return;
    }
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("sending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      setStatus(response.ok ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <p className="form-success" role="status">
        Congratulations! Your message is on its way.
      </p>
    );
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      {car && (
        <>
          <div className="selected-car">
            <span>
              {brandName(car.brand)} {displayText(car.name)}
            </span>
            <button type="button" onClick={() => setParams({}, { replace: true })} aria-label="Remove selected car">
              &times;
            </button>
            <input type="hidden" name="car" value={`${brandName(car.brand)} ${car.name}`} />
          </div>
          <div className="dates">
            <div>
              <label htmlFor="pickUp">Pick-up</label>
              <input id="pickUp" type="date" name="pickUp" min={today()} value={pickUp} onChange={(e) => setPickUp(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="return">Return</label>
              <input id="return" type="date" name="return" min={pickUp || today()} required />
            </div>
          </div>
        </>
      )}
      <label htmlFor="name">Your Name</label>
      <input id="name" type="text" placeholder="Your name" name="name" autoComplete="name" required />
      <label htmlFor="email">Email</label>
      <input id="email" type="email" placeholder="Email" name="email" autoComplete="email" required />
      <label htmlFor="message">Message</label>
      <textarea id="message" placeholder="Your message" name="message" required={!car} />
      {ERRORS[status] && (
        <p className="form-error" role="alert">
          {ERRORS[status]}
        </p>
      )}
      <button type="submit" className="submit-btn" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <Loader compact label="Sending" />
            Sending...
          </>
        ) : (
          "Send a message"
        )}
      </button>
    </form>
  );
};

export default ContactForm;
