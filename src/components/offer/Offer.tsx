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
        <h2 className="special-text">BGR GARAGE</h2>
        <div className="offer-box">
          <p className="offer-text">
            <span className="sub-text">
              We acquire masterpieces from all kinds of cars,
            </span>{" "}
            from
            <span className="sub-text"> classics</span> to the latest
            <span className="sub-text"> hypercars</span>
          </p>
        </div>

        <p className="offer-text">
          <span className="sub-text">For you,</span> we will find a car that is{" "}
          <span className="sub-text">not available in Automotive Services</span>
        </p>
        <p className="offer-text">
          We offer{" "}
          <span className="sub-text">
            vehicles fully ready for registration
          </span>
          , after all required fees
        </p>
        <p className="offer-text">
          In addition, we are able to{" "}
          <span className="sub-text">
            {" "}
            deliver the car to the door of your home
          </span>
        </p>

        <p className="offer-text">
          <span className="sub-text">
            Leave the price negotiation and leasing terms to us
          </span>
        </p>
      </div>
    </section>
  );
};

export default Offer;
