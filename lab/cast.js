// The cast: ten riders, every piece our own. Names are ours.
// shape: a preset name from shape.js, or the values themselves.
export const CAST = [
  {
    name: 'Halo Courier',
    note: 'Built to the flight-courier picture: capped helmet with a blue face plate, white and orange flight jacket, olive cargo trousers, strap, pouch and holster.',
    head: ['Pilot helmet', 'White orange'], top: ['Flight jacket', 'White orange'], bottom: ['Cargo trousers', 'Olive'], feet: ['Flight boots', 'White orange'],
    extras: [['Sling pouch', 'Orange'], ['Thigh holster', 'Charcoal']], deck: 'Sunrise',
    shape: { height: 1.05, legs: 1.1, arms: 1.06, shoulders: 0.98, limbs: 0.86, build: 0.9, head: 0.9 },
  },
  {
    name: 'Night Prowl',
    note: 'Our take on the sketch: tall and slim, faceted mask with a jaw respirator, flared collar, cropped jacket, clawed gauntlets.',
    head: ['Facet mask', 'Night pink'], top: ['Crop bomber', 'Night pink'], bottom: ['Skinny', 'Black'], feet: ['Flight boots', 'Purple'],
    extras: [['Gauntlets', 'Steel']], deck: 'Night grid', shape: 'Tall lanky',
  },
  {
    name: 'Mochi',
    note: 'Cat-ear helmet, hoodie, cargo shorts and runners.',
    head: ['Cat ears', 'Cream black'], top: ['Hoodie', 'Purple'], bottom: ['Cargo shorts', 'Blue'], feet: ['Runners', 'Red green'],
    extras: [], deck: 'Tide', shape: 'Standard',
  },
  {
    name: 'Aiko',
    note: 'A human on the same skeleton: hair, a drawn face that blinks, blazer, slim trousers. The skeleton has no face, finger, hair or cloth joints, so none of those move.',
    head: ['Hair (human)', 'Black hair'], top: ['School blazer', 'Navy'], bottom: ['Skinny', 'Navy'], feet: ['High-tops', 'White'],
    extras: [], deck: 'Split', shape: { height: 0.98, legs: 1.06, shoulders: 0.84, limbs: 0.76, build: 0.8, head: 1.04, hands: 0.86, feet: 0.92 },
  },
  {
    name: 'Brick',
    head: ['Block', 'Yellow'], top: ['Puffer', 'Green'], bottom: ['Baggy', 'Brown'], feet: ['Flight boots', 'Tan'],
    extras: [], deck: 'Checker', shape: 'Short stocky',
  },
  {
    name: 'Pip',
    head: ['Dome', 'Mint coral'], top: ['Tee', 'Orange'], bottom: ['Cargo shorts', 'Beige'], feet: ['Slip-ons', 'Checker'],
    extras: [['Headphones', 'Orange']], deck: 'Arrow', shape: 'Kid size',
  },
  {
    name: 'Volt',
    head: ['Fin', 'Blue white'], top: ['Panel jacket', 'Signal'], bottom: ['Joggers', 'Black'], feet: ['Runners', 'Blue'],
    extras: [], deck: 'Split', shape: 'Broad',
  },
  {
    name: 'Sunny',
    head: ['Cat ears', 'Pink white'], top: ['Work shirt', 'Yellow'], bottom: ['Baggy', 'Denim'], feet: ['High-tops', 'Blue orange'],
    extras: [['Headphones', 'Teal']], deck: 'Plain wood', shape: 'Standard',
  },
  {
    name: 'Rook',
    head: ['Dome', 'Yellow black'], top: ['Flight jacket', 'Black lime'], bottom: ['Cargo trousers', 'Charcoal'], feet: ['Flight boots', 'Black lime'],
    extras: [['Sling pouch', 'Black']], deck: 'Night grid', shape: 'Slim',
  },
  {
    name: 'Ronin Kid',
    note: 'Built to the swordsman picture: spiky hair with a short tail, stern drawn face, slate cape-jacket over a red wrap tunic, rope belt and pouch, balloon trousers, ankle boots, a great sword. The sword rides on the back for skating; "Picture pose" under Own actions puts it on the shoulder. No cloth, hair or finger joints, so none of those move.',
    head: ['Spiky hair (human)', 'Charcoal'], top: ['Wrap tunic and cape', 'Slate red'], bottom: ['Balloon trousers', 'Charcoal'], feet: ['Ankle boots', 'Slate'],
    extras: [['Rope belt', 'Tan'], ['Sword on back', 'Steel']], deck: 'Plain wood',
    shape: { height: 1.0, legs: 1.1, torso: 0.98, shoulders: 0.86, arms: 1.0, limbs: 0.84, build: 0.84, head: 0.85, hands: 0.92, feet: 0.94 }, // slim youth, about 6 heads tall
  },
];
