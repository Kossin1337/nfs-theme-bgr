import { brandName } from "../../data/brands";
import { SHOWROOM } from "../../data/fleet";
import { LICENSE_URLS, MODELS, modelUrl } from "../../data/models";

import "./Credits.scss";

/** Attribution the 3D model licences ask for, next to where the models are used. */
const CREDITED = SHOWROOM.filter((car) => MODELS[car.id].license !== "Own work");
const OWN = SHOWROOM.filter((car) => MODELS[car.id].license === "Own work");

const Credits = () => (
  <main className="content">
    <section className="credits">
      <h1>Credits</h1>
      <p>
        The 3D cars were made by the artists below and shared under open licences. We resized, simplified and recoloured them and removed
        number plates and props. The artists do not endorse BGR Garage. The changed files are covered by the same licences and can be
        downloaded from the links on each car.
      </p>
      <ul>
        {CREDITED.map((car) => {
          const { author, title, source, license } = MODELS[car.id];
          return (
            <li key={car.id}>
              <h2>
                {brandName(car.brand)} {car.name}
              </h2>
              <p>
                <a href={source} target="_blank" rel="noreferrer">
                  {title}
                </a>{" "}
                by {author}.{" "}
                {license.split(", ").map((name, i) => (
                  <span key={name}>
                    {i > 0 && " and "}
                    <a href={LICENSE_URLS[name]} target="_blank" rel="noreferrer">
                      {name}
                    </a>
                  </span>
                ))}
                .{" "}
                <a href={modelUrl(car.id)} download>
                  Changed file
                </a>
              </p>
            </li>
          );
        })}
      </ul>
      {OWN.length > 0 && <p>Our own models: {OWN.map((car) => `${brandName(car.brand)} ${car.name}`).join(", ")}.</p>}
      <p>Brand icon drawings: Simple Icons (CC0). The marks belong to their owners.</p>
    </section>
  </main>
);

export default Credits;
