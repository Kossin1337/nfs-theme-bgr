/** Figures beyond the headline three, shown on request in the showroom. */
export interface CarSpecs {
  /** Short description of what drives the car: "6.5 V12 hybrid", "4.0 V8 twin-turbo", "Two electric motors". */
  engine: string;
  fuel: "Petrol" | "Diesel" | "Hybrid" | "Plug-in hybrid" | "Electric";
  /** Peak torque in Nm (system torque for hybrids and electric cars, where the maker states one). */
  torque: number;
  /** Kerb weight in kg. */
  weight: number;
  /** "8-speed dual-clutch", "6-speed manual", "Single-speed". */
  gearbox: string;
  /** First model year of the version the figures describe. */
  year: number;
  /** Luggage space in litres, seats up. */
  boot?: number;
  /** Combined consumption: l/100 km, or kWh/100 km for electric cars. */
  consumption?: number;
  /** Electric range in km (WLTP), for electric cars and plug-in hybrids. */
  range?: number;
}

/**
 * Keyed by fleet id. Like the figures in fleet.ts these describe one version of each car:
 * check them against the car you actually put on the road.
 */
export const SPECS: Record<string, CarSpecs> = {
  "lamborghini-revuelto": { engine: "6.5 V12 plug-in hybrid", fuel: "Plug-in hybrid", torque: 725, weight: 1772, gearbox: "8-speed dual-clutch", year: 2023 },
  "porsche-taycan": { engine: "Two electric motors", fuel: "Electric", torque: 1050, weight: 2295, gearbox: "2-speed (rear axle)", year: 2019, boot: 366, consumption: 26.9, range: 412 },
};
