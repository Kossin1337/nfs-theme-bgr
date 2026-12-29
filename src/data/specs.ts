/** Figures beyond the headline three, shown on request in the showroom. */
export interface CarSpecs {
  /** Short description of what drives the car: "6.5 V12 hybrid", "4.0 V8 twin-turbo", "Two electric motors". */
  engine: string;
  fuel: "Petrol" | "Diesel" | "Hybrid" | "Plug-in hybrid" | "Electric";
  /** Peak torque in Nm (system torque for hybrids and electric cars, where the maker states one). */
  torque: number;
  /** Kerb weight in kg (DIN where the maker quotes it), or the dry weight when `dryWeight` is set. */
  weight: number;
  /** Set when the maker publishes only a dry weight (no fluids), as Lamborghini and Ferrari do. */
  dryWeight?: true;
  /** "8-speed dual-clutch", "6-speed manual", "Single-speed". */
  gearbox: string;
  /** First model year of the version the figures describe. */
  year: number;
  /** Luggage space in litres, seats up. */
  boot?: number;
  /** Combined consumption: l/100 km, or kWh/100 km for electric cars. WLTP unless the line says otherwise. */
  consumption?: number;
  /** Electric range in km, for electric cars and plug-in hybrids. WLTP unless the line says otherwise. */
  range?: number;
}

/**
 * Keyed by fleet id. Like the figures in fleet.ts these describe one version of each car:
 * check them against the car you actually put on the road.
 *
 * Conventions: torque is the system figure for hybrids only where the maker publishes one; year is
 * the year production of that version began (the model year for the Corvette, Hummer EV and GT-R,
 * which are sold by model year); where the maker quotes a range, consumption and weight are the
 * lower "from" figure and the electric range the upper one.
 */
export const SPECS: Record<string, CarSpecs> = {
  // Lamborghini
  "lamborghini-revuelto": { engine: "6.5 V12 plug-in hybrid", fuel: "Plug-in hybrid", torque: 725, weight: 1772, dryWeight: true, gearbox: "8-speed dual-clutch", year: 2023, range: 10 }, // torque: V12 alone, no system figure published
  "lamborghini-urus": { engine: "4.0 V8 twin-turbo", fuel: "Petrol", torque: 850, weight: 2200, gearbox: "8-speed automatic", year: 2018, boot: 616, consumption: 12.7 },
  "lamborghini-gallardo": { engine: "5.2 V10", fuel: "Petrol", torque: 540, weight: 1410, dryWeight: true, gearbox: "6-speed automated manual", year: 2008, boot: 110, consumption: 13.7 }, // consumption: NEDC, e-gear
  "lamborghini-countach-lpi800": { engine: "6.5 V12 mild hybrid", fuel: "Petrol", torque: 720, weight: 1595, dryWeight: true, gearbox: "7-speed automated manual", year: 2021 }, // torque: V12 alone
  // Porsche
  "porsche-911-turbo-s-992": { engine: "3.7 flat-6 twin-turbo", fuel: "Petrol", torque: 800, weight: 1640, gearbox: "8-speed dual-clutch", year: 2020, boot: 128 },
  "porsche-911-carrera-4s": { engine: "3.8 flat-6", fuel: "Petrol", torque: 440, weight: 1445, gearbox: "7-speed manual", year: 2012, boot: 125, consumption: 9.9 }, // consumption: NEDC
  "porsche-911-turbo-930": { engine: "3.0 flat-6 turbo", fuel: "Petrol", torque: 343, weight: 1140, gearbox: "4-speed manual", year: 1975 },
  "porsche-taycan": { engine: "Two electric motors", fuel: "Electric", torque: 1050, weight: 2295, gearbox: "2-speed (rear axle)", year: 2019, boot: 366, consumption: 26.9, range: 412 }, // consumption: NEDC
  "porsche-cayenne-turbo-gt": { engine: "4.0 V8 twin-turbo", fuel: "Petrol", torque: 850, weight: 2293, gearbox: "8-speed automatic", year: 2023, boot: 576 },
  // Mercedes-Benz
  "mercedes-amg-gt": { engine: "4.0 V8 twin-turbo", fuel: "Petrol", torque: 650, weight: 1570, gearbox: "7-speed dual-clutch", year: 2014, boot: 350, consumption: 9.4 }, // consumption: NEDC
  "mercedes-g55-amg": { engine: "5.4 V8 supercharged", fuel: "Petrol", torque: 700, weight: 2475, gearbox: "5-speed automatic", year: 2006, consumption: 15.9 }, // consumption: NEDC
  "mercedes-amg-glc63": { engine: "2.0 inline-4 turbo plug-in hybrid", fuel: "Plug-in hybrid", torque: 1020, weight: 2310, gearbox: "9-speed automatic", year: 2023, boot: 470, consumption: 7.5, range: 12 }, // weight: EU, with driver
  "mercedes-300sl": { engine: "3.0 inline-6", fuel: "Petrol", torque: 275, weight: 1295, gearbox: "4-speed manual", year: 1954 },
  "mercedes-s580": { engine: "4.0 V8 twin-turbo mild hybrid", fuel: "Petrol", torque: 700, weight: 2160, gearbox: "9-speed automatic", year: 2021, boot: 535, consumption: 10.1 }, // weight: EU, with driver, long wheelbase
  // BMW
  "bmw-x5": { engine: "3.0 inline-6 turbo", fuel: "Petrol", torque: 450, weight: 2060, gearbox: "8-speed automatic", year: 2018, boot: 645, consumption: 8.5 }, // consumption: NEDC-correlated, from
  "bmw-m2": { engine: "3.0 inline-6 turbo", fuel: "Petrol", torque: 465, weight: 1520, gearbox: "7-speed dual-clutch", year: 2015, boot: 390, consumption: 7.9 }, // consumption: NEDC
  "bmw-x3": { engine: "3.0 inline-6 turbo", fuel: "Petrol", torque: 500, weight: 1810, gearbox: "8-speed automatic", year: 2018, boot: 550 }, // year: the 354 PS tune; the M40i itself arrived in 2017
  "bmw-m3-e30": { engine: "2.3 inline-4", fuel: "Petrol", torque: 240, weight: 1200, gearbox: "5-speed manual", year: 1986, boot: 420 },
  "bmw-m5": { engine: "4.4 V8 twin-turbo plug-in hybrid", fuel: "Plug-in hybrid", torque: 1000, weight: 2435, gearbox: "8-speed automatic", year: 2024, boot: 466, consumption: 1.6, range: 69 },
  "bmw-m4": { engine: "3.0 inline-6 twin-turbo", fuel: "Petrol", torque: 650, weight: 1775, gearbox: "8-speed automatic", year: 2024, boot: 440, consumption: 10.1 },
  // Audi
  "audi-r8": { engine: "5.2 V10", fuel: "Petrol", torque: 560, weight: 1555, gearbox: "7-speed dual-clutch", year: 2015, boot: 112, consumption: 12.3 }, // consumption: NEDC
  "audi-rs5": { engine: "2.9 V6 twin-turbo", fuel: "Petrol", torque: 600, weight: 1655, gearbox: "8-speed automatic", year: 2017, consumption: 8.7 }, // consumption: NEDC
  "audi-q7": { engine: "3.0 V6 supercharged", fuel: "Petrol", torque: 440, weight: 2030, gearbox: "8-speed automatic", year: 2015, boot: 770, consumption: 7.7 }, // boot: third row folded; consumption: NEDC, from
  "audi-tt-roadster": { engine: "2.0 inline-4 turbo", fuel: "Petrol", torque: 370, weight: 1425, gearbox: "6-speed dual-clutch", year: 2014, boot: 280, consumption: 6.7 }, // consumption: NEDC
  "audi-rs6": { engine: "4.0 V8 twin-turbo mild hybrid", fuel: "Petrol", torque: 850, weight: 2090, gearbox: "8-speed automatic", year: 2022, boot: 565, consumption: 12.2 }, // consumption: from
  // Ferrari
  "ferrari-sf90-stradale": { engine: "4.0 V8 twin-turbo plug-in hybrid", fuel: "Plug-in hybrid", torque: 800, weight: 1570, dryWeight: true, gearbox: "8-speed dual-clutch", year: 2019, boot: 74, range: 25 }, // torque: V8 alone
  "ferrari-296-gtb": { engine: "3.0 V6 twin-turbo plug-in hybrid", fuel: "Plug-in hybrid", torque: 740, weight: 1470, dryWeight: true, gearbox: "8-speed dual-clutch", year: 2022, boot: 201, consumption: 6.4, range: 25 },
  "ferrari-roma": { engine: "3.9 V8 twin-turbo", fuel: "Petrol", torque: 760, weight: 1570, gearbox: "8-speed dual-clutch", year: 2020, boot: 272, consumption: 11.2 },
  // McLaren
  "mclaren-765lt": { engine: "4.0 V8 twin-turbo", fuel: "Petrol", torque: 800, weight: 1339, gearbox: "7-speed dual-clutch", year: 2020, consumption: 12.3 },
  "mclaren-p1-gtr": { engine: "3.8 V8 twin-turbo hybrid", fuel: "Hybrid", torque: 900, weight: 1440, gearbox: "7-speed dual-clutch", year: 2015 }, // torque: the road-going P1's system figure, none was published for the GTR
  // Bugatti
  "bugatti-chiron": { engine: "8.0 W16 quad-turbo", fuel: "Petrol", torque: 1600, weight: 1995, gearbox: "7-speed dual-clutch", year: 2016, consumption: 22.3 },
  // Koenigsegg
  "koenigsegg-one": { engine: "5.0 V8 twin-turbo", fuel: "Petrol", torque: 1371, weight: 1360, gearbox: "7-speed dual-clutch", year: 2014 },
  // Rolls-Royce
  "rolls-royce-ghost": { engine: "6.75 V12 twin-turbo", fuel: "Petrol", torque: 850, weight: 2490, gearbox: "8-speed automatic", year: 2020, consumption: 15.2 },
  "rolls-royce-cullinan": { engine: "6.75 V12 twin-turbo", fuel: "Petrol", torque: 850, weight: 2660, gearbox: "8-speed automatic", year: 2018, boot: 560, consumption: 15.0 }, // boot: 600 without the parcel shelf; consumption: NEDC
  // Bentley, Aston Martin, Maserati
  "bentley-continental-gt": { engine: "4.0 V8 twin-turbo plug-in hybrid", fuel: "Plug-in hybrid", torque: 1000, weight: 2459, gearbox: "8-speed dual-clutch", year: 2024, boot: 260, range: 81 },
  "aston-martin-db12": { engine: "4.0 V8 twin-turbo", fuel: "Petrol", torque: 800, weight: 1685, dryWeight: true, gearbox: "8-speed automatic", year: 2023, boot: 262, consumption: 12.2 },
  "maserati-mc20": { engine: "3.0 V6 twin-turbo", fuel: "Petrol", torque: 730, weight: 1475, gearbox: "8-speed dual-clutch", year: 2020, boot: 150, consumption: 11.6 }, // boot: 100 rear + 50 front
  // Land Rover
  "land-rover-defender-110": { engine: "2.4 inline-4 turbodiesel", fuel: "Diesel", torque: 360, weight: 2041, gearbox: "6-speed manual", year: 2007, consumption: 11.0 }, // consumption: NEDC
  "range-rover-sport-l494": { engine: "5.0 V8 supercharged", fuel: "Petrol", torque: 625, weight: 2310, gearbox: "8-speed automatic", year: 2013, consumption: 12.8 }, // consumption: NEDC
  // Toyota
  "toyota-supra-mk4": { engine: "3.0 inline-6 twin-turbo", fuel: "Petrol", torque: 441, weight: 1570, gearbox: "6-speed manual", year: 1993, boot: 185 },
  "toyota-land-cruiser-300": { engine: "3.5 V6 twin-turbo", fuel: "Petrol", torque: 650, weight: 2430, gearbox: "10-speed automatic", year: 2021 }, // weight: from, lightest trim
  "toyota-land-cruiser-250": { engine: "2.8 inline-4 turbodiesel", fuel: "Diesel", torque: 500, weight: 2330, gearbox: "8-speed automatic", year: 2024, consumption: 10.6 }, // weight and consumption: from
  // Chevrolet
  "chevrolet-corvette-c7": { engine: "6.2 V8", fuel: "Petrol", torque: 630, weight: 1539, gearbox: "7-speed manual", year: 2014, boot: 287, consumption: 12.0 }, // consumption: NEDC
  // GMC, Nissan
  "gmc-hummer-ev": { engine: "Three electric motors", fuel: "Electric", torque: 1627, weight: 4111, gearbox: "Single-speed", year: 2022, range: 529 }, // torque: 1,200 lb-ft at the motors; range: EPA method, 329 miles
  "nissan-gtr-r35": { engine: "3.8 V6 twin-turbo", fuel: "Petrol", torque: 637, weight: 1752, gearbox: "6-speed dual-clutch", year: 2017, boot: 315, consumption: 11.8 }, // consumption: NEDC
  "nissan-skyline-r32": { engine: "2.6 inline-6 twin-turbo", fuel: "Petrol", torque: 353, weight: 1430, gearbox: "5-speed manual", year: 1989 },
  "nissan-350z": { engine: "3.5 V6", fuel: "Petrol", torque: 363, weight: 1545, gearbox: "6-speed manual", year: 2003, boot: 235, consumption: 11.4 }, // weight: EU, with driver; consumption: NEDC
};
