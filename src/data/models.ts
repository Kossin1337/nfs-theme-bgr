export type License = "CC BY 4.0" | "CC BY-SA 4.0" | "CC BY 4.0, MPL 2.0";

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
  "porsche-911-c4s": { author: "JK3Dstudios", title: "Porsche 911 C4S 2020 Aerokit", source: "https://sketchfab.com/3d-models/ee69c474a1cc4085944cde4cb7ae87db", license: "CC BY 4.0" },
  "porsche-911-carrera-4s": { author: "Lionsharp Studios", title: "(FREE) Porsche 911 Carrera 4S", source: "https://sketchfab.com/3d-models/d01b254483794de3819786d93e0e1ebf", license: "CC BY-SA 4.0" },
  "porsche-911-turbo-930": { author: "Lionsharp Studios", title: "FREE 1975 Porsche 911 (930) Turbo", source: "https://sketchfab.com/3d-models/8568d9d14a994b9cae59499f0dbed21e", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "mercedes-amg-gt": { author: "Yan Carvalho", title: "Mercedes Benz AMG GT", source: "https://sketchfab.com/3d-models/661dcab94455463784651a3ebc63cfb9", license: "CC BY 4.0" },
  "mercedes-300sl": { author: "Lexyc16", title: "Mercedes-Benz 300 SL Gullwing", source: "https://sketchfab.com/3d-models/505241c829c540a4921533000736904e", license: "CC BY 4.0", fixed: ["calipers"] },
  "bmw-m2": { author: "Manuel Contento", title: "BMW M2", source: "https://sketchfab.com/3d-models/394feedd0a0742c595917c7b0f6edcad", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "bmw-x3": { author: "tonielpro520", title: "2020 BMW X3", source: "https://sketchfab.com/3d-models/5142078aebec406688e19401985050ec", license: "CC BY 4.0" },
  "bmw-m3-e30": { author: "Martin Trafas", title: "[FREE] BMW M3 E30", source: "https://sketchfab.com/3d-models/ac3c7013434e403e8faff87948caf422", license: "CC BY 4.0" },
  "audi-r8": { author: "wallon", title: "Audi R8", source: "https://sketchfab.com/3d-models/e17e438f076f4427a58d93aa779edaed", license: "CC BY 4.0" },
  "audi-rs5": { author: "WillisChiejina", title: "Audi RS5", source: "https://sketchfab.com/3d-models/75d636ab26b1423ca61ffd0fd758fd0a", license: "CC BY 4.0", fixed: ["calipers"] },
  "mclaren-p1-gtr": { author: "ALIEEEN", title: "Free McLaren P1 GTR", source: "https://sketchfab.com/3d-models/d805bec04cf5407fa7c036c20c726d39", license: "CC BY 4.0", fixed: ["paint"] },
  "bugatti-veyron-ss": { author: "andikapratamaw", title: "Bugatti Veyron 16.4 Super Sport - Lowpoly", source: "https://sketchfab.com/3d-models/0ee4c65face949efa4500deb17c79150", license: "CC BY 4.0", fixed: ["calipers"] },
  "koenigsegg-gemera": { author: "ALIEEEN", title: "Free Koenigsegg Gemera", source: "https://sketchfab.com/3d-models/8bae74bd359940508717afb5c1f212a3", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "koenigsegg-one": { author: "iSteven", title: "Koenigsegg One:1", source: "https://sketchfab.com/3d-models/b4e5a4c5fa5d4d45acd6715d3325254f", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "pagani-zonda-cinque": { author: "Ajay Gawde", title: "Pagani Zonda Cinque", source: "https://sketchfab.com/3d-models/71a48cb9822a4289a90f29f644ee564e", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "rolls-royce-phantom": { author: "Jaggu_wrld", title: "rollsroyce phantom", source: "https://sketchfab.com/3d-models/1a2f117c8f1b4324b5a5dd70d38d396b", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "land-rover-defender-110": { author: "meeww", title: "Land Rover Defender 110", source: "https://sketchfab.com/3d-models/5773ec04488b46148816b5f7a9f3f44f", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "toyota-supra-mk4": { author: "Martin Trafas", title: "Toyota Supra MK IV (1994)", source: "https://sketchfab.com/3d-models/eb9bb1eb41db431cb078088ae1ce45f8", license: "CC BY 4.0", fixed: ["calipers"] },
  "chevrolet-camaro": { author: "everhard", title: "1970 Chevrolet Camaro Pro Touring", source: "https://sketchfab.com/3d-models/dfad2dbf7db0401bb4cad60f657ff765", license: "CC BY 4.0", fixed: ["rims", "calipers"] },
  "audi-q7": { author: "razor24, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "audi-tt-roadster": { author: "razor24, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "mercedes-g55-amg": { author: "Lexyc16, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0", fixed: ["calipers"] },
  "mercedes-sl65-black": { author: "Ajay Gawde, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "gmc-hummer-ev": { author: "Ajay Gawde, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0", fixed: ["calipers"] },
  "nissan-350z": { author: "Blue3D, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
  "nissan-skyline-r32": { author: "Blue3D, adapted by Dogan Ulus", title: "openx-assets", source: "https://github.com/bounverif/openx-assets", license: "CC BY 4.0, MPL 2.0" },
};

export const hasModel = (id: string) => id in MODELS;
export const modelUrl = (id: string) => `/models/${id}.glb`;
