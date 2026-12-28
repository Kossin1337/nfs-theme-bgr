import { useState } from "react";
import { Link } from "react-router";

import { brandName } from "../../data/brands";
import { type Car, CATEGORIES, type Category, FLEET } from "../../data/fleet";
import { hasModel } from "../../data/models";
import { displayText } from "../../utils/displayText";
import { priceLabel } from "../../utils/price";
import CarPicture from "../carPicture/CarPicture";

import "./Fleet.scss";

const PAGE = 9;

const Fleet = ({ onView }: { onView: (car: Car) => void }) => {
  const [category, setCategory] = useState<Category | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const cars = category ? FLEET.filter((car) => car.category === category) : FLEET;

  const pick = (next: Category | null) => {
    setCategory(next);
    setLimit(PAGE);
  };

  return (
    <section className="fleet" id="fleet">
      <h2 className="fleet-title">The Fleet</h2>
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
        {cars.slice(0, limit).map((car) => (
          <li className="card" key={car.id}>
            <CarPicture car={car} />
            <span className="card-brand">{brandName(car.brand)}</span>
            <h3>{displayText(car.name)}</h3>
            <p className="card-specs">
              {car.power} hp &middot; {car.sprint.toFixed(1)} s &middot; {car.seats} seats &middot; {car.drive}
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
          </li>
        ))}
      </ul>
      {limit < cars.length && (
        <button type="button" className="show-more" onClick={() => setLimit(cars.length)}>
          Show all {cars.length} cars
        </button>
      )}
    </section>
  );
};

export default Fleet;
