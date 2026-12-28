import { PARTNERS } from "../../../data/site";

import "./Partners.scss";

const Partners = () => {
  return (
    <div className="partners">
      <h3>Business Partners</h3>
      {PARTNERS.map(({ name, url }) => (
        <div className="partner" key={name}>
          <a className="special" href={url} target="_blank" rel="noreferrer">
            {name}
          </a>
        </div>
      ))}
    </div>
  );
};

export default Partners;
