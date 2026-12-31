import { useState } from "react";
import { Link } from "react-router";

import { brandName } from "../../data/brands";
import { type Car, CATEGORIES, type Category, FLEET } from "../../data/fleet";
import { hasModel } from "../../data/models";
import { displayText } from "../../utils/displayText";
import { priceLabel } from "../../utils/price";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { Seen, Title } from "../reveal/Reveal";
import CarPicture from "../carPicture/CarPicture";
import DriveIcon from "../showroom/components/DriveIcon";

import "./Fleet.scss";

/**
 * Cards shown before "Show all": full rows for the number of columns
 * Fleet.scss lays out at this width (1, 2, 4, otherwise 3).
 */
const usePageSize = () => {
  const one = useMediaQuery("(max-width: 640px)");
  const two = useMediaQuery("(max-width: 1200px)");
  const four = useMediaQuery("(min-width: 1700px)");
  if (one) return 6;
  if (two) return 8;
  return four ? 12 : 9;
};

const Fleet = ({ onView }: { onView: (car: Car) => void }) => {
  const [category, setCategory] = useState<Category | null>(null);
  const [showAll, setShowAll] = useState(false);
  const pageSize = usePageSize();
  const cars = category ? FLEET.filter((car) => car.category === category) : FLEET;
  const shown = showAll ? cars : cars.slice(0, pageSize);

  const pick = (next: Category | null) => {
    setCategory(next);
    setShowAll(false);
  };

  return (
    <section className="fleet" id="fleet">
      <Title className="fleet-title">The Fleet</Title>
      <div className="filters" role="group" aria-label="Filter by type">
        {[null, ...CATEGORIES].map((option) => (
          <button
            type="button"
            key={option ?? "all"}
            className={option === category ? "active" : undefined}
            aria-pressed={option === category}
            onClick={() => pick(option)}
          >
            {option ?? "All"}
          </button>
        ))}
      </div>
      <ul className="cards">
        {shown.map((car) => (
          // Named after the filter too, so every new selection drives in again.
          <Seen as="li" className="card" key={`${category}-${car.id}`} amount={0.25}>
            <CarPicture car={car} />
            <span className="card-brand">{brandName(car.brand)}</span>
            <h3>{displayText(car.name)}</h3>
            <p className="card-specs">
              {car.power} hp &middot; {car.sprint.toFixed(1)} s &middot; {car.seats} seats &middot;{" "}
              <span className="card-drive">
                <DriveIcon drive={car.drive} /> {car.drive}
              </span>
            </p>
            <p className="card-price">{priceLabel(car)}</p>
            <div className="card-actions">
              {hasModel(car.id) && (
                <button type="button" onClick={() => onView(car)} aria-label={`View ${car.name} in 3D`}>
                  View in 3D
                </button>
              )}
              <Link to={`/contact?car=${car.id}`} aria-label={`Request ${car.name}`}>
                Request
              </Link>
            </div>
          </Seen>
        ))}
      </ul>
      {shown.length < cars.length && (
        <button type="button" className="show-more" onClick={() => setShowAll(true)}>
          Show all {cars.length} cars
        </button>
      )}
    </section>
  );
};

export default Fleet;
