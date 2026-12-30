/** "Own work" marks models made for this site: they need no credit. */
export type License = "CC BY 4.0" | "CC BY-SA 4.0" | "CC BY 4.0, MPL 2.0" | "Own work";

export interface ModelCredit {
  author: string;
  title: string;
  source: string;
  license: License;
  /** Options this model can't show because the colour is part of a picture. */
  fixed?: ("paint" | "rims" | "calipers")[];
}

export const LICENSE_URLS: Record<string, string> = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "MPL 2.0": "https://www.mozilla.org/MPL/2.0/",
};

/**
 * Every 3D car, keyed by fleet id, with the credit its licence requires. The
 * credits page is built from this list, so keep an entry for each file in
 * public/models and never publish a model without one.
 */
export const MODELS: Record<string, ModelCredit> = {
  "bmw-x5": { author: "BMW AG / BMW Car IT", title: "Digital Car 3D, BMW X5 (G05)", source: "https://github.com/bmwcarit/digital-car-3d", license: "CC BY 4.0", fixed: ["calipers"] },
  "lamborghini-revuelto": { author: "ALIEEEN", title: "Free Lamborghini Revuelto", source: "https://sketchfab.com/3d-models/cf52245eb68f48daa909c7ad2a8deaa3", license: "CC BY 4.0" },
  "lamborghini-urus": { author: "Kai Xiang", title: "Lamborghini Urus 2018", source: "https://sketchfab.com/3d-models/32964087f5d24c3e90482724ddfc2fef", license: "CC BY 4.0" },
  "lamborghini-gallardo": { author: "Artem P", title: "Lamborghini Gallardo 2010", source: "https://sketchfab.com/3d-models/ff0eb2242d0e42eb8b7034b4db639e56", license: "CC BY 4.0" },
  "porsche-911-carrera-4s": { author: "Lionsharp Studios", title: "(FREE) Porsche 911 Carrera 4S", source: "https://sketchfab.com/3d-models/d01b254483794de3819786d93e0e1ebf", license: "CC BY-SA 4.0" },
  "porsche-911-turbo-930": { author: "Lionsharp Studios", title: "FREE 1975 Porsche 911 (930) Turbo", source: "https://sketchfab.com/3d-models/8568d9d14a994b9cae59499f0dbed21e", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "mercedes-amg-gt": { author: "Yan Carvalho", title: "Mercedes Benz AMG GT", source: "https://sketchfab.com/3d-models/661dcab94455463784651a3ebc63cfb9", license: "CC BY 4.0" },
  "mercedes-300sl": { author: "Lexyc16", title: "Mercedes-Benz 300 SL Gullwing", source: "https://sketchfab.com/3d-models/505241c829c540a4921533000736904e", license: "CC BY 4.0", fixed: ["calipers"] },
  "bmw-m2": { author: "Manuel Contento", title: "BMW M2", source: "https://sketchfab.com/3d-models/394feedd0a0742c595917c7b0f6edcad", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "bmw-x3": { author: "tonielpro520", title: "2020 BMW X3", source: "https://sketchfab.com/3d-models/5142078aebec406688e19401985050ec", license: "CC BY 4.0" },
  "bmw-m3-e30": { author: "Martin Trafas", title: "[FREE] BMW M3 E30", source: "https://sketchfab.com/3d-models/ac3c7013434e403e8faff87948caf422", license: "CC BY 4.0" },
  "audi-r8": { author: "wallon", title: "Audi R8", source: "https://sketchfab.com/3d-models/e17e438f076f4427a58d93aa779edaed", license: "CC BY 4.0" },
  "audi-rs5": { author: "WillisChiejina", title: "Audi RS5", source: "https://sketchfab.com/3d-models/75d636ab26b1423ca61ffd0fd758fd0a", license: "CC BY 4.0", fixed: ["calipers"] },
  "mclaren-p1-gtr": { author: "ALIEEEN", title: "Free McLaren P1 GTR", source: "https://sketchfab.com/3d-models/d805bec04cf5407fa7c036c20c726d39", license: "CC BY 4.0" },
  "koenigsegg-one": { author: "iSteven", title: "Koenigsegg One:1", source: "https://sketchfab.com/3d-models/b4e5a4c5fa5d4d45acd6715d3325254f", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "land-rover-defender-110": { author: "meeww", title: "Land Rover Defender 110", source: "https://sketchfab.com/3d-models/5773ec04488b46148816b5f7a9f3f44f", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "toyota-supra-mk4": { author: "Martin Trafas", title: "Toyota Supra MK IV (1994)", source: "https://sketchfab.com/3d-models/eb9bb1eb41db431cb078088ae1ce45f8", license: "CC BY 4.0", fixed: ["calipers"] },
  "audi-q7": { author: "razor24, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "audi-tt-roadster": { author: "razor24, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "mercedes-g55-amg": { author: "Lexyc16, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0", fixed: ["calipers"] },
  "gmc-hummer-ev": { author: "Ajay Gawde, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0", fixed: ["calipers"] },
  "nissan-350z": { author: "Blue3D, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "nissan-skyline-r32": { author: "Blue3D, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "mclaren-765lt": { author: "Zain Jafar", title: "Mclaren 765LT", source: "https://sketchfab.com/3d-models/mclaren-765lt-3ec7192e747a4cad9e82c1681aef6112", license: "CC BY 4.0" },
  "porsche-911-turbo-s-992": { author: "fewdd", title: "Porsche 911 Turbo S 2020", source: "https://sketchfab.com/3d-models/porsche-911-turbo-s-2020-68d8ef218d7e42adbd4425dc43629705", license: "CC BY 4.0" },
  "nissan-gtr-r35": { author: "Ciasny", title: "Nissan GTR R35", source: "https://sketchfab.com/3d-models/nissan-gtr-r35-51c912a8310c4e00a82ad7673d84228a", license: "CC BY 4.0" },
  "bugatti-chiron": { author: "ALIEEEN", title: "Free Bugatti Chiron", source: "https://sketchfab.com/3d-models/free-bugatti-chiron-374890e62c5a44e9a739ca638b6e0a18", license: "CC BY 4.0" },
  "ferrari-sf90-stradale": { author: "_Sheep19", title: "2020 Ferrari SF90 Stradale", source: "https://sketchfab.com/3d-models/2020-ferrari-sf90-stradale-b5bd45c9ebd54d25b990a38de04d72e2", license: "CC BY 4.0" },
  "porsche-taycan": { author: "Mikhail Hamanovich", title: "Porshe Taycan", source: "https://sketchfab.com/3d-models/porshe-taycan-c6004141452e4d3ab048bf0fee52666d", license: "CC BY 4.0" },
  "rolls-royce-ghost": { author: "Jagguz_wrld", title: "Rolls Royce Ghost", source: "https://sketchfab.com/3d-models/rolls-royce-ghost-a45a10b1225644739475f8dd541f8875", license: "CC BY 4.0" },
  "chevrolet-corvette-c7": { author: "Martin Trafas", title: "Chevrolet Corvette (C7)", source: "https://sketchfab.com/3d-models/chevrolet-corvette-c7-2b509d1bce104224b147c81757f6f43a", license: "CC BY 4.0" },
  "lamborghini-countach-lpi800": { author: "Lexyc16", title: "2021 Lamborghini Countach LPI 800-4", source: "https://sketchfab.com/3d-models/2021-lamborghini-countach-lpi-800-4-d76b94884432422b966d1a7f8815afb5", license: "CC BY 4.0" },
  "mercedes-amg-glc63": { author: "wks", title: "Mercedes- Benz GLC63 S AMG E Performance 2023", source: "https://sketchfab.com/3d-models/mercedes-benz-glc63-s-amg-e-performance-2023-fa61dba175cf467c8df8a4b400648076", license: "CC BY 4.0" },
  "range-rover-sport-l494": { author: "Ken Davie", title: "2016 Custom Land Rover Range Rover Sport", source: "https://sketchfab.com/3d-models/2016-custom-land-rover-range-rover-sport-54b717eea6ab44f9820736cbbc4dd566", license: "CC BY-SA 4.0", fixed: ["calipers"] },
  "toyota-land-cruiser-300": { author: "BGR Garage", title: "Land Cruiser 300, built by tools/landcruiser.py", source: "", license: "Own work" },
};

export const hasModel = (id: string) => id in MODELS;
export const modelUrl = (id: string) => `${import.meta.env.BASE_URL}models/${id}.glb`;
