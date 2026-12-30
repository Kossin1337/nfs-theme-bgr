import type { BrandId } from "./brands";
import { hasModel } from "./models.ts";

export type Category = "Supercar" | "Sports & GT" | "Luxury sedan" | "SUV" | "Off-road" | "Classic";

export interface Car {
  id: string;
  brand: BrandId;
  name: string;
  category: Category;
  /** Length, width, height in mm. */
  dimensions: [number, number, number];
  /** Horsepower, 0-100 km/h in seconds, top speed in km/h. */
  power: number;
  sprint: number;
  topSpeed: number;
  seats: number;
  drive: "FWD" | "RWD" | "AWD" | "4x4";
  /** Paint the car is shown in first. */
  color: string;
  /** Rental price per day in EUR. Leave empty to show "Price on request". */
  pricePerDay?: number;
}

/**
 * Sample line-up. Figures are approximate and differ between versions and
 * markets: check them against the exact car you put on the road.
 * Cars with an entry in models.ts appear in the 3D showroom, the rest only in the list.
 */
export const FLEET: Car[] = [
  // Lamborghini
  { id: "lamborghini-revuelto", brand: "lamborghini", name: "Revuelto", category: "Supercar", dimensions: [4947, 2033, 1160], power: 1015, sprint: 2.5, topSpeed: 350, seats: 2, drive: "AWD", color: "#f07d00" },
  { id: "lamborghini-urus", brand: "lamborghini", name: "Urus", category: "SUV", dimensions: [5112, 2016, 1638], power: 650, sprint: 3.6, topSpeed: 305, seats: 5, drive: "AWD", color: "#f2c300" },
  { id: "lamborghini-gallardo", brand: "lamborghini", name: "Gallardo LP 560-4", category: "Supercar", dimensions: [4345, 1900, 1165], power: 560, sprint: 3.7, topSpeed: 325, seats: 2, drive: "AWD", color: "#5fb233" },
  { id: "lamborghini-countach-lpi800", brand: "lamborghini", name: "Countach LPI 800-4", category: "Supercar", dimensions: [4870, 2099, 1139], power: 814, sprint: 2.8, topSpeed: 355, seats: 2, drive: "AWD", color: "#f2f2ee" },
  // Porsche
  { id: "porsche-911-turbo-s-992", brand: "porsche", name: "911 Turbo S (992)", category: "Sports & GT", dimensions: [4535, 1900, 1303], power: 650, sprint: 2.7, topSpeed: 330, seats: 4, drive: "AWD", color: "#e9e9e4" },
  { id: "porsche-911-carrera-4s", brand: "porsche", name: "911 Carrera 4S (991)", category: "Sports & GT", dimensions: [4491, 1852, 1296], power: 400, sprint: 4.5, topSpeed: 299, seats: 4, drive: "AWD", color: "#c8102e" },
  { id: "porsche-911-turbo-930", brand: "porsche", name: "911 Turbo (930)", category: "Classic", dimensions: [4291, 1775, 1320], power: 260, sprint: 5.5, topSpeed: 250, seats: 4, drive: "RWD", color: "#1c3f8f" },
  { id: "porsche-taycan", brand: "porsche", name: "Taycan Turbo S", category: "Sports & GT", dimensions: [4963, 1966, 1378], power: 761, sprint: 2.8, topSpeed: 260, seats: 4, drive: "AWD", color: "#d9dbdc" },
  { id: "porsche-cayenne-turbo-gt", brand: "porsche", name: "Cayenne Turbo GT", category: "SUV", dimensions: [4942, 1995, 1636], power: 659, sprint: 3.3, topSpeed: 305, seats: 4, drive: "AWD", color: "#8a8f8c" },
  // Mercedes-Benz
  { id: "mercedes-amg-gt", brand: "mercedes", name: "AMG GT S", category: "Sports & GT", dimensions: [4546, 1939, 1288], power: 510, sprint: 3.8, topSpeed: 310, seats: 2, drive: "RWD", color: "#d8a400" },
  { id: "mercedes-g55-amg", brand: "mercedes", name: "G 55 AMG", category: "Off-road", dimensions: [4662, 1760, 1931], power: 500, sprint: 5.5, topSpeed: 210, seats: 5, drive: "4x4", color: "#16181b" },
  { id: "mercedes-amg-glc63", brand: "mercedes", name: "AMG GLC 63 S E Performance", category: "SUV", dimensions: [4750, 1920, 1635], power: 680, sprint: 3.5, topSpeed: 275, seats: 5, drive: "AWD", color: "#5a5d60" },
  { id: "mercedes-300sl", brand: "mercedes", name: "300 SL Gullwing", category: "Classic", dimensions: [4520, 1790, 1300], power: 215, sprint: 9.3, topSpeed: 235, seats: 2, drive: "RWD", color: "#a7adb0" },
  { id: "mercedes-s580", brand: "mercedes", name: "S 580 4MATIC", category: "Luxury sedan", dimensions: [5289, 1954, 1503], power: 503, sprint: 4.4, topSpeed: 250, seats: 5, drive: "AWD", color: "#0d0f14" },
  // BMW
  { id: "bmw-x5", brand: "bmw", name: "X5 xDrive40i", category: "SUV", dimensions: [4922, 2004, 1745], power: 340, sprint: 5.5, topSpeed: 243, seats: 5, drive: "AWD", color: "#1d4f8f" },
  { id: "bmw-m2", brand: "bmw", name: "M2", category: "Sports & GT", dimensions: [4468, 1854, 1410], power: 370, sprint: 4.3, topSpeed: 250, seats: 4, drive: "RWD", color: "#1f7fd1" },
  { id: "bmw-x3", brand: "bmw", name: "X3 M40i", category: "SUV", dimensions: [4716, 1897, 1676], power: 354, sprint: 4.8, topSpeed: 250, seats: 5, drive: "AWD", color: "#e6e6e1" },
  { id: "bmw-m3-e30", brand: "bmw", name: "M3 (E30)", category: "Classic", dimensions: [4346, 1680, 1370], power: 200, sprint: 6.7, topSpeed: 235, seats: 4, drive: "RWD", color: "#b5121b" },
  { id: "bmw-m5", brand: "bmw", name: "M5", category: "Luxury sedan", dimensions: [5096, 1970, 1510], power: 727, sprint: 3.5, topSpeed: 250, seats: 5, drive: "AWD", color: "#1d4f8f" },
  { id: "bmw-m4", brand: "bmw", name: "M4 Competition xDrive", category: "Sports & GT", dimensions: [4801, 1918, 1399], power: 530, sprint: 3.5, topSpeed: 250, seats: 4, drive: "AWD", color: "#c9d400" },
  // Audi
  { id: "audi-r8", brand: "audi", name: "R8 V10 plus", category: "Supercar", dimensions: [4426, 1940, 1240], power: 610, sprint: 3.2, topSpeed: 330, seats: 2, drive: "AWD", color: "#b3121d" },
  { id: "audi-rs5", brand: "audi", name: "RS 5 Coupé", category: "Sports & GT", dimensions: [4723, 1861, 1360], power: 450, sprint: 3.9, topSpeed: 250, seats: 4, drive: "AWD", color: "#2f7d4f" },
  { id: "audi-q7", brand: "audi", name: "Q7 3.0 TFSI", category: "SUV", dimensions: [5052, 1968, 1741], power: 333, sprint: 6.3, topSpeed: 250, seats: 7, drive: "AWD", color: "#e8e9ea" },
  { id: "audi-tt-roadster", brand: "audi", name: "TT Roadster", category: "Sports & GT", dimensions: [4177, 1832, 1355], power: 230, sprint: 5.6, topSpeed: 250, seats: 2, drive: "AWD", color: "#c9280e" },
  { id: "audi-rs6", brand: "audi", name: "RS 6 Avant performance", category: "Sports & GT", dimensions: [4995, 1951, 1487], power: 630, sprint: 3.4, topSpeed: 280, seats: 5, drive: "AWD", color: "#6d7278" },
  // Ferrari
  { id: "ferrari-sf90-stradale", brand: "ferrari", name: "SF90 Stradale", category: "Supercar", dimensions: [4710, 1972, 1186], power: 1000, sprint: 2.5, topSpeed: 340, seats: 2, drive: "AWD", color: "#c40a12" },
  { id: "ferrari-296-gtb", brand: "ferrari", name: "296 GTB", category: "Supercar", dimensions: [4565, 1958, 1187], power: 830, sprint: 2.9, topSpeed: 330, seats: 2, drive: "RWD", color: "#c40a12" },
  { id: "ferrari-roma", brand: "ferrari", name: "Roma", category: "Sports & GT", dimensions: [4656, 1974, 1301], power: 620, sprint: 3.4, topSpeed: 320, seats: 4, drive: "RWD", color: "#3a5d8a" },
  // McLaren
  { id: "mclaren-765lt", brand: "mclaren", name: "765LT", category: "Supercar", dimensions: [4600, 1930, 1157], power: 765, sprint: 2.8, topSpeed: 330, seats: 2, drive: "RWD", color: "#0a62c9" },
  { id: "mclaren-p1-gtr", brand: "mclaren", name: "P1 GTR (track days)", category: "Supercar", dimensions: [4588, 1946, 1140], power: 1000, sprint: 2.7, topSpeed: 325, seats: 1, drive: "RWD", color: "#ffd000" },
  // Bugatti
  { id: "bugatti-chiron", brand: "bugatti", name: "Chiron", category: "Supercar", dimensions: [4544, 2038, 1212], power: 1500, sprint: 2.4, topSpeed: 420, seats: 2, drive: "AWD", color: "#1f6fd6" },
  // Koenigsegg
  { id: "koenigsegg-one", brand: "koenigsegg", name: "One:1", category: "Supercar", dimensions: [4500, 2060, 1150], power: 1360, sprint: 2.8, topSpeed: 440, seats: 2, drive: "RWD", color: "#f07d00" },
  // Rolls-Royce
  { id: "rolls-royce-ghost", brand: "rollsroyce", name: "Ghost", category: "Luxury sedan", dimensions: [5546, 1978, 1571], power: 571, sprint: 4.8, topSpeed: 250, seats: 5, drive: "AWD", color: "#1b1030" },
  { id: "rolls-royce-cullinan", brand: "rollsroyce", name: "Cullinan", category: "SUV", dimensions: [5341, 2000, 1835], power: 571, sprint: 5.2, topSpeed: 250, seats: 5, drive: "AWD", color: "#efeee8" },
  // Bentley, Aston Martin, Maserati
  { id: "bentley-continental-gt", brand: "bentley", name: "Continental GT Speed", category: "Sports & GT", dimensions: [4895, 1966, 1397], power: 782, sprint: 3.2, topSpeed: 335, seats: 4, drive: "AWD", color: "#133a2a" },
  { id: "aston-martin-db12", brand: "astonmartin", name: "DB12", category: "Sports & GT", dimensions: [4725, 1980, 1295], power: 680, sprint: 3.6, topSpeed: 325, seats: 4, drive: "RWD", color: "#1f4a3d" },
  { id: "maserati-mc20", brand: "maserati", name: "MC20", category: "Supercar", dimensions: [4669, 1965, 1221], power: 630, sprint: 2.9, topSpeed: 325, seats: 2, drive: "RWD", color: "#e9ecee" },
  // Land Rover
  { id: "land-rover-defender-110", brand: "landrover", name: "Defender 110 Expedition", category: "Off-road", dimensions: [4639, 1790, 2350], power: 122, sprint: 15.8, topSpeed: 132, seats: 7, drive: "4x4", color: "#6f7a66" },
  { id: "range-rover-sport-l494", brand: "landrover", name: "Range Rover Sport (L494)", category: "SUV", dimensions: [4850, 1983, 1780], power: 510, sprint: 5.3, topSpeed: 250, seats: 5, drive: "AWD", color: "#3d4a3f" },
  // Toyota
  { id: "toyota-supra-mk4", brand: "toyota", name: "Supra (Mk4)", category: "Classic", dimensions: [4514, 1810, 1265], power: 330, sprint: 5.1, topSpeed: 250, seats: 4, drive: "RWD", color: "#e85d04" },
  { id: "toyota-land-cruiser-300", brand: "toyota", name: "Land Cruiser 300", category: "Off-road", dimensions: [4985, 1980, 1945], power: 415, sprint: 6.7, topSpeed: 210, seats: 7, drive: "4x4", color: "#f0f0ec" },
  { id: "toyota-land-cruiser-250", brand: "toyota", name: "Land Cruiser 250", category: "Off-road", dimensions: [4925, 1980, 1935], power: 204, sprint: 10.9, topSpeed: 170, seats: 7, drive: "4x4", color: "#b09b74" },
  // Chevrolet
  { id: "chevrolet-corvette-c7", brand: "chevrolet", name: "Corvette Stingray (C7)", category: "Sports & GT", dimensions: [4492, 1877, 1239], power: 466, sprint: 4.2, topSpeed: 290, seats: 2, drive: "RWD", color: "#2a7fa8" },
  // GMC, Nissan
  { id: "gmc-hummer-ev", brand: "gmc", name: "Hummer EV Pickup", category: "Off-road", dimensions: [5507, 2201, 2009], power: 1000, sprint: 3.3, topSpeed: 171, seats: 5, drive: "4x4", color: "#eceeef" },
  { id: "nissan-gtr-r35", brand: "nissan", name: "GT-R (R35)", category: "Sports & GT", dimensions: [4710, 1895, 1370], power: 570, sprint: 2.8, topSpeed: 315, seats: 4, drive: "AWD", color: "#d9dbdc" },
  { id: "nissan-skyline-r32", brand: "nissan", name: "Skyline GT-R (R32)", category: "Classic", dimensions: [4545, 1755, 1340], power: 280, sprint: 5.9, topSpeed: 250, seats: 4, drive: "AWD", color: "#3a3f45" },
  { id: "nissan-350z", brand: "nissan", name: "350Z", category: "Sports & GT", dimensions: [4310, 1815, 1325], power: 280, sprint: 5.9, topSpeed: 250, seats: 2, drive: "RWD", color: "#c77700" },
];

/** Cars that can be seen in 3D. */
export const SHOWROOM = FLEET.filter(({ id }) => hasModel(id));

export const CATEGORIES: Category[] = ["Supercar", "Sports & GT", "Luxury sedan", "SUV", "Off-road", "Classic"];
export const findCar = (id: string | null) => FLEET.find((car) => car.id === id);
