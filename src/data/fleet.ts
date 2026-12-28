import type { CarFace } from "../components/showroom/three/masks";
import type { BrandId } from "./brands";
import type { BodyStyle, Dimensions, ShapeTweaks } from "./shapes";

export type Category = "Supercar" | "Sports & GT" | "Luxury sedan" | "SUV" | "Off-road";

export interface Car {
  id: string;
  brand: BrandId;
  name: string;
  category: Category;
  style: BodyStyle;
  dimensions: Dimensions;
  /** Horsepower, 0-100 km/h in seconds, top speed in km/h. */
  power: number;
  sprint: number;
  topSpeed: number;
  seats: number;
  drive: "RWD" | "AWD" | "4x4";
  /** Factory-style launch colour. */
  color: string;
  face: CarFace;
  shape?: ShapeTweaks;
  extras?: { wing?: boolean; spareWheel?: boolean; roofRails?: boolean };
  /** Rental price per day in EUR. Leave empty to show "Price on request". */
  pricePerDay?: number;
  /** Drop a licensed GLB in public/models and point to it to replace the generated body. */
  model?: string;
}

/**
 * Performance figures are manufacturer claims for the listed version. Check them
 * against the exact car you put on the road before publishing.
 */
export const FLEET: Car[] = [
  // Mercedes-Benz
  { id: "mercedes-amg-g63", brand: "mercedes", name: "AMG G 63", category: "Off-road", style: "off-roader", dimensions: [4873, 1984, 1969, 2890], power: 585, sprint: 4.4, topSpeed: 220, seats: 5, drive: "4x4", color: "#16181b", face: { lamp: "round", grille: "slats", tail: "blocks", doors: 4, cladding: true, chrome: true }, extras: { spareWheel: true } },
  { id: "mercedes-amg-gt63", brand: "mercedes", name: "AMG GT 63", category: "Sports & GT", style: "gt", dimensions: [4728, 1984, 1354, 2700], power: 585, sprint: 3.2, topSpeed: 315, seats: 4, drive: "AWD", color: "#8d9296", face: { lamp: "swept", grille: "slats", tail: "slim", doors: 2, chrome: true } },
  { id: "mercedes-amg-sl63", brand: "mercedes", name: "AMG SL 63", category: "Sports & GT", style: "gt", dimensions: [4705, 1915, 1353, 2700], power: 585, sprint: 3.6, topSpeed: 315, seats: 4, drive: "AWD", color: "#7a1018", face: { lamp: "slim", grille: "slats", tail: "slim", doors: 2, blackRoof: true, chrome: true }, shape: { cabin: { cowl: 0.38, roofFront: 0.51, roofRear: 0.66, tail: 0.84 } } },
  { id: "mercedes-s580", brand: "mercedes", name: "S 580 4MATIC", category: "Luxury sedan", style: "sedan", dimensions: [5289, 1954, 1503, 3216], power: 503, sprint: 4.4, topSpeed: 250, seats: 5, drive: "AWD", color: "#0d0f14", face: { lamp: "swept", grille: "slats", tail: "slim", doors: 4, chrome: true } },
  { id: "mercedes-amg-gle63", brand: "mercedes", name: "AMG GLE 63 S Coupé", category: "SUV", style: "suv-coupe", dimensions: [4961, 2014, 1716, 2935], power: 612, sprint: 3.8, topSpeed: 280, seats: 5, drive: "AWD", color: "#2b3a52", face: { lamp: "swept", grille: "slats", tail: "slim", doors: 4, chrome: true } },
  // BMW
  { id: "bmw-m5", brand: "bmw", name: "M5", category: "Luxury sedan", style: "sedan", dimensions: [5096, 1970, 1510, 3006], power: 727, sprint: 3.5, topSpeed: 250, seats: 5, drive: "AWD", color: "#1d4f8f", face: { lamp: "slim", grille: "twin", tail: "slim", doors: 4 }, shape: { flare: 0.05 } },
  { id: "bmw-m4", brand: "bmw", name: "M4 Competition xDrive", category: "Sports & GT", style: "gt", dimensions: [4801, 1918, 1399, 2857], power: 530, sprint: 3.5, topSpeed: 250, seats: 4, drive: "AWD", color: "#c9d400", face: { lamp: "slim", grille: "twin", tail: "slim", doors: 2, blackRoof: true }, shape: { noseHeight: 0.8, cowlHeight: 0.98, tailHeight: 1.0, cabin: { cowl: 0.32, roofFront: 0.46, roofRear: 0.63, tail: 0.88 }, noseRake: 0.08, noseBow: 0.26 } },
  { id: "bmw-m8", brand: "bmw", name: "M8 Competition Gran Coupé", category: "Sports & GT", style: "fastback", dimensions: [5098, 1943, 1420, 3027], power: 625, sprint: 3.2, topSpeed: 250, seats: 5, drive: "AWD", color: "#2f3335", face: { lamp: "slim", grille: "twin", tail: "slim", doors: 4, blackRoof: true } },
  { id: "bmw-x5m", brand: "bmw", name: "X5 M Competition", category: "SUV", style: "suv", dimensions: [4948, 2015, 1747, 2972], power: 625, sprint: 3.9, topSpeed: 250, seats: 5, drive: "AWD", color: "#7d1822", face: { lamp: "slim", grille: "twin", tail: "slim", doors: 4 } },
  { id: "bmw-x7", brand: "bmw", name: "X7 M60i", category: "SUV", style: "suv", dimensions: [5181, 2000, 1835, 3105], power: 530, sprint: 4.7, topSpeed: 250, seats: 7, drive: "AWD", color: "#e6e6e1", face: { lamp: "split", grille: "twin", tail: "slim", doors: 4, chrome: true }, extras: { roofRails: true } },
  // Porsche
  { id: "porsche-911-carrera-s", brand: "porsche", name: "911 Carrera S", category: "Sports & GT", style: "rear-engine", dimensions: [4542, 1852, 1302, 2450], power: 480, sprint: 3.5, topSpeed: 308, seats: 4, drive: "RWD", color: "#c8102e", face: { lamp: "round", grille: "none", tail: "bar", doors: 2 } },
  { id: "porsche-911-turbo-s", brand: "porsche", name: "911 Turbo S", category: "Supercar", style: "rear-engine", dimensions: [4535, 1900, 1303, 2450], power: 650, sprint: 2.7, topSpeed: 330, seats: 4, drive: "AWD", color: "#d9dbdc", face: { lamp: "round", grille: "low", tail: "bar", doors: 2, sideIntake: true }, shape: { flare: 0.085 } },
  { id: "porsche-911-gt3-rs", brand: "porsche", name: "911 GT3 RS", category: "Supercar", style: "rear-engine", dimensions: [4572, 1900, 1322, 2457], power: 525, sprint: 3.2, topSpeed: 296, seats: 2, drive: "RWD", color: "#5fb233", face: { lamp: "round", grille: "low", tail: "bar", doors: 2, sideIntake: true }, shape: { flare: 0.09, clearance: 0.09 }, extras: { wing: true } },
  { id: "porsche-taycan-turbo-s", brand: "porsche", name: "Taycan Turbo S", category: "Sports & GT", style: "fastback", dimensions: [4963, 1966, 1378, 2900], power: 952, sprint: 2.4, topSpeed: 260, seats: 4, drive: "AWD", color: "#2ba6c9", face: { lamp: "square", grille: "none", tail: "bar", doors: 4 }, shape: { noseHeight: 0.66, cowlHeight: 0.9 } },
  { id: "porsche-panamera", brand: "porsche", name: "Panamera Turbo E-Hybrid", category: "Luxury sedan", style: "fastback", dimensions: [5052, 1937, 1423, 2950], power: 680, sprint: 3.2, topSpeed: 315, seats: 4, drive: "AWD", color: "#4b4f54", face: { lamp: "square", grille: "low", tail: "bar", doors: 4 } },
  { id: "porsche-cayenne-turbo-gt", brand: "porsche", name: "Cayenne Turbo GT", category: "SUV", style: "suv-coupe", dimensions: [4942, 1995, 1636, 2895], power: 659, sprint: 3.3, topSpeed: 305, seats: 4, drive: "AWD", color: "#8a8f8c", face: { lamp: "square", grille: "low", tail: "bar", doors: 4, cladding: true } },
  // Audi
  { id: "audi-rs6", brand: "audi", name: "RS 6 Avant performance", category: "Sports & GT", style: "wagon", dimensions: [4995, 1951, 1487, 2929], power: 630, sprint: 3.4, topSpeed: 280, seats: 5, drive: "AWD", color: "#6d7278", face: { lamp: "swept", grille: "wide", tail: "slim", doors: 4 }, extras: { roofRails: true } },
  { id: "audi-r8", brand: "audi", name: "R8 V10 performance", category: "Supercar", style: "mid-engine", dimensions: [4429, 1940, 1236, 2650], power: 620, sprint: 3.1, topSpeed: 331, seats: 2, drive: "AWD", color: "#b3121d", face: { lamp: "swept", grille: "wide", tail: "blocks", doors: 2, sideIntake: true } },
  { id: "audi-rs-etron-gt", brand: "audi", name: "RS e-tron GT", category: "Sports & GT", style: "fastback", dimensions: [4989, 1964, 1396, 2900], power: 646, sprint: 3.3, topSpeed: 250, seats: 5, drive: "AWD", color: "#3b4a3f", face: { lamp: "swept", grille: "wide", tail: "bar", doors: 4, blackRoof: true } },
  { id: "audi-rsq8", brand: "audi", name: "RS Q8 performance", category: "SUV", style: "suv-coupe", dimensions: [5012, 1998, 1694, 2995], power: 640, sprint: 3.6, topSpeed: 280, seats: 5, drive: "AWD", color: "#16233d", face: { lamp: "slim", grille: "wide", tail: "bar", doors: 4, cladding: true } },
  // Ferrari
  { id: "ferrari-296-gtb", brand: "ferrari", name: "296 GTB", category: "Supercar", style: "mid-engine", dimensions: [4565, 1958, 1187, 2600], power: 830, sprint: 2.9, topSpeed: 330, seats: 2, drive: "RWD", color: "#c40a12", face: { lamp: "swept", grille: "low", tail: "slim", doors: 2, sideIntake: true } },
  { id: "ferrari-sf90", brand: "ferrari", name: "SF90 Stradale", category: "Supercar", style: "mid-engine", dimensions: [4710, 1972, 1186, 2650], power: 1000, sprint: 2.5, topSpeed: 340, seats: 2, drive: "AWD", color: "#d8b400", face: { lamp: "slim", grille: "low", tail: "round", doors: 2, sideIntake: true, blackRoof: true } },
  { id: "ferrari-roma", brand: "ferrari", name: "Roma", category: "Sports & GT", style: "gt", dimensions: [4656, 1974, 1301, 2670], power: 620, sprint: 3.4, topSpeed: 320, seats: 4, drive: "RWD", color: "#3a5d8a", face: { lamp: "slim", grille: "low", tail: "slim", doors: 2 } },
  { id: "ferrari-purosangue", brand: "ferrari", name: "Purosangue", category: "SUV", style: "suv-coupe", dimensions: [4973, 2028, 1589, 3018], power: 725, sprint: 3.3, topSpeed: 310, seats: 4, drive: "AWD", color: "#7c0a10", face: { lamp: "slim", grille: "low", tail: "slim", doors: 4, cladding: true } },
  // Lamborghini
  { id: "lamborghini-huracan", brand: "lamborghini", name: "Huracán EVO", category: "Supercar", style: "mid-engine", dimensions: [4520, 1933, 1165, 2620], power: 640, sprint: 2.9, topSpeed: 325, seats: 2, drive: "AWD", color: "#f07d00", face: { lamp: "swept", grille: "low", tail: "slim", doors: 2, sideIntake: true } },
  { id: "lamborghini-revuelto", brand: "lamborghini", name: "Revuelto", category: "Supercar", style: "mid-engine", dimensions: [4947, 2033, 1160, 2779], power: 1015, sprint: 2.5, topSpeed: 350, seats: 2, drive: "AWD", color: "#7dbb1f", face: { lamp: "split", grille: "low", tail: "slim", doors: 2, sideIntake: true } },
  { id: "lamborghini-urus", brand: "lamborghini", name: "Urus S", category: "SUV", style: "suv-coupe", dimensions: [5112, 2016, 1638, 3003], power: 666, sprint: 3.5, topSpeed: 305, seats: 5, drive: "AWD", color: "#f2c300", face: { lamp: "slim", grille: "low", tail: "slim", doors: 4, cladding: true }, shape: { boxiness: 0.5 } },
  // McLaren
  { id: "mclaren-750s", brand: "mclaren", name: "750S", category: "Supercar", style: "mid-engine", dimensions: [4569, 1930, 1196, 2670], power: 750, sprint: 2.8, topSpeed: 332, seats: 2, drive: "RWD", color: "#ff8000", face: { lamp: "swept", grille: "none", tail: "slim", doors: 2, sideIntake: true } },
  { id: "mclaren-artura", brand: "mclaren", name: "Artura", category: "Supercar", style: "mid-engine", dimensions: [4539, 1913, 1193, 2640], power: 700, sprint: 3.0, topSpeed: 330, seats: 2, drive: "RWD", color: "#4c6b8f", face: { lamp: "swept", grille: "low", tail: "slim", doors: 2, sideIntake: true, blackRoof: true } },
  // Aston Martin
  { id: "aston-martin-db12", brand: "astonmartin", name: "DB12", category: "Sports & GT", style: "gt", dimensions: [4725, 1980, 1295, 2805], power: 680, sprint: 3.6, topSpeed: 325, seats: 4, drive: "RWD", color: "#1f4a3d", face: { lamp: "swept", grille: "oval", tail: "slim", doors: 2 } },
  { id: "aston-martin-vantage", brand: "astonmartin", name: "Vantage", category: "Sports & GT", style: "gt", dimensions: [4495, 1980, 1275, 2705], power: 665, sprint: 3.5, topSpeed: 325, seats: 2, drive: "RWD", color: "#8fae1b", face: { lamp: "swept", grille: "oval", tail: "bar", doors: 2, blackRoof: true } },
  { id: "aston-martin-dbx707", brand: "astonmartin", name: "DBX707", category: "SUV", style: "suv-coupe", dimensions: [5039, 1998, 1680, 3060], power: 707, sprint: 3.3, topSpeed: 310, seats: 5, drive: "AWD", color: "#59616b", face: { lamp: "swept", grille: "oval", tail: "bar", doors: 4 } },
  // Bentley
  { id: "bentley-continental-gt", brand: "bentley", name: "Continental GT Speed", category: "Sports & GT", style: "gt", dimensions: [4895, 1966, 1397, 2851], power: 782, sprint: 3.2, topSpeed: 335, seats: 4, drive: "AWD", color: "#133a2a", face: { lamp: "round", grille: "oval", tail: "slim", doors: 2, chrome: true }, shape: { noseHeight: 0.8, cowlHeight: 0.99, tailHeight: 0.97, noseRake: 0.08 } },
  { id: "bentley-bentayga", brand: "bentley", name: "Bentayga V8", category: "SUV", style: "suv", dimensions: [5125, 1998, 1728, 2995], power: 550, sprint: 4.5, topSpeed: 290, seats: 5, drive: "AWD", color: "#5a3a22", face: { lamp: "round", grille: "oval", tail: "blocks", doors: 4, chrome: true }, extras: { roofRails: true } },
  // Rolls-Royce
  { id: "rolls-royce-cullinan", brand: "rollsroyce", name: "Cullinan", category: "SUV", style: "suv", dimensions: [5341, 2000, 1835, 3295], power: 571, sprint: 5.2, topSpeed: 250, seats: 5, drive: "AWD", color: "#efeee8", face: { lamp: "square", grille: "upright", tail: "vertical", doors: 4, chrome: true }, shape: { boxiness: 0.75, noseHeight: 1.12, cowlHeight: 1.22, tailHeight: 1.2 } },
  { id: "rolls-royce-ghost", brand: "rollsroyce", name: "Ghost", category: "Luxury sedan", style: "sedan", dimensions: [5546, 1978, 1571, 3295], power: 571, sprint: 4.8, topSpeed: 250, seats: 5, drive: "AWD", color: "#1b1030", face: { lamp: "square", grille: "upright", tail: "vertical", doors: 4, chrome: true }, shape: { boxiness: 0.55, noseHeight: 0.98, cowlHeight: 1.08, tailHeight: 1.04, cabin: { cowl: 0.33, roofFront: 0.44, roofRear: 0.7, tail: 0.88 } } },
  // Maserati
  { id: "maserati-mc20", brand: "maserati", name: "MC20", category: "Supercar", style: "mid-engine", dimensions: [4669, 1965, 1221, 2700], power: 630, sprint: 2.9, topSpeed: 325, seats: 2, drive: "RWD", color: "#e9ecee", face: { lamp: "swept", grille: "trident", tail: "slim", doors: 2, sideIntake: true } },
  { id: "maserati-granturismo", brand: "maserati", name: "GranTurismo Trofeo", category: "Sports & GT", style: "gt", dimensions: [4966, 1957, 1353, 2929], power: 550, sprint: 3.5, topSpeed: 320, seats: 4, drive: "AWD", color: "#0f2f6b", face: { lamp: "swept", grille: "trident", tail: "slim", doors: 2 } },
  // Land Rover
  { id: "range-rover-autobiography", brand: "landrover", name: "Range Rover Autobiography", category: "SUV", style: "suv", dimensions: [5052, 2047, 1870, 2997], power: 530, sprint: 4.6, topSpeed: 250, seats: 5, drive: "4x4", color: "#2a2d2b", face: { lamp: "slim", grille: "box", tail: "vertical", doors: 4, blackRoof: true }, shape: { boxiness: 0.72, noseHeight: 1.08, cowlHeight: 1.2, tailHeight: 1.18 } },
  { id: "range-rover-sport-sv", brand: "landrover", name: "Range Rover Sport SV", category: "SUV", style: "suv", dimensions: [4970, 2047, 1814, 2998], power: 635, sprint: 3.8, topSpeed: 290, seats: 5, drive: "4x4", color: "#a3522b", face: { lamp: "slim", grille: "box", tail: "bar", doors: 4, blackRoof: true }, shape: { boxiness: 0.6, roofDrop: 0.12, noseHeight: 1.05 } },
  { id: "land-rover-defender-110", brand: "landrover", name: "Defender 110 V8", category: "Off-road", style: "off-roader", dimensions: [4820, 1996, 1967, 3022], power: 525, sprint: 5.4, topSpeed: 240, seats: 5, drive: "4x4", color: "#6f7a66", face: { lamp: "round", grille: "box", tail: "vertical", doors: 4, cladding: true, blackRoof: true }, shape: { boxiness: 0.86, noseHeight: 1.12, cowlHeight: 1.24 }, extras: { spareWheel: true } },
  // Toyota
  { id: "toyota-land-cruiser-300", brand: "toyota", name: "Land Cruiser 300", category: "Off-road", style: "suv", dimensions: [4985, 1980, 1945, 2850], power: 415, sprint: 6.7, topSpeed: 210, seats: 7, drive: "4x4", color: "#f0f0ec", face: { lamp: "square", grille: "box", tail: "blocks", doors: 4, chrome: true }, shape: { boxiness: 0.78, clearance: 0.235, noseHeight: 1.16, cowlHeight: 1.26, tailHeight: 1.24, wheelRadius: 0.4, flare: 0.05 }, extras: { roofRails: true } },
  { id: "toyota-land-cruiser-250", brand: "toyota", name: "Land Cruiser 250", category: "Off-road", style: "off-roader", dimensions: [4925, 1980, 1935, 2850], power: 204, sprint: 10.9, topSpeed: 170, seats: 7, drive: "4x4", color: "#b09b74", face: { lamp: "round", grille: "box", tail: "vertical", doors: 4, cladding: true, blackRoof: true }, shape: { boxiness: 0.88, cabin: { cowl: 0.27, roofFront: 0.36, roofRear: 0.96, tail: 0.99 } }, extras: { roofRails: true } },
  { id: "toyota-gr-supra", brand: "toyota", name: "GR Supra 3.0", category: "Sports & GT", style: "gt", dimensions: [4379, 1854, 1292, 2470], power: 340, sprint: 4.3, topSpeed: 250, seats: 2, drive: "RWD", color: "#e0b000", face: { lamp: "swept", grille: "low", tail: "slim", doors: 2 } },
  // Others
  { id: "cadillac-escalade-v", brand: "cadillac", name: "Escalade-V", category: "SUV", style: "suv", dimensions: [5382, 2059, 1948, 3071], power: 682, sprint: 4.6, topSpeed: 200, seats: 7, drive: "4x4", color: "#0b0c0e", face: { lamp: "slim", grille: "box", tail: "vertical", doors: 4 }, shape: { boxiness: 0.85, noseHeight: 1.2, cowlHeight: 1.28, tailHeight: 1.24, wheelRadius: 0.41 }, extras: { roofRails: true } },
  { id: "chevrolet-corvette-c8", brand: "chevrolet", name: "Corvette Stingray C8", category: "Supercar", style: "mid-engine", dimensions: [4634, 1934, 1234, 2723], power: 482, sprint: 3.5, topSpeed: 296, seats: 2, drive: "RWD", color: "#0a57c2", face: { lamp: "swept", grille: "low", tail: "blocks", doors: 2, sideIntake: true } },
  { id: "nissan-gt-r", brand: "nissan", name: "GT-R", category: "Supercar", style: "gt", dimensions: [4710, 1895, 1370, 2780], power: 570, sprint: 2.8, topSpeed: 315, seats: 4, drive: "AWD", color: "#5b6066", face: { lamp: "swept", grille: "low", tail: "round", doors: 2 }, shape: { boxiness: 0.35, noseHeight: 0.78, cowlHeight: 0.98, tailHeight: 1.0, cabin: { cowl: 0.33, roofFront: 0.47, roofRear: 0.62, tail: 0.89 } }, extras: { wing: true } },
];

export const CATEGORIES: Category[] = ["Supercar", "Sports & GT", "Luxury sedan", "SUV", "Off-road"];
export const findCar = (id: string | null) => FLEET.find((car) => car.id === id);
