/* The skin of each car. Each car brings its own photographs and the metal of its own controls;
   the frame of the app stays black, grey and white.
   Sources: USB Totem/.../Lorenzo Marzola/GT Electric Amelie (Post 3/23, Post 3/21) and GTE17 @ Treviso (PS/F14, PS/F29).
   Finishes sampled from the satin parts of each car: Amelie copper bronze (tunnel buttons, gear plate),
   Zeal01 light bronze (wheels, mirrors, dash knobs). */
export type Finish = 'bronze' | 'gold';

export type Photo = { src: any; alt: string };

export type Skin = {
  /** The opening photograph of the Home screen: the car seen from the front three-quarter, whole, 4:3. */
  open: any; openAlt: string;
  /** Height over width of the opening photograph. */
  openR: number;
  /** The photographs of the car's own shoot, portraits 2:3, kept whole (tools/build_gallery.py). */
  gallery: Photo[];
  hero: any; heroW: number; heroH: number;
  /** The interior, where a photograph free of other marks exists. */
  /** Where the car sits in the hero photograph, as a fraction of its width and height: kept in view on any screen. */
  focus: { x: number; y: number; top: number; bottom: number };
  interior: any | null;
  interiorText: string;
  /** The metal of the car's controls: which set of rendered parts (finish), its name and its colour for the drawn controls. */
  finish: Finish;
  finishText: string;
  trim: string;
};

export const SKIN: Record<string, Skin> = {
  amelie: {
    open: require('../../assets/img/open-amelie.jpg'),
    openAlt: 'Amelie seen from the front three-quarter, on a cobbled square',
    openR: 0.75,
    gallery: [
      { src: require('../../assets/img/gallery/amelie-1.jpg'), alt: 'Amelie between two cypresses, the plain behind' },
      { src: require('../../assets/img/gallery/amelie-2.jpg'), alt: 'Amelie from the front, its four round headlamps' },
      { src: require('../../assets/img/gallery/amelie-3.jpg'), alt: 'Amelie from the rear three-quarter, at the edge of the terrace' },
      { src: require('../../assets/img/gallery/amelie-4.jpg'), alt: 'Amelie from above, the city below the terrace' },
      { src: require('../../assets/img/gallery/amelie-5.jpg'), alt: 'The cabin through the open door: cognac leather and houndstooth wool' },
      { src: require('../../assets/img/gallery/amelie-6.jpg'), alt: 'The instruments seen through the spokes of the wheel' },
      { src: require('../../assets/img/gallery/amelie-7.jpg'), alt: 'The cloverleaf on the front wing' },
      { src: require('../../assets/img/gallery/amelie-8.jpg'), alt: 'The gear lever between the cognac seats' }
    ],
    hero: require('../../assets/img/hero-amelie.jpg'), heroW: 1200, heroH: 1500,
    focus: { x: 0.5, y: 0.64, top: 0.55, bottom: 0.74 },
    interior: require('../../assets/img/interior-amelie.jpg'),
    interiorText: 'Cognac leather, houndstooth wool and herringbone carbon',
    finish: 'bronze', finishText: 'Copper bronze', trim: '#a8704f'
  },
  zeal01: {
    open: require('../../assets/img/open-zeal01.jpg'),
    openAlt: 'Zeal01 seen from the front three-quarter, on a bridge over a canal in Treviso',
    openR: 0.75,
    gallery: [
      { src: require('../../assets/img/gallery/zeal01-1.jpg'), alt: 'Zeal01 from the front, in a lane between old houses' },
      { src: require('../../assets/img/gallery/zeal01-2.jpg'), alt: 'Zeal01 in profile, in a cobbled courtyard' },
      { src: require('../../assets/img/gallery/zeal01-3.jpg'), alt: 'Zeal01 from behind, on a bridge' },
      { src: require('../../assets/img/gallery/zeal01-4.jpg'), alt: 'Zeal01 on a country road, far off' },
      { src: require('../../assets/img/gallery/zeal01-5.jpg'), alt: 'Zeal01 with the door open, in a courtyard' },
      { src: require('../../assets/img/gallery/zeal01-6.jpg'), alt: 'The cabin: ivory leather and blue and grey houndstooth' },
      { src: require('../../assets/img/gallery/zeal01-7.jpg'), alt: 'A light bronze wheel and its Michelin tyre' },
      { src: require('../../assets/img/gallery/zeal01-8.jpg'), alt: 'The steering wheel and the start button' }
    ],
    hero: require('../../assets/img/hero-zeal01.jpg'), heroW: 1200, heroH: 1584,
    focus: { x: 0.5, y: 0.62, top: 0.53, bottom: 0.71 },
    interior: require('../../assets/img/interior-zeal01.jpg'),
    interiorText: 'Ivory leather, blue and grey houndstooth wool',
    finish: 'gold', finishText: 'Light bronze', trim: '#c4a572'
  },
  /* Gaia and Armonia: photographs from the site (redesignSito-v5/assets/img, Lorenzo Marzola at Villa Erba 2025 and
     Elia Marcon at Villa Erba 2024), the views where only the cloverleaf shows. Metal read from the photographs: to confirm. */
  gaia: {
    open: require('../../assets/img/open-gaia.jpg'),
    openAlt: 'Gaia seen from the rear three-quarter, on gravel under the trees of Villa Erba',
    openR: 0.625,
    gallery: [
      { src: require('../../assets/img/gallery/gaia-1.jpg'), alt: 'Gaia from the rear three-quarter, under the trees' },
      { src: require('../../assets/img/gallery/gaia-2.jpg'), alt: 'Checker carbon and houndstooth wool on the door' },
      { src: require('../../assets/img/gallery/gaia-3.jpg'), alt: 'The bronze window switches on the door' }
    ],
    hero: require('../../assets/img/hero-gaia.jpg'), heroW: 1200, heroH: 1500,
    focus: { x: 0.5, y: 0.6, top: 0.5, bottom: 0.72 },
    interior: require('../../assets/img/interior-gaia.jpg'),
    interiorText: 'Tan leather, houndstooth wool and checker carbon',
    finish: 'bronze', finishText: 'Satin bronze', trim: '#b58b62'
  },
  armonia: {
    open: require('../../assets/img/open-armonia.jpg'),
    openAlt: 'Armonia in profile on the steps of Villa Erba',
    openR: 0.625,
    gallery: [
      { src: require('../../assets/img/gallery/armonia-1.jpg'), alt: 'Armonia in profile before the facade of Villa Erba' }
    ],
    hero: require('../../assets/img/hero-armonia.jpg'), heroW: 1200, heroH: 1500,
    focus: { x: 0.5, y: 0.62, top: 0.55, bottom: 0.7 },
    interior: null,
    interiorText: 'First-grade tan leather and carbon fibre',
    finish: 'gold', finishText: 'Satin champagne', trim: '#cdbfa3'
  }
};

export const skinOf = (id: string) => SKIN[id] ?? SKIN.amelie;

/* The controls, modelled in Blender from Totem's CAD parts and rendered under one fixed studio light
   (tools/blender_controls.py, tools/build_sprites.py). Each picture is a sheet of frames:
   the knob at its 25 detents (16 to 28 °C in half degrees), 5 by 5; the toggle in 17 positions, On (up) to Off (down). */
export const CONTROL = {
  knob: { bronze: require('../../assets/img/knob-bronze.webp'), gold: require('../../assets/img/knob-gold.webp') },
  toggle: { bronze: require('../../assets/img/toggle-bronze.webp'), gold: require('../../assets/img/toggle-gold.webp') }
} as const;

/* The car seen from above, front up (a render of the car's own paint), and where its parts are on that picture,
   as fractions of its width and height. The charge socket sits behind the rear wheel on the right, where the
   filler cap is on the render. */
export const TOP = {
  amelie: require('../../assets/img/top-amelie.webp'),
  zeal01: require('../../assets/img/top-zeal01.webp'),
  ratio: 509 / 1128,
  at: {
    fl: { x: 0.07, y: 0.215 }, fr: { x: 0.93, y: 0.215 }, rl: { x: 0.07, y: 0.79 }, rr: { x: 0.93, y: 0.79 },
    bonnet: { x: 0.5, y: 0.15 }, boot: { x: 0.5, y: 0.93 }, left: { x: 0.13, y: 0.5 }, right: { x: 0.87, y: 0.5 },
    cabin: { x: 0.5, y: 0.5 }, flap: { x: 0.79, y: 0.855 },
    lights: [{ x: 0.2, y: 0.03 }, { x: 0.8, y: 0.03 }, { x: 0.18, y: 0.975 }, { x: 0.82, y: 0.975 }]
  }
} as const;

export const CARBON = { dark: require('../../assets/img/carbon-dark.png'), light: require('../../assets/img/carbon-light.png') } as const;

export const LOGO_GTE = require('../../assets/img/gte-logo-white.png');
export const LOGO_GTE_RATIO = 1200 / 211;

/* The car's own controls, rendered from Totem's CAD parts (app/cad/comandi, tools/blender_cad.py and
   tools/build_cad_assets.py), straight on: the parts that are touched in the metal of each car, as in its cabin, the climate plate in the dark
   satin of the dashboard. Their measures in millimetres are in cad.json,
   so a knob or a lever sits on its plate by the drawing. */
export const CAD = {
  startBezel: { bronze: require('../../assets/img/cad/start-bezel-bronze.webp'), gold: require('../../assets/img/cad/start-bezel-gold.webp') },
  startButton: { off: require('../../assets/img/cad/start-button-off.webp'), on: require('../../assets/img/cad/start-button-on.webp') },
  dnaBezel: { bronze: require('../../assets/img/cad/dna-bezel-bronze.webp'), gold: require('../../assets/img/cad/dna-bezel-gold.webp') },
  manettino: { bronze: require('../../assets/img/cad/manettino-bronze.webp'), gold: require('../../assets/img/cad/manettino-gold.webp') },
  plate: { bronze: require('../../assets/img/cad/hvac-plate-bronze.webp'), gold: require('../../assets/img/cad/hvac-plate-gold.webp') },
  knobTemp: { bronze: require('../../assets/img/cad/knob-temp-bronze.webp'), gold: require('../../assets/img/cad/knob-temp-gold.webp') },
  knobFan: { bronze: require('../../assets/img/cad/knob-fan-bronze.webp'), gold: require('../../assets/img/cad/knob-fan-gold.webp') },
  leverAc: { bronze: require('../../assets/img/cad/lever-ac-bronze.webp'), gold: require('../../assets/img/cad/lever-ac-gold.webp') },
  leverDemist: { bronze: require('../../assets/img/cad/lever-demist-bronze.webp'), gold: require('../../assets/img/cad/lever-demist-gold.webp') }
} as const;
