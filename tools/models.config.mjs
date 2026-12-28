// Recipe for each file in public/models. Where the source files come from is listed
// in src/data/models.ts. Roles map material names (or numbers) to the names the site
// recolours; "drop" removes a part, anything not listed keeps its own look.
const PLATE = [/^License_Plate/, "drop"];
/** Material names shared by every car in the openx-assets collection. */
const OPENX = [PLATE, [/^Body$/, "paint"], [/^(Body_)?Glass$/, "glass"], [/^(Rim|Metal$)/, "rim"], [/Caliper/, "caliper"], [/^Lamp_White|^Headlight/, "headlight"], [/^Lamp_Red|^Taillight|^Reflector_Red/, "taillight"], [/^Lens_Red/, "taillight"], [/^Lamp_Amber|^Reflector_Amber|^Lens_Amber/, "indicator"], [/^Lens_Clear/, "lens"], [/^Tire/, "tire"], [/^Chrome|^Mirror/, "chrome"], [/^(Metal_Dark|Brake_Disc|Dark_Metal)/, "darkmetal"], [/^Leather_Beige/, "leather:#8a7356"], [/^Leather|^Interior|^Headliner/, "interior"], [/Black_Gloss/, "gloss"], [/Black|Plastic|Grey/, "black"], [/^Reflector/, "metal"]];
export const MODELS = {
  "bmw-x5": { file: "bmw_x5_g05.glb", length: 4922, triangles: 160000, error: 0.003, roles: [[0, "drop"], [1, "drop"], [/common_Paint/, "paint"], [/Rim_Paint/, "rim"], [/Tire/, "tire"], [/Lens_red|Glass_opaque_re/, "taillight"], [15, "taillight"], [19, "taillight"], [/LightEffect_Fr/, "headlight"], [/LightEffect/, "drop"], [33, "drop"], [14, "drop"], [/Lens_clear/, "lens"], [/Glass_1sided/, "glass"], [/Glass/, "gloss"], [/Plastic_gloss/, "gloss"], [/Plastic/, "black"], [/Brake_Discs|Aluminum/, "metal"], [/Chrome/, "chrome"], [/Emission/, "drop"], [/M_I_/, "interior"]] },
  "bmw-m3-e30": { file: "bmw-m3-e30.glb", length: 4346, roles: [[/PAINT/, "paint"], [/WINDOWS/, "glass"], [/TAILLIGHT/, "taillight"], [/HEADLIGHT/, "headlight"], [/LENS/, "keep"], [/Calipers/, "caliper"], [/PLASTIC/, "black"], [/BLACKOUT/, "gloss"], [/CHROME|MIRROR/, "chrome"], [/RIM/, "rim"], [/Logo_Plane/, "drop"]] },
  "bmw-m2": { file: "bmw-m2.glb", length: 4468, texture: 768, roles: [[2, "drop"], [5, "glass"], [1, "paint"]] },
  "bmw-x3": { file: "bmw-x3.glb", length: 4716, roles: [[/Pintura/, "paint"], [/Roda/, "rim"], [/^Carro_Freio$/, "caliper"], [/Pneu/, "keep"], [/Vidros_Vermelhos|Metal_Vermelho/, "taillight"], [/Laranja/, "indicator"], [23, "lens"], [22, "glass"], [/Cromado|Espelhos/, "chrome"], [/Metal_Farol|Refletor/, "headlight"], [/Interno/, "interior"], [/Metal_Preto|Plastico/, "black"]] },
  "porsche-911-carrera-4s": { file: "porsche-911-carrera.glb", length: 4491, roles: [["coat", "drop"], ["license", "drop"], ["paint", "paint"], ["window", "glass"], ["glass", "lens"], ["silver", "rim"], ["Material.001", "caliper"], ["rubber", "tire"], ["plastic", "black"], ["lights", "headlight"], ["Material", "drop"], ["full_black", "gloss"]] },
  "porsche-911-c4s": { file: "porsche-911-c4s.glb", length: 4519, roles: [["glass", "glass"]], split: { 0: [["#ffffff", 999, "drop", [0.805, 0.115, 0.985, 0.203]], ["#ffffff", 999, "caliper", [0.815, 0.2, 0.98, 0.295]], ["#27262c", 9, "paint", [0, 0.09, 0.7, 0.62]], ["#27262c", 9, "paint", [0, 0, 0.36, 0.09]], ["#d9dfe8", 24, "rim"], ["#191c20", 9, "black"]] } },
  "porsche-911-turbo-930": { file: "porsche-911-930.glb", length: 4291, roles: [["paint", "paint"], ["coat", "drop"], ["plate", "drop"], [0, "drop"], ["glass", "glass"], [12, "lens"], [2, "keep"]] },
  "audi-r8": { file: "audi-r8.glb", length: 4426, roles: [["license_plate", "drop"], ["body", "paint"], ["glass", "glass"], ["calipers", "caliper"], ["white_lights", "headlight"], ["red_lights", "taillight"], ["material", "rim"], ["chrome", "chrome"], [/black/, "gloss"]] },
  "audi-rs5": { file: "audi-rs5.glb", length: 4723, roles: [["Paint", "paint"], ["Glass", "glass"], ["Painted_Metal", "rim"], ["Bolts_Aloy", "metal"], ["Metal", "metal"]] },
  "audi-q7": { file: "audi_q7_2015.glb", flip: true, length: 5052, roles: OPENX },
  "audi-tt-roadster": { file: "audi_tt_2014_roadster.glb", flip: true, length: 4177, roles: OPENX },
  "mercedes-amg-gt": { file: "mercedes-benz-amg-gt.glb", length: 4546, roles: [[0, "drop"], [1, "paint"], [5, "caliper"], [7, "rim"], [6, "darkmetal"], [28, "glass"], [10, "taillight"], [29, "taillight"], [20, "tire"]] },
  "mercedes-g55-amg": { file: "mercedes_g_class_2008.glb", flip: true, length: 4662, roles: OPENX },
  "mercedes-sl65-black": { file: "mercedes_sl65amg_2008_black.glb", flip: true, length: 4605, roles: [["Glass", "glass"], ["Carbon", "gloss"], ...OPENX] },
  "mercedes-300sl": { file: "mercedes-300sl.glb", length: 4520, roles: [["main_color", "paint"], ["chrome", "chrome"], ["mid-chrome", "rim"], ["black", "black"], ["tire", "tire"], [1, "glass"], [2, "drop"], [7, "keep"]] },
  "lamborghini-revuelto": { file: "lamborghini-revuelto.glb", length: 4947, roles: [["Body", "paint"], ["Windows", "glass"], [23, "rim"], ["Caliper", "caliper"], ["Light", "headlight"], [14, "headlight"], [/Headlight_glass/, "lens"], [/Tail_light|Taillight/, "taillight"], ["Tire", "tire"], ["Plastic", "gloss"]] },
  "lamborghini-gallardo": { file: "lamborghini-gallardo.glb", length: 4345, texture: 512, roles: [["paint", "paint"], ["glass", "glass"], [27, "rim"], ["caliper", "caliper"], ["emission_1", "headlight"], ["glass_red", "taillight"], ["glass_yellow", "indicator"], [/glass_(trans|lens)/, "lens"], [16, "drop"]] },
  "lamborghini-urus": { file: "lamborghini-urus.glb", flip: true, length: 5112, roles: [["glass", "glass"]], split: { 0: [["#ffd21f", 70, "paint"], ["#888888", 40, "darkmetal"], ["#050505", 24, "gloss"]], 1: [["#ffd21f", 70, "caliper"], ["#ef2a2a", 60, "taillight"], ["#ff6d20", 50, "indicator"], ["#dcdcdc", 30, "headlight"], ["#a8a8a8", 30, "rim"], ["#2f2f2f", 14, "tire"]] } },
  "mclaren-p1-gtr": { file: "mclaren-p1-gtr.glb", length: 4588, roles: [[/windows$/, "glass"], ["headlight_glass", "lens"], ["headlight_light", "headlight"], [/tail_light_(light|glass)/, "taillight"], ["brake", "caliper"], ["rims", "rim"], ["side_mirrors_glass", "chrome"]] },
  "bugatti-veyron-ss": { file: "bugatti-veyron.glb", length: 4462, roles: [[0, "paint"], [2, "rim"]] },
  "pagani-zonda-cinque": { file: "pagani-zonda-cinque.glb", length: 4435, roles: [["windows", "glass"]], split: { 1: [["#ff8428", 80, "paint"]] } },
  "koenigsegg-gemera": { file: "koenigsegg-gemera.glb", flip: true, length: 4975, roles: [["Main_Body", "paint"], ["Windows", "glass"], [22, "headlight"], [24, "taillight"]] },
  "koenigsegg-one": { file: "koenigsegg-one.glb", length: 4500, roles: [["glass", "glass"], [17, "paint"]] },
  "rolls-royce-phantom": { file: "rolls-royce-phantom.glb", length: 5762, roles: [["car_body_in", "paint"], [4, "glass"], [0, "chrome"], [3, "chrome"], [5, "headlight"], [8, "headlight"], [38, "lens"]] },
  "land-rover-defender-110": { file: "land-rover-defender-110.glb", length: 4639, dropNodes: /^Object_669$/, triangles: 130000, error: 0.003, roles: [["glass", "glass"], [4, "paint"], ["rubber", "tire"], ["chrome", "metal"]] },
  "gmc-hummer-ev": { file: "gmc_hummer_2021.glb", flip: true, length: 5507, roles: OPENX },
  "toyota-supra-mk4": { file: "toyota-supra-mk.glb", length: 4514, roles: [[/CAR_PAINT/, "paint"], [/WINDOWS/, "glass"], [/RIM/, "rim"], [/SHADOW/, "drop"], [/MIRROR/, "chrome"], [/LIGHT_GLASS/, "keep"]] },
  "nissan-350z": { file: "nissan_350z_2003.glb", flip: true, length: 4310, roles: OPENX },
  "nissan-skyline-r32": { file: "nissan_skyline_gtr_1989.glb", flip: true, length: 4545, roles: OPENX },
  "chevrolet-camaro": { file: "chevrolet-camaro-pro.glb", flip: true, length: 4775, roles: [["body", "paint"], [/glass/, "glass"], ["chrome", "chrome"], ["lamp", "keep"]] },
};
