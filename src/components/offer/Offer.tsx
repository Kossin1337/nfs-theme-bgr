import NeonSign from "../logo/NeonSign";
import { Seen } from "../reveal/Reveal";
import Rainbow from "./components/Rainbow";

import "./Offer.scss";

const Offer = () => {
  return (
    <section className="offer-wrapper" id="offer">
      <Rainbow
        textOne={"WE GOT WHAT YOU WANT"}
        textTwo={"WE GOT WHAT YOU NEED"}
      />
      <div className="offer">
        <h2>
          <span className="visually-hidden">What OG Garage offers</span>
          <NeonSign />
        </h2>
        <div className="offer-box">
          <Seen as="p" className="offer-text" amount={0.9}>
            <span className="sub-text">
              We acquire masterpieces from all kinds of cars,
            </span>{" "}
            from
            <span className="sub-text"> classics</span> to the latest
            <span className="sub-text"> hypercars</span>
          </Seen>
        </div>

        <Seen as="p" className="offer-text" amount={0.9}>
          <span className="sub-text">For you,</span> we will find a car that is{" "}
          <span className="sub-text">not available in Automotive Services</span>
        </Seen>
        <Seen as="p" className="offer-text" amount={0.9}>
          We offer{" "}
          <span className="sub-text">
            vehicles fully ready for registration
          </span>
          , after all required fees
        </Seen>
        <Seen as="p" className="offer-text" amount={0.9}>
          In addition, we are able to{" "}
          <span className="sub-text">
            {" "}
            deliver the car to the door of your home
          </span>
        </Seen>

        <Seen as="p" className="offer-text" amount={0.9}>
          <span className="sub-text">
            Leave the price negotiation and leasing terms to us
          </span>
        </Seen>
      </div>
    </section>
  );
};

export default Offer;
