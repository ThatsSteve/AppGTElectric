/* The build of each car: every photograph of its own shoot and what was chosen for it (owner, 9 December 2026: "the
   making of" opens all the photographs and the configuration, the options and the bespoke requests, where known).
   Only what the repository documents, each line with its source:
   - Amelie: redesignSito-v5/_source/news/articles.json (Lagoon Teal, Truffle Brown Nappa, houndstooth made for the
     car, matte carbon with herringbone, satin bronze, ORAM suspension, cigar humidor); app/foto-gt-electric/README.md
     (chassis 16); GT Series/Brochure/_Catalogo Foto USB/catalogo_foto_USB.csv (comfort seats, wood wheel);
     redesignSito-v5/_source/PROPOSTA.md (billet wheels).
   - Zeal01: articles.json (Azzurro Pervinca variation, blue and cream Nappa, houndstooth, diamond carbon, satin gold,
     carbon seats with leather bolsters, adjustable suspension, CNC details, quilted doors, leather headliner, blue
     Brembo calipers with gold lettering); skin.ts and the CSV (bronze round-hole wheels).
   - Gaia: articles.json (Verde EVO); skin.ts (interior, satin bronze, read from the photographs, to confirm); CSV (tan
     wheel, bronze wheels, bonnet lined in leather, quilted boot).
   - Armonia: articles.json (blue developed for the owner, tan leather and carbon); skin.ts (satin champagne, to
     confirm); brand/00-regole-vigenti.md (Villa Erba Public Award 2024).
   Suppliers of the leather, the fabric and the seats are never named (brand rules). The photographs of Amelie and
   Zeal01 are the cleared set of app/foto-gt-electric, 900 px on the long side; Gaia and Armonia keep the few cleared
   ones of their gallery. */
import type { Photo } from './skin';
import { SKIN } from './skin';

export type Build = { photos: Photo[]; sheet: { label: string; value: string }[]; bespoke: string[] };

/** The photographs the app shows (owner, 9 December 2026, round 16: the main ones, not all): nine a car, in the
   order of a walk round it, outside, details, cabin. The numbers are places in `photos` below; the others stay in
   the repository and in the list, for whoever wants the whole shoot later. */
const MAIN: Record<string, number[]> = {
  amelie: [0, 6, 11, 14, 18, 19, 23, 25, 26],
  zeal01: [0, 2, 4, 5, 10, 12, 13, 15, 18]
};
export function mainPhotos(id: string): Photo[] {
  const b = BUILD[id]; if (!b) return [];
  const m = MAIN[id];
  return m ? m.map(i => b.photos[i]).filter(Boolean) : b.photos.slice(0, 9);
}

export const BUILD: Record<string, Build> = {
  amelie: {
    photos: [
    { src: require('../../assets/img/car/amelie/dsc1662.jpg'), alt: "Amelie from the front three-quarter, on the cobbled terrace" },
    { src: require('../../assets/img/car/amelie/dsc1635.jpg'), alt: "Amelie from the front, its four round headlamps" },
    { src: require('../../assets/img/car/amelie/dsc1658.jpg'), alt: "Amelie from the front three-quarter, the city behind" },
    { src: require('../../assets/img/car/amelie/dsc1642.jpg'), alt: "Amelie from the front three-quarter, close" },
    { src: require('../../assets/img/car/amelie/dsc1607.jpg'), alt: "Amelie from the front three-quarter, from above" },
    { src: require('../../assets/img/car/amelie/dsc1712.jpg'), alt: "Amelie from the front, between the cypresses" },
    { src: require('../../assets/img/car/amelie/dsc1423.jpg'), alt: "Amelie in profile between two cypresses, at sunset" },
    { src: require('../../assets/img/car/amelie/dsc1445.jpg'), alt: "Amelie on the terrace, the city below" },
    { src: require('../../assets/img/car/amelie/dsc1594.jpg'), alt: "Amelie on the terrace, from above" },
    { src: require('../../assets/img/car/amelie/dsc1464.jpg'), alt: "Amelie from the rear three-quarter, among the cypresses" },
    { src: require('../../assets/img/car/amelie/dsc1701.jpg'), alt: "Amelie from the rear three-quarter, between the cypresses" },
    { src: require('../../assets/img/car/amelie/dsc1633.jpg'), alt: "Amelie from the rear three-quarter, before the villa" },
    { src: require('../../assets/img/car/amelie/dsc1632.jpg'), alt: "Amelie from behind, its round tail lamps" },
    { src: require('../../assets/img/car/amelie/dsc1626.jpg'), alt: "Amelie from behind, before the villa" },
    { src: require('../../assets/img/car/amelie/dsc1467.jpg'), alt: "The grille and the round headlamps, close" },
    { src: require('../../assets/img/car/amelie/dsc1704.jpg'), alt: "The cloverleaf on the front wing" },
    { src: require('../../assets/img/car/amelie/dsc1705.jpg'), alt: "A round tail lamp, lit" },
    { src: require('../../assets/img/car/amelie/dsc1430.jpg'), alt: "The tail lamp lit and the plate" },
    { src: require('../../assets/img/car/amelie/dsc1432.jpg'), alt: "The charging port on the rear wing, closed" },
    { src: require('../../assets/img/car/amelie/dsc1475.jpg'), alt: "The cabin through the open door: Truffle Brown leather and houndstooth" },
    { src: require('../../assets/img/car/amelie/dsc1476.jpg'), alt: "The seats and the wood wheel from above" },
    { src: require('../../assets/img/car/amelie/dsc1438.jpg'), alt: "The cabin from the passenger door: the wood wheel and the houndstooth seat" },
    { src: require('../../assets/img/car/amelie/dsc1674.jpg'), alt: "The houndstooth seat and the wood wheel" },
    { src: require('../../assets/img/car/amelie/dsc1507.jpg'), alt: "The instruments seen through the spokes of the wheel" },
    { src: require('../../assets/img/car/amelie/dsc1506.jpg'), alt: "The centre console in carbon, the gear plate and its buttons" },
    { src: require('../../assets/img/car/amelie/dsc1493.jpg'), alt: "The gear lever in the car's bronze, between the seats" },
    { src: require('../../assets/img/car/amelie/dsc1488.jpg'), alt: "The door panel in houndstooth, its bronze handle" },
    { src: require('../../assets/img/car/amelie/dsc1553.jpg'), alt: "The door panel and the pull strap" },
    { src: require('../../assets/img/car/amelie/dsc1571.jpg'), alt: "Herringbone carbon on the seat back" }
    ],
    sheet: [
      { label: 'Paint', value: 'Lagoon Teal metallic, a tribute to Venice' },
      { label: 'Leather', value: 'Nappa in Truffle Brown' },
      { label: 'Cloth', value: 'Houndstooth created for this car alone' },
      { label: 'Seats', value: 'Comfort seats, houndstooth inserts and leather bolsters' },
      { label: 'Steering wheel', value: 'Wood rim' },
      { label: 'Carbon', value: 'Matte, Totem\'s weave with a herringbone pattern' },
      { label: 'Metal finishes', value: 'Satin bronze, outside and in' },
      { label: 'Wheels', value: 'Machined from billet, in bronze' },
      { label: 'Suspension', value: 'Electronically controlled, by ORAM' }
    ],
    bespoke: ['A cigar humidor, made for the car']
  },
  zeal01: {
    photos: [
    { src: require('../../assets/img/car/zeal01/f4.jpg'), alt: "Zeal01 from the front three-quarter, on the bridge" },
    { src: require('../../assets/img/car/zeal01/f5.jpg'), alt: "Zeal01 from the front, on a bridge over the canal" },
    { src: require('../../assets/img/car/zeal01/f10.jpg'), alt: "Zeal01 in profile, beside the canal" },
    { src: require('../../assets/img/car/zeal01/f14.jpg'), alt: "Zeal01 in profile, before an old facade" },
    { src: require('../../assets/img/car/zeal01/f6.jpg'), alt: "Zeal01 from behind, on the bridge" },
    { src: require('../../assets/img/car/zeal01/f9.jpg'), alt: "The door and the satin gold mirror" },
    { src: require('../../assets/img/car/zeal01/f8.jpg'), alt: "The bonnet and the windscreen, the canal behind" },
    { src: require('../../assets/img/car/zeal01/f31.jpg'), alt: "The cloverleaf on the wing" },
    { src: require('../../assets/img/car/zeal01/f16.jpg'), alt: "The door handle in satin gold" },
    { src: require('../../assets/img/car/zeal01/f17.jpg'), alt: "The mirror in satin gold" },
    { src: require('../../assets/img/car/zeal01/f38.jpg'), alt: "A bronze wheel and its Michelin tyre" },
    { src: require('../../assets/img/car/zeal01/f30.jpg'), alt: "The charging port, closed" },
    { src: require('../../assets/img/car/zeal01/f13.jpg'), alt: "The cabin from the open door: cream leather and blue" },
    { src: require('../../assets/img/car/zeal01/f27.jpg'), alt: "The dashboard and the steering wheel" },
    { src: require('../../assets/img/car/zeal01/f20.jpg'), alt: "The steering wheel and the instruments" },
    { src: require('../../assets/img/car/zeal01/f21.jpg'), alt: "The instruments, close" },
    { src: require('../../assets/img/car/zeal01/f29.jpg'), alt: "The houndstooth seats and the console" },
    { src: require('../../assets/img/car/zeal01/f25.jpg'), alt: "A seat in cream and blue leather" },
    { src: require('../../assets/img/car/zeal01/f26.jpg'), alt: "The quilted door panel" }
    ],
    sheet: [
      { label: 'Paint', value: 'A variation of Azzurro Pervinca, a triple-layer metallic applied by hand' },
      { label: 'Leather', value: 'Nappa in mid-blue and cream, contrast stitching' },
      { label: 'Cloth', value: 'Houndstooth woven for this car' },
      { label: 'Seats', value: 'Carbon fibre, leather side bolsters' },
      { label: 'Carbon', value: 'Matte, diamond weave' },
      { label: 'Metal finishes', value: 'Satin gold' },
      { label: 'Wheels', value: 'Round-hole, in bronze, on Michelin tyres' },
      { label: 'Brakes', value: 'Brembo calipers in blue with gold lettering' },
      { label: 'Suspension', value: 'Adjustable front and rear, by ORAM' }
    ],
    bespoke: ['Details machined from solid', 'Quilted door panels', 'A leather headliner with its own stitching']
  },
  gaia: {
    photos: SKIN.gaia.gallery,
    sheet: [
      { label: 'Paint', value: 'Verde EVO, a triple-layer with the hue of extra virgin olive oil' },
      { label: 'Interior', value: 'Tan leather, houndstooth wool and checker carbon' },
      { label: 'Steering wheel', value: 'Tan leather' },
      { label: 'Metal finishes', value: 'Satin bronze' },
      { label: 'Wheels', value: 'Bronze' }
    ],
    bespoke: ['The underside of the bonnet lined in tan leather', 'A boot quilted in tan leather']
  },
  armonia: {
    photos: SKIN.armonia.gallery,
    sheet: [
      { label: 'Paint', value: 'A triple-layer metallic blue developed by Totem for its owner' },
      { label: 'Interior', value: 'First-grade tan leather, carbon fibre in view' },
      { label: 'Metal finishes', value: 'Satin champagne' },
      { label: 'Award', value: 'Villa Erba Public Award 2024' }
    ],
    bespoke: []
  }
};
