// Recipe for each file in public/models. Where the source files come from is listed
// in src/data/models.ts. Roles map material names (or numbers) to the names the site
// recolours; "drop" removes a part, "lamps" marks a lamp unit painted as one picture (it keeps
// its look and shines with that picture; "lamps:glow" when it should shine with its own emissive
// picture instead), anything not listed keeps its own look. A rule may end
// with a pattern for the node path ("…/Wheel_0_0") when one material means different things.
// Besides file, length (mm) and roles a car can set:
//   flip, yaw            it faces backwards, or sits askew by this many degrees, in its file
//   smooth, relax        give the paint new normals with this crease angle; relax evens out lumpy panels (rounds)
//   straighten           [tyre materials, other wheel parts]: turn posed front wheels straight
//   triangles, texture   triangle budget (150000) and largest texture side (1024)
//   dropNodes, dropBoxes remove parts by node name, or inside boxes given in metres
//   split                divide a material that keeps its colours in one flat picture
//   detail               extra simplify stages before the usual three: [roles, max error (m), least share kept, crease angle?]
//   look                 { name: [colour, metalness, roughness] } for a part that keeps its own name
//   mend                 degrees, or [degrees, cell (m)]: drop squashed triangles and merge near-equal vertices first
//   smoothAlso           parts besides the paint that get new normals when smooth is set
const PLATE = [/^License_Plate/, "drop"];
/** Material names shared by every car in the openx-assets collection. */
const OPENX = [PLATE, [/^Body$/, "paint"], [/^Rim/, "rim"], [/^Metal$/, "rim", /\/Wheel_/], [/^Metal$/, "metal"], [/Caliper/, "caliper"], [/^Lamp_White/, "headlight"], [/^Headlight/, "chrome"], [/^Body_Glass$/, "lens", /\/Frontlights/], [/^(Body_)?Glass$/, "glass"], [/^Lamp_Red|^Taillight|^Reflector_Red/, "taillight"], [/^Lens_Red/, "taillight"], [/^Lamp_Amber|^Reflector_Amber|^Lens_Amber/, "indicator"], [/^Lens_Clear/, "lens"], [/^Tire/, "tire"], [/^Chrome|^Mirror/, "chrome"], [/^(Metal_Dark|Brake_Disc|Dark_Metal)/, "darkmetal"], [/^Leather_Beige/, "leather:#8a7356"], [/^Leather|^Interior|^Headliner/, "interior"], [/Black_Gloss/, "gloss"], [/Black|Plastic|Grey/, "black"], [/^Reflector/, "metal"]];
const rims = (share, error = 0.004) => [/^rim$/, error, share], tyres = (share) => [/^tire$/, 0.004, share, 75];
/** Parts that are already light: leave them alone. */
const asIs = (names) => [names, 0, 1];
/** Bodywork that came as a dense CAD-like mesh may go below the usual 40 %; the error limit still guards the reflections. */
const body = (share) => [/^paint$/, 0.0006, share];
/** A rule's third value is tested on the path "group/…/part"; this matches the name of the part itself (the node that holds the mesh). */
const at = (name) => new RegExp(`(^|/)(?:${name})[^/]*$`);
const trim = (share) => [/^(?!paint$|glass$)/, 0.0015, share];
export const MODELS = {
  "bmw-x5": { file: "bmw_x5_g05.glb", length: 4922, triangles: 160000, roles: [[0, "drop"], [1, "drop"], [/common_Paint/, "paint"], [/Rim_Paint/, "rim"], [/Tire/, "tire"], [/Lens_red|Glass_opaque_re/, "taillight"], [15, "taillight"], [19, "taillight"], [/LightEffect/, "drop"], [33, "drop"], [14, "drop"], [/Lens_clear/, "lens"], [/Glass_glossy_clear/, "headlight", at("008_Headlights_glass_glossy")], [/Glass_1sided/, "glass"], [/Glass/, "gloss"], [/Plastic_gloss/, "gloss"], [/Plastic/, "black"], [/Brake_Discs|Aluminum/, "metal"], [/Chrome/, "chrome"], [/Emission/, "drop"], [/M_I_/, "interior"]] },
  "bmw-m3-e30": { file: "bmw-m3-e30.glb", length: 4346, smooth: 40, straighten: [/TIRE/, /^(rim|caliper|Brake_Disc)$/], roles: [[/PAINT/, "paint"], [/WINDOWS/, "glass"], [/TAILLIGHT/, "taillight"], [/HEADLIGHT/, "headlight"], [/LENS/, "keep"], [/Calipers/, "caliper"], [/PLASTIC/, "black"], [/BLACKOUT/, "gloss"], [/CHROME|MIRROR/, "chrome"], [/RIM/, "rim"], [/Logo_Plane/, "drop"]] },
  "bmw-m2": { file: "bmw-m2.glb", length: 4468, smooth: 40, relax: 5, texture: 768, straighten: [/MAT_RIM1/], roles: [[/^MAT_(BACK|FRONT)LIGHT$/, "lamps"], [2, "drop"], [5, "glass"], [1, "paint"]] },
  "bmw-x3": { file: "bmw-x3.glb", length: 4716, roles: [[/Pintura/, "paint"], [/Roda/, "rim"], [/^Carro_Freio$/, "caliper"], [/Pneu/, "keep"], [/Vidros_Vermelhos|Metal_Vermelho/, "taillight"], [/Laranja/, "indicator"], [23, "lens"], [22, "glass"], [/Cromado|Espelhos/, "chrome"], [/Metal_Farol|Refletor/, "headlight"], [/Interno/, "interior"], [/Metal_Preto|Plastico/, "black"]] },
  "porsche-911-carrera-4s": { file: "porsche-911-carrera.glb", length: 4491, straighten: [/^tire$/, /^(rim|caliper)$/], roles: [["coat", "drop"], ["license", "drop"], ["paint", "paint"], ["window", "glass"], ["glass", "lens"], ["silver", "rim"], ["Material.001", "caliper"], ["rubber", "tire"], ["plastic", "black"], ["lights", "headlight"], ["tex_shiny", "lamps:glow"], ["Material", "drop"], ["full_black", "gloss"]] },
  "porsche-911-turbo-930": { file: "porsche-911-930.glb", length: 4291, smooth: 40, dropNodes: /^Object_49$/, dropBoxes: [[[-1, 1.27, -2.5], [1, 2, 2.5]]], straighten: [/930_tire/, /930_rim/], roles: [["930_lights", "lamps"], ["paint", "paint"], ["coat", "drop"], ["plate", "drop"], [0, "drop"], ["glass", "glass"], [12, "lens"], [2, "keep"]] },
  "audi-r8": { file: "audi-r8.glb", length: 4426, smooth: 40, relax: 5, straighten: [/^tire$/, /^(rim|caliper|secondary)$/], roles: [["license_plate", "drop"], ["body", "paint"], ["glass", "glass"], ["calipers", "caliper"], ["white_lights", "headlight"], ["red_lights", "taillight"], ["material", "rim"], ["chrome", "chrome"], [/black/, "gloss"]] },
  "audi-rs5": { file: "audi-rs5.glb", length: 4723, smooth: 40, relax: 5, roles: [["Paint", "paint"], ["Glass", "glass"], ["Painted_Metal", "rim"], ["Bolts_Aloy", "metal"], ["Metal", "metal"]] },
  "audi-q7": { file: "audi_q7_2015.glb", flip: true, length: 5052, roles: OPENX },
  "audi-tt-roadster": { file: "audi_tt_2014_roadster.glb", flip: true, length: 4177, roles: OPENX },
  "mercedes-amg-gt": { file: "mercedes-benz-amg-gt.glb", length: 4546, yaw: -13.1, straighten: [/^tire$/, /^(rim|caliper|darkmetal)$/], look: { lamps: ["#ff5a48", 0, 0.3] },
    roles: [[0, "drop"], [1, "paint"], [5, "caliper"], [7, "rim"], [6, "darkmetal"], [28, "glass"], [10, "taillight"], [29, "taillight"], [11, "lamps"], [13, "headlight"], [16, "headlight"], [21, "indicator"], [20, "tire"]] },
  "mercedes-g55-amg": { file: "mercedes_g_class_2008.glb", flip: true, length: 4662, roles: OPENX },
  "mercedes-300sl": { file: "mercedes-300sl.glb", length: 4520, roles: [["main_color", "paint"], ["chrome", "chrome"], ["mid-chrome", "rim"], ["black", "black"], ["tire", "tire"], [1, "headlight"], [4, "indicator"], [5, "gloss"], [2, "drop"], [7, "lamps"]] },
  "lamborghini-revuelto": { file: "lamborghini-revuelto.glb", length: 4947, smooth: 40, relax: 5, roles: [["Body", "paint"], ["Windows", "glass"], [23, "rim"], ["Caliper", "caliper"], ["Light", "headlight"], [14, "headlight"], [/Headlight_glass/, "lens"], [/Tail_light|Taillight/, "taillight"], ["Tire", "tire"], ["Plastic", "gloss"]] },
  "lamborghini-gallardo": { file: "lamborghini-gallardo.glb", length: 4345, smooth: 40, texture: 512, roles: [["paint", "paint"], ["glass", "glass"], [27, "rim"], ["caliper", "caliper"], ["emission_1", "headlight"], ["glass_red", "taillight"], ["glass_yellow", "indicator"], [/glass_(trans|lens)/, "lens"], [16, "drop"]] },
  "lamborghini-urus": { file: "lamborghini-urus.glb", flip: true, length: 5112, smooth: 40, relax: 5, roles: [["glass", "glass"]], split: { 0: [["#ffd21f", 70, "paint"], ["#888888", 40, "darkmetal"], ["#050505", 24, "gloss"]], 1: [["#ffd21f", 70, "caliper"], ["#ef2a2a", 60, "taillight"], ["#ff6d20", 50, "indicator"], ["#dcdcdc", 30, "headlight"], ["#a8a8a8", 30, "rim"], ["#2f2f2f", 14, "tire"]] } },
  "mclaren-p1-gtr": { file: "mclaren-p1-gtr.glb", length: 4588, smooth: 40, roles: [[/^(main_body|wing)$/, "paint"], [/windows$/, "glass"], ["headlight_glass", "lens"], ["headlight_light", "headlight"], [/tail_light_(light|glass)/, "taillight"], ["brake", "caliper"], ["rims", "rim"], ["side_mirrors_glass", "chrome"]] },
  "koenigsegg-one": { file: "koenigsegg-one.glb", length: 4500, roles: [["glass", "glass"], [17, "paint"], ["emit", "headlight"], ["Material.011", "headlight"], ["remit", "taillight"], ["Material.003", "taillight"]] },
  "land-rover-defender-110": { file: "land-rover-defender-110.glb", length: 4639, dropNodes: /^Object_669$/, triangles: 130000, straighten: [/^tire$/, /^(Material|Material\.001|metal)$/], roles: [["glass", "glass"], [4, "paint"], ["Material.002", "tire"], ["rubber", "black"], ["chrome", "metal"], ["Material.006", "headlight", at("Object_(391|465)$")], ["Material.006", "taillight", at("Object_(72|118)$")], ["Material.006", "indicator", at("Object_(70|116)$")], ["Material.007", "indicator"], ["Material.009", "indicator"]] },
  "gmc-hummer-ev": { file: "gmc_hummer_2021.glb", flip: true, length: 5507, roles: OPENX },
  "toyota-supra-mk4": { file: "toyota-supra-mk.glb", length: 4514, smooth: 40, roles: [[/^TOYOTA_SUPRA_(BRAKE|MAIN)_LIGHT$/, "lamps"], [/CAR_PAINT/, "paint"], [/WINDOWS/, "glass"], [/RIM/, "rim"], [/SHADOW/, "drop"], [/MIRROR/, "chrome"], [/LIGHT_GLASS/, "keep"]] },
  "nissan-350z": { file: "nissan_350z_2003.glb", flip: true, length: 4310, roles: OPENX },
  "nissan-skyline-r32": { file: "nissan_skyline_gtr_1989.glb", flip: true, length: 4545, smooth: 40, roles: OPENX },
  "mclaren-765lt": { file: "mclaren-765lt.glb", length: 4600, triangles: 240000, detail: [rims(0.02), tyres(0.08), trim(0.15)], look: { carbon_fiber: ["#0d0d0f", 0, 0.32] },
    roles: [["material_0", "drop"], ["car_paint", "paint"], ["rims", "rim"], ["calipers", "caliper"], ["tyre", "tire"], ["glass", "lens", at("Object_(15|41)$")], ["glass", "glass"], ["glass_black", "gloss"], ["mirror", "chrome"], ["black_matte", "black"], ["black", "black"], ["headlight_grille", "black"],
      [/^headlight(s|_emissive_material)$/, "headlight"], ["taillight_emissive_material", "taillight"], ["taillight_glass", "lens"], ["seats", "interior"], ["interior", "interior"], ["metal", "metal"], ["exhaust", "darkmetal"], ["brake_disc", "metal"], ["brake_disc_holes", "black"], ["logo_outline", "chrome"]] },
  "porsche-911-turbo-s-992": { file: "porsche-911-turbo-s-992.glb", length: 4535, triangles: 250000, detail: [rims(0.09, 0.002), asIs(/^(tire|caliper)$/), trim(0.25)],
    roles: [["Material.013", "drop"], ["Material.024", "paint"], ["Material.025", "rim"], ["Material.030", "caliper"], ["Material.036", "tire"], ["Material.026", "glass"], ["Material.011", "glass"], [/^Material\.0(19|22)$/, "lens"],
      ["Material", "taillight"], ["Material.007", "taillight"], ["Material.005", "headlight"], ["Material.028", "interior"], ["Material.004", "black"], ["Material.038", "chrome"], ["Material.012", "chrome"]] },
  "nissan-gtr-r35": { file: "nissan-gtr-r35.glb", length: 4710, triangles: 250000, texture: 512, detail: [tyres(0.08), asIs(/^(paint|rim)$/)],
    roles: [["Plate", "drop"], ["CarPaint", "paint"], ["Metal.001", "rim", at("Brakes")], ["Metal.001", "gloss"], ["Material", "caliper"], ["Material.001", "black"], ["Plastic.001", "tire", at("Brakes")], [/^Plastic/, "black"], ["Reflective_Plastic", "gloss"],
      ["Glass", "lens", at("Headlights|LedStript|Front Light|Taillights|Rear Bumper Light")], ["Glass", "glass"], ["Glass.001", "taillight"], ["Red_Light", "taillight"], ["Light", "headlight", at("LedStript")], [/^Light/, "metal"], ["Blinker", "indicator"],
      ["Metal", "metal"], ["Window_Shading", "black"], ["Mirror", "chrome"]] },
  "bugatti-chiron": { file: "bugatti-chiron.glb", flip: true, length: 4544, triangles: 110000, smooth: 40, relax: 5, smoothAlso: /^(paint|Darker_Parts)$/, look: { Darker_Parts: ["#0b0d12", 0.5, 0.15] },
    roles: [["Body", "paint"], ["Rims", "rim"], ["Caliper", "caliper"], ["Tire", "tire"], ["Windshield", "glass"], ["Glass", "lens", at("Headlight")], ["Glass", "glass"], ["Headlight_glass", "lens"], ["Headlights-Lights", "headlight"],
      ["Tail-light-LIGHT", "taillight"], ["Tail-light-glass", "lens"], ["Tail-light-glass-turning", "indicator"], ["Turning_lights_left", "indicator"], [/^(Silver|Mirror|exhaust)$/, "chrome"], ["Steel", "metal"],
      ["Interior_1", "leather"], [/^Interior_/, "interior"], ["Plastic", "black"]] },
  "ferrari-sf90-stradale": { file: "ferrari-sf90-stradale.glb", length: 4710, yaw: -13.7, triangles: 90000, dropNodes: /^Plane/, straighten: [/^rubber$/, /^(rim|caliper|brake_dics)$/],
    roles: [["lights", "lamps"], ["body_paint", "paint"], [/^metal/, "rim"], ["brake_calipers", "caliper"], ["glass", "glass"], ["mirror", "chrome"], ["exhaust", "metal"], [/^silver/, "metal"]] },
  "porsche-taycan": { file: "porsche-taycan.glb", length: 4963, triangles: 250000, texture: 512, detail: [tyres(0.02), rims(0.1), trim(0.12), body(0.22)],
    roles: [["corpus1", "paint"], [/^Whel_color_(black|white)$/, "rim"], ["whell_metal", "metal"], ["brake", "caliper"], ["Rubber1", "tire"], ["lambert1", "metal"], ["MIRROR", "chrome"],
      ["headlight_white_color", "headlight"], ["red_headlight", "taillight"], ["Glass_headlight", "lens"], ["glass2", "glass"], [/^(Black_glass1|glass_specular)$/, "gloss"], [/^(Black_plastick1|Black_metal1|Carbon_black1)$/, "black"], [/^(SKIN|Potolok1)$/, "interior"]] },
  "rolls-royce-ghost": { file: "rolls-royce-ghost.glb", length: 5546, triangles: 230000, texture: 512, detail: [asIs(/^(tire|caw_tyre|caliper)$/), trim(0.25)],
    roles: [["light", "lamps"], ["Car_Paint", "paint"], ["Stainless_Steel", "rim", at("polySurface(574|511|521|544|52\\d|53\\d)_")], [/^(Stainless_Steel|outterior_metal|mirror_12)$/, "chrome"], ["brake_small", "caliper"], [/^(car_brakee|srew_brake|car_body333)$/, "metal"],
      ["car_glass", "glass"], [/^(car_side_window_black|interior_back_window_black)$/, "glass"],
      [/^(seat|interior_car_under_white_carpet|interior_under_plus|interior_box_white|inter_seat_under|interior_car_side_wall|interior_white_dash_board|interior_clock|interior_metal_ring|interior_srean_under_platic|interior_scren_stant_metal|interior_mettal_switch|interior_doow_bag|interior_metal1)$/, "leather:#cfc4b0"],
      [/^(interior_|car_stearing)/, "interior"], [/^(weel_r|under_car_wwe|phong82|front_small_blacks|car_front_small_wind_grill|under_the_car_2_box)$/, "black"]] },
  "chevrolet-corvette-c7": { file: "chevrolet-corvette-c7.glb", length: 4492, triangles: 250000, texture: 512, detail: [tyres(0.1), rims(0.4, 0.002), [/^caliper$/, 0.002, 0.15], trim(0.2)],
    roles: [[/^(Shadow|License_Plate|LicensePlate_Frame)$/, "drop"], ["Car_Paint", "paint"], ["material", "rim"], ["Brake_Caliper", "caliper"], ["TireMaterial", "tire"], ["Windows", "glass"],
      [/^(Car_Paint_2|Glossy_Plastic|WindowBorder|Exhaust_Housing)$/, "gloss"], [/^(Plastic|Rubber|Wipers|Mesh|Undercarriage)$/, "black"], [/^(Chrome|Side_Mirrors|Reflectors|Lug_Nuts|Exhaust)$/, "chrome"], ["Interior", "interior"],
      ["Daylight_Cover", "headlight"], [/^(Main_Headlight_Lens|Headlight_Cover|Blinker_Glass_Cover|Tail_Lights_White_Cover)$/, "lens"], [/^(Tail_Lights_Red_Cover|Tail_Lights_Red_Cover_2|Spoiler_Light_Cover)$/, "taillight"], ["Side_Reflectors_Cover", "indicator"]] },
  "lamborghini-countach-lpi800": { file: "lamborghini-countach-lpi800.glb", flip: true, length: 4870, triangles: 205000, texture: 512, detail: [tyres(0.25), asIs(/^(paint|rim|caliper)$/)],
    roles: [[/^Material\.0(01|29)$/, "drop"], ["Material.012", "paint"], ["Material.011", "rim"], ["Material.042", "caliper"], ["Material.025", "tire"], ["Material.020", "metal"], ["Material.003", "chrome"], ["Material.004", "glass"], ["Material.008", "lens"],
      ["Material.005", "headlight"], ["Material.009", "taillight"], [/^Material\.0(10|16)$/, "chrome"], ["Material.007", "gloss"], [/^Material\.01[78]$/, "black"]] },
  "mercedes-amg-glc63": { file: "mercedes-amg-glc63.glb", smooth: 50, relax: 6, length: 4750, triangles: 240000, detail: [tyres(0.2), asIs(/^(paint|rim|caliper)$/), trim(0.3)],
    roles: [[/^Material\.02[02]$/, "drop"], ["Material.019", "drop", at("Object_22[1357]$")], [/^Material(\.017)?$/, "paint"], ["Material.001", "rim"], ["Material.006", "rim", at("Object_85$")], ["Material.006", "paint", at("Object_52$")], ["Material.002", "caliper"], ["Material.003", "tire", at("Object_7[789]$")], ["Material.003", "black"],
      ["Material.005", "metal"], [/^Material\.0(06|12|14|21)$/, "chrome"], [/^Car_plastic_dark(\.001)?$/, "black"], ["Material.011", "black"], ["Glass.002", "glass"], ["Glass.001", "lens"],
      ["Material.009", "headlight"], [/^Material\.01[56]$/, "taillight"]] },
  "range-rover-sport-l494": { file: "range-rover-sport-l494.glb", length: 4850, triangles: 200000, mend: [1, 0.0003],
    detail: [[/^(darkmetal|lens|Material\.008|Mat\.4)$/, 0.003, 0.02], tyres(0.3), rims(0.6, 0.002), asIs(/^paint$/), trim(0.1)], look: { "Material.008": ["#9aa4a8", 1, 0.3] },
    roles: [[/^(hamna|Material\.015|Material\.009)$/, "drop"], ["Car_Paint", "paint"], ["Glossy_Black", "rim", at("Custom_Rim_(Black|Mec)")], ["Blurry_Chrome", "chrome", at("Custom_Rim")], ["Glossy_Black", "gloss"], [/^(Windows|Mat\.001)$/, "gloss"],
      ["Custom_Rear_Bumper_Wheel_Arch_Vent_Lines__0", "darkmetal", at("Inner_Spoiler")], [/^(Custom_Rear_Bumper_Wheel_Arch_Vent_Lines__0|Diff_Plastic|Blocker|Rubber_-_Black|Plastic|Material\.005)$/, "black"],
      [/^(Chrome|Mirror|Material\.010)$/, "chrome"], [/^(Blurry_Chrome|X_Blurry_Chrome|Brake_Disc|Brake_Hub|Material\.016)$/, "metal"], ["Tire_No_Sidewall", "tire"],
      [/^(Light_Clear_Glass|Darker_Clear_Glass|Material\.004|Material\.007)$/, "lens"], ["Front_Bumper_DRLs", "headlight"], [/^(TailLights|Red_Taillights_Bump_Glass|Mat\.4)$/, "taillight"], [/^(Front_Sig_Ligh|TailLight_LEDs)$/, "indicator"]] },
  // Our own model, built by tools/landcruiser.py: it already uses the role names.
  "toyota-land-cruiser-300": { file: "toyota-land-cruiser-300.glb", length: 4985, triangles: 220000, roles: [] },
};
