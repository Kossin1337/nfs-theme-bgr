import type { Car } from "../data/fleet";

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const priceLabel = ({ pricePerDay }: Car) => (pricePerDay ? `${euro.format(pricePerDay)} / day` : "Price on request");
