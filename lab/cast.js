// Ready-made characters. Data only. "ours" lists the parts made by us;
// everything else in a character is Shopify's file from the mirror.
// Pieces are named as in wearables.json (theirs) and own/own.json (ours).
export const CAST = [
  {
    name: 'Screenshot outfit',
    head: ['Spire'], top: ['Hoodie', 'Purple'], bottom: ['Shorts', 'Blue'], feet: ['Runners', 'Green Orange'], deck: 'Blue Marble',
    shape: 'Standard', ours: [],
  },
  {
    name: 'Night Prowl',
    head: ['Facet mask (own)'], top: ['Crop bomber (own)', 'Night pink'], bottom: ['Skinny', 'Black'], feet: ['Boots', 'Purple'], deck: 'Night pink (own)',
    extras: 'Collar and gauntlets (own)', shape: 'Tall lanky',
    ours: ['mask', 'jacket', 'collar', 'gauntlets', 'deck colours', 'body shape'],
  },
  {
    name: 'Own robot',
    head: ['Dome (own)'], top: ['Panel jacket (own)', 'Signal'], bottom: ['Cargo trousers (own)', 'Signal'], feet: ['Block boots (own)', 'Signal'], deck: 'Signal (own)',
    shape: 'Standard', ours: ['mask', 'top', 'bottom', 'shoes', 'deck colours'],
  },
  {
    name: 'Brick',
    head: ['Slab (own)'], top: ['Puffer Jacket', 'Green'], bottom: ['Baggy', 'Grey'], feet: ['Boots', 'Orange'], deck: 'Steps',
    shape: 'Short stocky', ours: ['mask', 'body shape'],
  },
  {
    name: 'Stilt',
    head: ['Antenna'], top: ['Work Shirt', 'Yellow'], bottom: ['Skinny', 'Green'], feet: ['Converse', 'White'], deck: 'Slash',
    shape: 'Tall lanky', ours: ['body shape'],
  },
  {
    name: 'Pip',
    head: ['Twin fin (own)'], top: ['Shirt', 'Orange'], bottom: ['Baggy Shorts', 'Beige'], feet: ['Vans', 'Green'], deck: 'Chevron',
    eyes: { style: 'happy', colour: '#ffd08a' }, shape: 'Kid size', ours: ['mask', 'body shape'],
  },
  {
    name: 'Atlas',
    head: ['Shark'], top: ['Panel jacket (own)', 'Rust'], bottom: ['Jogger', 'Rock'], feet: ['Block boots (own)', 'Rust'], deck: 'Purple Wave',
    shape: 'Broad', ours: ['top', 'shoes', 'body shape'],
  },
  {
    name: 'Wisp',
    head: ['Dome (own)'], top: ['Jeans Jacket', 'Purple'], bottom: ['Cargo trousers (own)', 'Ice'], feet: ['Slippers', 'Blue'], deck: 'Signal (own)',
    eyes: { style: 'ring', colour: '#a3f3ff' }, shape: 'Slim', ours: ['mask', 'bottom', 'deck colours', 'body shape'],
  },
  {
    name: 'Volt',
    head: ['Slab (own)'], top: ['Hoodie', 'Green'], bottom: ['Shorts', 'Pink'], feet: ['Runners', 'Blue'], deck: 'Night pink (own)',
    eyes: { style: 'cross', colour: '#fff2a3' }, extras: 'Gauntlets (own)', shape: 'Standard', ours: ['mask', 'gauntlets', 'deck colours'],
  },
];
