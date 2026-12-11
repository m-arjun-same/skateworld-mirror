# Shopify BFCM Skate — Study Notes

Study only. On 11 December 2026 the page's public static files (HTML,
scripts, styles, fonts, models, textures, audio) were copied into this
repo as data. Nothing was run, loaded or tested on the machine that made
the copy, so whether the mirror plays is unverified until checked in a
browser. No API, data or multiplayer endpoint was fetched.

Source page: https://bfcm.shopify.com/skate

## What it is

Shopify's BFCM 2026 (Black Friday / Cyber Monday) post-event replay: a
3D skateboarding game, not a shop. There is no checkout, cart, search or
account control on this route. A linked dashboard at the site root shows
replay figures from the peak minute (Fri 27 Nov 2026, 17:01 UTC):
$6,831,538 sales/min, 61,586 orders/min, 174,070 items/min. Those numbers
are recorded replay data, not live sales — the same $6,831,538 figure is
painted on a billboard inside the game world.

## The world

A bright, low-poly coastal skate park, seen from a third-person camera
behind the skater. One full-viewport WebGL canvas; the interface around
it is plain HTML (four buttons, top right).

- **Start:** you drop in at the top of a ramp. Arrow-key and SPACE
  graphics are painted on the ramp itself.
- **Landmarks:** a giant black globe wrapped in "SHOPIFY / BFCM" text,
  a food truck, a crane, a waterfall, beach and turquoise ocean to the
  right, offshore wind turbines, sailboats, palm trees, a soccer ball,
  checkered flags and bunting, ivy-covered buildings, solar panels.
- **Billboards in the world:** "THAT'S A WRAP / BFCM 2026", "SALES THIS
  MINUTE $6,831,538", "NEW YORK TOP CITY", "MINUTE AT THE PEAK".
- **Alive:** clouds, water, the rotating globe and other skaters move.
  The loader is a black screen with a purple wireframe globe, the
  Shopify bag logo, a "BFCM 2026" ring and a percentage; it takes
  roughly 10–20 seconds.
- **UI:** only four buttons exist in the page — BFCM (back to the
  dashboard), Checklist, Multiplayer ("8 skaters in the public room",
  seen fluctuating 6–8), and Radio/volume.

## Characters

- **The player:** a skater in a black hoodie, green cargo pants, orange
  shoes, helmet/headphones, on a board. The page's asset list names the
  player models `rider` and `skate`, plus `clips` (probably the
  animations — a guess from the name).
- **Named NPCs, from the page's asset list:** ClothingMerchant,
  ConstructionGuy, FoodGuy, GroundCargoBot, Lifeguard, ServerGuy,
  SkateMerchant. Their in-world behaviour was not observed in detail.
- **Other skaters:** the multiplayer panel lists named skaters with
  ONLINE / AWAY / OFFLINE status and a presence dot (Sofia, Lucas,
  Noah, Emma, Mia, Liam and dozens more). That presence is live; it was
  not copied and no endpoint for it was visible.
- **World model:** one `beach` model, plus props — sailboat, train,
  backpack, milestone bag, BFCM letters.

## Quests and challenges (the Checklist panel, 0/16 total)

Quests (8): collect B·F·C·M (0/4); find all infra-zone power icons
(0/4); track down hidden milestone bags (0/3); beat the beach time
trial; beat the food-truck points challenge; deliver the package to the
infra zone (0/2); change your outfit; customise your deck.

Challenges (8): grind five strings of flags in a row (0/5); grind the
crane's arm; grind the arc over the globe; spin 3,000° in a casper or
primo on the teal bump; double backflip off the waterfall; nose manual
into a grind; grind 30 m of coping in one go; score a goal with the
soccer ball.

Controls: skate WASD/arrows, jump Space, manual double-tap S and hold,
nose manual double-tap W and hold, respawn Backspace.

Radio panel: play/pause, "NOW PLAYING" marquee (seen: "FEEL LIKE JENNY
— J3N2000"), next track, volume slider. No track list or file name is
shown.

## Technology (what could actually be seen)

- Interface: React. Physics: a library called Rapier. Models are `.glb`,
  textures are compressed KTX2.
- The 3D engine's name was **not** confirmed. The file types point to
  three.js, but that is not proven, and no script, model, texture,
  audio or file URLs were exposed anywhere readable.
- Single-page app with two routes: `/skate` (the game) and `/` (the
  replay dashboard). Unknown paths fall back to the app.

## Confirmed from a text scan of the scripts

- **3D engine:** three.js, revision string `187`, shipped as
  `three.core`, `three.webgpu` and `three.tsl` chunks (WebGPU renderer
  and TSL shader language), driven through react-three-fiber with drei.
- **Bundler:** Vite (`__vite__mapDeps`, hashed chunk names, assets
  resolved relative to each script with `import.meta.url`).
- **Physics:** Rapier (2.85 MB chunk). **Textures:** KTX2 with a Basis
  transcoder (js + wasm), webp fallbacks for some.
- **Other chunks seen:** `AtlantisLevel` (a second, underwater level
  with its own `atlantis` model), `VirtualShadows`, `Inspector`,
  `vision_bundle` (MediaPipe face landmarker), `gameAnalytics`, `Dux`.
- **Characters are modular:** 8 `Head_*`, 5 `top_*`, 5 `bottom_*`,
  5 `feet_*` models plus `rider`, `board`, `skate` and `clips`.
- **Audio:** 28 `.m4a` and 21 `.webm` files (beds, cues, voices,
  waves, gulls and so on).

## Calls to servers found in the scripts (none fetched, none removed)

These are still in the code and will fail or reach the named host when
the mirror is opened:

- `wss://gamesync.bfcm.shop/ws` and `https://gamesync.bfcm.shop/session`
  (multiplayer)
- `https://bfcm.shopify.com/.well-known/dux?v2` and
  `https://www.googletagmanager.com/gtm.js` (analytics)
- `/v1/metrics` and `/v1/logs` (telemetry; base address not identified)
- `https://www.gstatic.com/draco/versioned/decoders/1.5.5/`,
  `https://cdn.jsdelivr.net/gh/pmndrs/drei-assets@master/basis/`,
  `https://raw.githack.com/pmndrs/drei-assets/.../hdri/` (library
  default decoder and environment paths)
- `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm`
  and a `storage.googleapis.com/mediapipe-models/.../face_landmarker.task`
  model
- `https://cdn.shopify.com/b/shopify-brochure2-assets/...woff2` (a font)

## Changes made to the copied files

- HTML: 94 `https://bfcm.shopify.com/cdn/` addresses rewritten to
  `/skateworld-mirror/cdn/`; the page's session token value blanked.
  The same shell is saved as `skate/index.html`, `index.html` and
  `404.html`.
- `application-DaC-JNCU.js`: one string, the route the app compares the
  address with, changed from `/skate` to `/skateworld-mirror/skate`.
- Nothing else in any script was edited.

## How the character is assembled

Read on 11 December 2026 from the `.glb` files parsed as data (header JSON,
plus a local decode of the compressed buffers with the stock meshoptimizer
decoder) and from a text read of the `World` and `VirtualShadows` scripts.
None of the page's scripts were run. Things marked "inferred" were not
seen working.

### There is no body

The skater is a robot made only of what it wears. Four skinned pieces
(head, top, bottom, feet) plus the board make the whole figure; hands are
part of the top, legs part of the bottom. There is no skin-coloured body
mesh underneath.

| File | What it holds | Triangles |
|---|---|---|
| `rider` | The skeleton `Armature_V1` (36 joints) and a stand-in board mesh `Board_mesh` (positions and weights only, uncompressed) | 3,516 |
| `Head_*` (8) | One skinned head each, weighted to Chest/Neck/Head | 1,484 – 2,690 |
| `top_*` (5) | One skinned top each, including arms and hands | 3,390 – 4,662 |
| `bottom_*` (5) | One skinned bottom each | 1,250 – 1,978 |
| `feet_*` (5) | One skinned pair of shoes each | 2,580 – 4,706 |
| `board` | The real deck, skinned to 6 board joints | 3,516 |
| `skate` | A separate static skate prop (not skinned), custom `_UBER_COLOR` attributes | 3,558 |
| `clips` | 37 bare nodes and 168 animations, no mesh | 0 |

A full outfit is roughly 9,000 – 14,000 triangles plus the board.

- **Compression:** every piece except `rider` requires
  `EXT_meshopt_compression` (no Draco, no textures inside the files).
  `skate` and the small props also use `KHR_mesh_quantization`.
- **Made with:** glTF-Transform v4.5.1; `skate` by a script named
  `scripts/skate/build_skate.ts`.
- **Each piece carries its own copy of the whole armature** (38 nodes),
  with the same joint order and the same inverse bind matrices as
  `rider`, so any piece can be bound to the one live skeleton.

### The skeleton (`Armature_V1`, 36 joints)

`Root` → `Hip` → `Spine1` → `Spine2` → `Chest` → `Neck` → `Head`;
`Chest` → `Arm_Upper.L/R` → `Arm_Lower.L/R`; `Chest` → `Arm_IK.L/R` and
`Hand_IK.L/R` → `Hand.L/R`; `Hip` → `Leg_Upper.L/R` → `Leg_Lower.L/R`;
`Root` → `Leg_IK.L/R` → `foot.L/R` → `toe.L/R`; `Root` →
`Leg_Target.L/R`; `Root` → `Board` → `Deck` → `Front_Bend`,
`Center_Bend`, `Back_Bend`; `Board` → `Front_Axle`, `Back_Axle`.

- The board is part of the same skeleton, so a trick clip moves rider
  and board together.
- Hands and feet hang off IK control joints, not off the lower arm and
  lower leg. The clips are baked, so they play without an IK solver; the
  script also has its own foot code (`Leg_IK`, `Leg_Target`) for pushing.
- Rest pose: about 1.55 m tall, facing +Z, head joint at 1.23 m, board
  under the feet at the origin.

### How pieces are attached (from the `World` script)

1. Load `rider`, find `Board_mesh`, take its skeleton and its parent.
2. For each slot, take the first skinned mesh in the piece's file and
   make a new skinned mesh from its geometry, **bound to the rider's
   skeleton** with the rider's bind matrix. The piece's own armature is
   thrown away.
3. Name it `wear:head`, `wear:top`, `wear:bottom`, `wear:feet`,
   `wear:board` and add it beside `Board_mesh`. New pieces are added
   hidden as `wear:<slot>~` and swapped in when ready; the stand-in
   board is hidden once the real deck is on.
4. A function `mergeWearables` can merge the four pieces into one
   `wear:body` mesh (fewer draw calls for other skaters — inferred).

### How colour works (no textures on the clothes)

- Each vertex stores a **colour index** in `TEXCOORD_0` x (raw integer
  0, 1, 2 …; y is 0).
- **Heads:** the mesh extras carry a `colours` list of hex values; index
  → colour.
- **Tops, bottoms, feet:** the mesh extras carry a `cells` list. A table
  in the `VirtualShadows` script (104 named palette colours, 15
  garments) maps each cell to a part ("Primary", "Secondary", "Detail
  3" …) and each **colourway** maps parts to palette colours. A shade
  number darkens or lightens by steps of 0.87. That is how one hoodie
  file gives Green, Blue, Dark Blue, Purple and Brown. 52 colourways in
  all; every cell in every file is covered by the table (checked).
- **Board:** 8 cells and 8 decks ("Purple Wave", "Blue Marble", "Steps",
  "Slash", "Chevron" and three event decks), each deck with 8 colours
  and a graphic placed from the `Logos_and_Patterns` atlas. Index →
  deck colour is inferred from the matching counts.
- Other vertex data: `COLOR_1` (small sets of values, probably masks),
  `TEXCOORD_1/2`, and `_PRINT_1/_PRINT_2` (where a chest or leg print
  from the atlas goes). Not decoded further.
- **Faces:** each head's extras describe a `screen` (an ellipsoid or
  sphere patch on the Head joint, with aspect and height). The eyes are
  drawn on it by a shader, not modelled.

### The animations (`clips`, 168)

Rotation and translation tracks on the joints by name (the four landing
clips also scale). 76 are originals, 8 are `__turned` twins of the
sideways slides, and 84 are `__switch` twins of all of those (the same
move in the other stance).

- **Riding:** Ride Idle (5.8 s), Push, Slow Stop, Brake Frontside,
  Stand Idle (9.5 s), Stand Pivot, Step Off, Jump on Board.
- **Flip tricks:** Ollie, Kickflip, 360 Flip, Impossible, Hardflip,
  360 Shuv, Varial Kickflip, Wallkick.
- **Grinds and slides:** 50-50, 5-0, Nose Grind, BS/FS Boardslide,
  BS/FS Noseslide, BS/FS Bluntslide, BS/FS Darkslide (+ Dark Enter/Exit).
- **Manuals:** Manual, Nose Manual, Casper Slide, Nose Casper Slide,
  Primo Slide, each with Enter/Exit.
- **Grabs:** Method, Mute, Stalefish, Judo, Indy, Crossbone, Nose Grab,
  Tail Grab, Tuck Knee, Melon, each with Intro and Outro.
- **Landings and hits:** Soft Landing 1/2, Hard Landing 1/2, Soft Hit,
  Hard Hit.

How a clip is chosen (from the script's tables, not seen running): a
list marks each clip as looping or one-shot; named actions map to clips
with a speed and a blend time (for example Jump → Ollie, 0.25 s
blend); grabs play Intro → hold → Outro; a grind's clip is picked from
how the board meets the rail (forward or backward, nose, tail or
centre), with the `__turned` twin for the other facing; `__switch`
twins are used when the rider is in switch stance.

### The named people

`ClothingMerchant`, `ConstructionGuy`, `FoodGuy`, `Lifeguard`,
`ServerGuy` and `SkateMerchant` are single skinned meshes (7,900 –
12,600 triangles) on a second skeleton, `Armature_NPCs` (20 – 21
joints), each with 3 animations of its own. `GroundCargoBot` has its
own skeleton and 4 animations. In the game they are labelled as bots
("Lifeguard Bot", "Shipping Bot", "Deck Bot", "Ice Cream Bot", "Tailor
Bot").

### Character lab (rebuilt 11 December 2026: own-made on the kept skeleton)

`/lab/` on this site is a page of our own code. Everything worn and drawn
in it is made by that code at page load: heads, tops with hands, bottoms,
shoes, add-ons, the board, palettes, prints, deck graphics, eye shapes
and the drawn look. None of the game's scripts, wear pieces, textures or
tables are loaded.

Kept from the game, and nothing else: the rider's skeleton
(`Armature_V1`, 36 joints, board joints included) and its 168 motions.
The two files are copied unchanged to `lab/rig/rider.glb` and
`lab/rig/clips.glb`, so the lab reads nothing outside `lab/`.
Third-party code: three.js 0.182 and the meshoptimizer decoder (still
needed, because the motion file is meshopt-compressed).

Removed from the lab in this rebuild: `lab/wearables.json` (tables read
out of the game's script), `lab/own/` (pieces whose skin weights were
transferred from the game's pieces), `lab/tools/` (the Python that made
both), `lab/assemble.js`, every use of the game's rider mesh, board,
heads, tops, bottoms, feet and its two texture sheets, the game's
palette, colourway, eye and deck tables, and all of its piece names.

Files:

- `kit.js` the modelling tools (skins stretched over rounded rings,
  extruded outlines, rounded boxes) and our skin weighting.
- `body.js` tops, hands, bottoms and shoes; `heads.js` seven heads;
  `extras.js` headphones, gauntlets, sling pouch, thigh holster and the
  board; `parts.js` the list of pieces and colourways.
- `prints.js` draws every print, deck graphic and the human face on one
  canvas sheet.
- `look.js` the look in our own GLSL: one hard shadow band, prints,
  glowing eyes drawn flat on the visor screens with a blink every 3.5 s,
  and a screen-space ink pass over per-panel id colours.
- `shape.js` body shapes on the one skeleton (presets Tall lanky, Short
  stocky, Broad, Slim, Kid size). The board is never scaled.
- `character.js` one rider: binds pieces to the skeleton, applies the
  shape, plays motions, and adds the jump the motion file leaves out.
- `actions.js` our own actions (so far one: Walk). `cast.js` nine riders.

Skin weights are our own: along each limb a plane stands at every joint,
and a vertex slides from the bone before it to the bone after it over a
few centimetres with a smooth ramp; trouser tops blend left and right
legs across the middle; heads, hands and shoe bodies ride one joint.
Nothing was transferred from the game's pieces.

Motion findings used by the lab:

- "Ride Idle" is the standing-on-the-board motion and is the default.
  "Stand Idle" is an off-board motion: the rider stands on the ground
  with the board 44 cm to the side. The first lab used it as the default,
  which is why the rider was not on the board.
- No clip moves the root. In jump tricks the clip rotates the board about
  its middle and lifts the feet; the game's physics supplies the height.
  Without it the tail goes up to 40 cm under the ground (Hardflip). The
  lab lifts the root each frame so the board's lowest point (tail, nose
  or wheels) rests on the ground, and adds a jump arc over each stretch
  where both feet are above their standing height. Checked in Node: the
  board's lowest point is at 0.0 cm in Ollie, Kickflip, 360 Flip,
  Impossible, Hardflip, 360 Shuv and Varial Kickflip. The Noseslide and
  Bluntslide clips, made for a ledge, still put the board up to 6 cm
  under the lab's flat ground.

Checked without a browser, in Node with our own modules: 41 built pieces,
109,762 vertices, every vertex's weights sum to 1; cast members are
7,560 to 12,450 triangles including the 1,368-triangle board; over all 76
base motions and every body preset no joint leaves a 4 m box; in Ride
Idle the soles stay within 2.8 cm of the deck top for every preset (the
motion itself rocks the feet by that much); limbs meet feet and hands in
every preset except Short stocky (up to 4.6 cm short) and Kid size (up
to 12.6 cm short in the widest stances). Pictures were made only with a
small software renderer of ours, which does not run the GLSL or draw the
prints. **The shaders, the canvas prints and the page were never run in a
browser on the machine that built them.**

## How the look is made (ink, flat shading, eyes, prints)

Note: this section records how the game does it, and "the lab" in it
means the first lab, which copied these rules and has been removed. The
current lab uses none of these numbers, tables or textures.

Read on 11 December 2026 as text from the `World`, `VirtualShadows` and
`Game` scripts and from the piece files parsed as data. Nothing was run.
Their shaders are written in three.js's node language for the WebGPU
renderer; the lab re-creates the result in plain GLSL for WebGL and does
not import their code. "Recovered" below means the rule and its numbers
were read from their script; "approximated" means the lab does something
simpler that should look similar.

### Ink outlines — a screen pass, not a second hull (recovered)

- The scene is drawn once into several targets: the picture, an **id
  mask**, an ink-info target and depth.
- The id of a pixel is `COLOR_1.rgb` of the vertex when the piece has that
  attribute (every wearable and the board do: 11 – 224 different ids per
  piece, one per panel, seam, pocket, lace), otherwise a colour hashed per
  object.
- A full-screen pass then draws black wherever the id differs between a
  pixel and 8 neighbours at the line radius, or where depth jumps.
  Numbers read: width 1.7 px (scaled down under 1800 px of viewport
  height, floor 0.75 px), a wobble of 2.1 from a 32³ noise texture, fade
  between 60 and 250 m, depth thresholds 1.46 and 0.12. Bloom and FXAA
  follow.
- In the lab: an id pass using the same `COLOR_1.rgb`, then an edge pass
  with 8 + 4 taps and a small sine wobble. The depth-jump test, the noise
  texture, the distance fade, bloom and FXAA are not copied.

### Flat shading (recovered)

- One sun, direction `(cos24°·sin(−26°), sin24°, cos24°·cos(−26°))`.
- `lit = smoothstep(0.18 − w, 0.18 + w, N·L) × shadow`, with
  `w = fwidth(N·L) / 2`, so the band edge is one pixel wide.
- The shadow side is the base colour × `#9ba8d8`, with saturation raised
  by 1.15. Final colour = mix(shadow side, base, lit).
- Their cast shadows come from their own "virtual shadows" system, which
  the lab does not copy; the lab uses a normal shadow map on the ground
  only and no self-shadowing.

### Colour, prints and the worn look (recovered)

- Base colour: the colour index packed in `TEXCOORD_0` picks from the
  colourway table (already documented above).
- Prints: one atlas, `Logos_and_Patterns` (1536², `.webp` and `.ktx2`),
  sampled at `TEXCOORD_1`, or at `_PRINT_1` / `_PRINT_2` for colourways
  that use another print. Each piece's `prints` list says which UV set
  goes with which original variant; a colourway with `print: null` gets a
  constant "clear" UV that points at an empty atlas texel. The atlas
  colour replaces the base colour by the atlas alpha.
- Worn look: `Skratchmask_1k` (1024², `.webp` and `.ktx2`), red channel,
  sampled at `TEXCOORD_2` and multiplied onto the colour. The texture
  is a sheet of hand-drawn ink detail (seam lines, creases, hatching,
  cracks), seen by looking at the texture; their separate `hatch` code
  was not read.
- `COLOR_1.a` does double duty: below 0.5 it is a cloth wind weight,
  at 0.75 and above it marks the vertices of a head's visor **screen**,
  which are forced to black before the eyes are added.
- The lab uses the two `.webp` files, so no KTX2 transcoder is needed.
  Cloth wind is not copied.

### Deck graphics (recovered)

- The board's `TEXCOORD_0.x` is a colour index into 8 colours per deck and
  `TEXCOORD_0.y` an island number (deck, wheels, trucks…). `TEXCOORD_1`
  is the graphic UV.
- Each deck has 9 placements `[scaleX, scaleY, offsetX, offsetY]`, one per
  island, into the original 2048 px sheet; a table of 56 rectangles maps
  the sheet onto the packed 1536 px atlas. `lab/tools/extract_tables.py`
  redoes that mapping (their functions `gfe`/`mfe`, re-written in
  Python) and stores the result per deck in `lab/wearables.json`.
- This was the reason deck changes were invisible in the first lab: it
  only had the 8 colours, and the visible difference between decks is
  almost entirely the graphic.

### Eyes on the visor (recovered, lab version simplified)

- No eye geometry or texture. Each head file carries a `screen` record:
  an ellipsoid (centre, axes) in the Head joint's space and a band
  (longitude range plus bottom and top latitude, 257 samples) that says
  where the visor lies on it.
- Per head, a table gives style, colour, spacing, height, size, glow,
  depth and tilt. The 15 styles: dot, ring, line, sleepy, happy, sad,
  angry, shard, wink, cross, heart, star, hypno, bars, laugh.
  Player heads: Antenna sleepy `#feffa8`, Cat happy `#ffa3f5`, Punk dot
  `#ffc5a3`, Shark angry `#a3f3ff`, Spire line `#a5ffa3`, Cap bars
  `#ffd08a`, Bear happy `#a3c8ff`, Round shard `#fff2a3`.
- For every pixel the shader shoots the view ray at the ellipsoid (shrunk
  by `depth`, so the eyes sit slightly behind the glass), turns the hit
  into the nearer eye's flat frame, and evaluates a distance function for
  the style: dot = circle; ring = `|len − 0.7d| − 0.3d`; line = rounded
  box `1.2d × 0.2d`; bars = rounded box `0.475d × 0.85d`; happy / sad =
  arcs; angry / shard = small polygons; cross = two rotated boxes.
- Blink: every 3.5 s for 0.16 s the eye's height is squashed
  (`max(1 − 1.1·v, 0.03)`), each rider offset by its own seed.
- Glow: eye colour × glow as emissive, picked up by bloom.
- In the lab: the same ray-and-ellipsoid placement, the eye frames and the
  blink timing are re-written in our own JS and GLSL; styles dot, ring,
  line, sleepy, happy, sad, angry, shard, wink, cross and bars are done,
  heart, star, hypno and laugh fall back to dot. No bloom, so a soft halo
  is added inside the visor instead.

### Which outfit the screenshot shows (inferred from the tables)

Green bar eyes are style `line` in `#a5ffa3`, which belongs to head
**Spire** (cream `#f4e9c2`, dark `#333638`, teal ear pieces), not Cat
(pink, happy). Top **Hoodie – Purple**, bottom **Shorts – Blue**, shoes
**Runners – Green Orange**, deck **Blue Marble**. The headphones are part of the head
mesh, not a separate piece.

### Not recovered

- Their `hatch` shading code, bloom, FXAA and the noise texture.
- Cloth wind and the "virtual shadows" on the character.
- How the game picks the rider's blink seed and moods (happy on a trick
  landing, etc.).

## How the motions are made

Measured from `clips-Cp8eKOfk.glb` (168 clips) and `rider-8hLA3rnq.glb` (36 joints) by parsing the files as data in Node. Nothing from the game's scripts was run. "Originals" means the 76 clips without a `__switch` / `__turned` suffix. Angles are degrees, lengths centimetres, "frame" means 1/24 s. Where something was not measured it says so. None of this was checked by looking at a rendered picture.

### 1. Keys, frame rate, storage

| Item | Measured |
|---|---|
| Interpolation | LINEAR on 5,848 samplers, STEP on 354, CUBICSPLINE on none. Every STEP sampler is a one-key constant track, so in practice everything animated is linear. |
| Baked or sparse | Baked: one key on every frame for every animated track. No sparse hand keys survive in the file. |
| Frame rate | 38 of 76 originals are exactly 24 keys/s (all the long ones: Ride Idle, Push, Stand Idle, landings, grinds, manuals, flips). 2 are 48/s (BS/FS Noseslide). The 10 grab holds are about 31/s with uneven durations (e.g. Indy 0.934 s, 30 keys). The 20 grab intro/outro clips are 60/s with a short last step. The 8 slide enter/exit clips mix 60/s and 120/s steps (34 keys in 0.458 s). Two flips have a few extra keys (Hardflip 20/21, Varial Kickflip 28/29). |
| Keys per second per animated track | 32.7 on average over the originals (24 for the main body of work). |
| Time arrays | Each clip uses 2 time arrays: one shared by all of its animated tracks, one single-key array for its constant tracks (two clips use 3). Clips of equal length share arrays: 73 time arrays serve all 168 clips. |
| Tracks per clip | 29 animated + 7 constant on average. Ride Idle is the exception: 70 tracks (30 animated, 40 one-key constants that pin every other joint, including all board joints). |
| Channel types | 4,282 rotation, 1,895 translation, 25 scale. Scale appears only on Leg_IK L/R and Board in the four landing clips (0.89 to 1.05, a squash) and on Hip in one switch twin. |
| Number format | Rotations are 16-bit normalised quaternions (about 0.004° steps), positions and times are 32-bit floats. The file is meshopt-compressed. |
| Root | Never keyed, in any clip. All world travel comes from the game, not the clips. |

### 2. Which joints are keyed, by family

Counts are "clips where the track really moves / clips in the family" (a track that exists but never changes counts as not moving).

| Family (clips) | Length s (min / median / max) | Hip p,q | Spine1 | Spine2 | Chest | Neck / Head | FK legs, FK arms | Leg_IK p,q | toe | Leg_Target p | Hand_IK p,q | Arm_IK p | Board p / q | Deck q |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ride Idle, Stand Idle (2) | 5.79 / 9.46 / 9.46 | 2 | 1 | 1 | 2 | 1 / 2 | 2, 2 | 2 | 2 | 2 | 2 | 2 | 1 / 1 | 1 |
| Push, Slow Stop, Brake (3) | 0.67 / 0.83 / 2.17 | 3 | 1 | 0 | 3 | 2 / 3 | 3, 3 | 3 | 3 | 3 | 3 | 2 | 3 / 1 | 1 |
| Flip tricks (7) | 0.46 / 0.75 / 0.79 | 7 | 3 | 6 | 7 | 7 / 7 | 7, 7 | 7 | 3 | 7 | 7 | 7 | 7 / 7 | 0 |
| Grab holds (10) | 0.71 / 0.77 / 0.93 | 10 (q 9) | 6 | 6 | 8 | 5 / 8 | 10, 10 | 10 (q 8) | 2 | 1 | 10 (q 8) | 0 | 10 / 9 | 0 |
| Grab intro/outro (20) | 0.30 / 0.40 / 0.47 | 20 | 20 | 12 | 20 | 20 / 20 | 20, 20 | 20 | 20 | 20 | 20 | 20 | 20 / 20 | 20 |
| Grinds and slides (14) | 1.42 / 1.88 / 2.75 | 14 | 3 | 2 | 14 | 7 / 13 | 14, 14 | 14 | 2 | 13 | 14 | 13 | 10 / 12 | 8 |
| Slide enter/exit (8) | 0.46 | 8 | 8 | 0 | 8 | 8 / 8 | 8, 8 | 8 | 8 | 8 | 8 | 8 | 8 / 8 | 0 |
| Manuals (2) | 2.62 / 2.75 | 2 | 0 | 0 | 2 | 2 / 1 | 2, 2 | 2 | 0 | 2 | 2 | 1 | 2 / 2 | 0 |
| Landings and hits (7) | 0.38 / 0.96 / 1.50 | 7 | 3 | 2 | 7 | 6 / 7 | 7, 7 | 7 | 3 | 7 | 7 | 6 | 5 / 1 | 5 |
| Step Off, Jump on Board, Stand Pivot (3) | 0.83 / 1.25 / 1.46 | 3 | 1 | 0 | 3 | 3 / 3 | 3, 3 | 3 | 1 | 3 | 3 | 2 | 3 / 3 | 0 |

What that means in plain words:

- Every clip keys the body the same way: Hip position and rotation, Chest rotation, FK rotations of both thighs, shins, upper arms and forearms, plus the control joints Leg_IK (position and rotation, carries the foot), Leg_Target (knee pole), Hand_IK (position and rotation, carries the hand) and usually Arm_IK (elbow pole).
- So the limbs are stored twice: as baked rotations for the bones, and as the control joint the foot or hand hangs from.
- Spine1 and especially Spine2 are mostly parked. Spine2 moves in 29 of 76 originals and its median range is 0°. The torso is really Hip + Chest, with Neck and Head on top.
- Hand rotation (the hand's own joint) never moves in any original: the wrist is turned through Hand_IK.
- The foot joint itself is almost never keyed (4 clips); the foot is turned through Leg_IK and the toe joint.
- Bend joints, axles: see section 6.

### 3. Loops, one-shots and chains

"Closes" means first key equals last key (position within 0.02 cm; the rotation figure has a noise floor of about 1° from the 16-bit storage plus my measurement).

| Kind | Clips | Evidence |
|---|---|---|
| Exact loops | Push, Soft Hit, 5-0 Grind, Manual, Nose Manual, Casper Slide, Nose Casper Slide, the grab holds Indy, Nose Grab, Tail Grab, Melon, Tuck Knee | first = last to 0.00–0.07 cm |
| Near loops (visible seam of 0.2–1.7 cm, 2–7°) | Ride Idle (0.32 cm), Stand Idle (0.59 cm), 50-50, Nose Grind, Boardslides, Bluntslides, Darkslides, Noseslides, Primo Slide, Method, Mute, Stalefish, Crossbone, Judo, Stand Pivot | these rely on the player's cross-fade |
| One-shots that end in Ride Idle's first pose | Soft Landing 1 and 2, Hard Landing 1 and 2, Hard Hit, Jump on Board | end pose equals Ride Idle frame 0 to 0.0 cm |
| Start and end in Ride Idle's first pose | Push, Soft Hit | both ends match to 0.0–0.1 cm |
| One-shots between the two idles | Jump on Board starts in Stand Idle frame 0 and ends in Ride Idle frame 0; Step Off ends in Stand Idle frame 0 (its start is 26.6 cm away from Ride Idle frame 0, so it is entered by blend) | |
| Flip tricks, Ollie, Wallkick, Slow Stop, Brake | start and end 21–39 cm away from Ride Idle | they are blended in and out; they do not return to the idle pose themselves |

Intro / hold / outro triples (grabs): the intro's last key matches the hold's first key and the hold's last matches the outro's first within 0.0–0.3 cm for Method, Indy, Crossbone, Nose Grab, Tail Grab, Tuck Knee and Melon. Mute, Stalefish and Judo have a seam of 1.4–3.4 cm and 8–20° there. Every intro starts from one shared pose (22.5 cm away from Ride Idle, an airborne tuck) and every outro ends in it. Each outro covers the same ground as its intro in reverse (same board sweep with opposite sign). Slides: Casper, Nose Casper and Primo enter/hold/exit join exactly (0.0–0.8 cm); "Dark Enter/Exit" do not join either Darkslide hold (38–52 cm apart), so those are blended.

### 4. Weight, anticipation, overshoot, settle (numbers)

Push (2.17 s, 53 keys), the rider stands side-on, pushing foot is the right one:

| What | Measured |
|---|---|
| Wind-up | Pushing foot first travels 26 cm the "wrong" way over frames 5–13, then drives 66 cm back in 8 frames (14–22), then returns slowly over 16 frames. Peak foot speed 312 cm/s. |
| Chest leads | Chest yaw turns 50° over frames 1–8, finished 6 frames before the foot starts its drive. Chest pitch dips 5° first (frames 0–6), then leans in 31° peaking at frame 20. |
| Hip drop | Hip sinks 20 cm over frames 13–20 (the lowest point lands with the end of the drive), is back within 5 cm by frame 27 and fully back at frame 39: fast down, slow up. Peak hip speed 106 cm/s. |
| Settle | After recovery the hip rocks sideways ±2–3 cm twice (frames 33–38 and 46–50) and chest yaw overshoots by about 7° and comes back (frames 36–52). |
| Offsets between parts (cross-correlation, frames) | hip yaw → chest yaw 0 (r 0.99); hip roll → chest roll +1; hip height → chest pitch −1 (chest first); chest pitch → head pitch −1 and chest yaw → head yaw −2 (the head goes first); hip height → hand height 0 to +1; pushing foot → hip yaw and chest yaw −2 (torso turns 2 frames before the foot). |
| Head | World head yaw range is 29° while the chest swings 56°: the head holds its look direction for about half of the body's turn. Head pitch range (53°) is larger than the chest's (32°): it nods with the push. |
| Arms | Right hand travels with the right (pushing) foot, 1 frame ahead (r 0.91), 22 cm fore-aft; left hand is not tied to the foot (r 0.26) and mostly swings sideways (50 cm). There is no classic opposite arm-leg counter-swing in this clip. |

Landings and jumps (hip height in cm, per frame):

| Clip | Shape |
|---|---|
| Soft Landing 1 | 80 → 57 in 3 frames (compress), rebound to 94 by frame 9 (1 cm above the final 93), sag to 88 at frames 15–19, settled at 93 by frame 29. Chest pitch 58° → 23° in 4 frames, undershoots to 15° at frame 14, settles at 18°. |
| Hard Landing 2 | 102 → 49 in 5 frames, then a long ease-out back to 93 over 19 frames; no overshoot. Hands drop 88 cm, peak hand speed 656 cm/s; head pitch spikes to 58° at frame 4, one frame before the hip's lowest point. |
| Jump on Board | crouch 85 → 71 over 9 frames (anticipation), up to 91 at frame 15, compress to 71 at frame 20, settled at 93 by frame 27. |
| Kickflip | hip 79 → 82 (frames 0–5), drop to 61 at frames 9–10, part recovery to 69. |

Idles: Ride Idle hip moves 8.3 / 2.9 / 5.2 cm (side / up / fore-aft) with peak speed 26 cm/s; chest yaw 22°, roll 14°; chest roll → head roll lag −2 frames (r 0.90). Stand Idle hip 10.9 / 1.9 / 8.3 cm at 13 cm/s; the head looks around 48° of yaw while the chest turns 20°, head ahead of the chest by 8 frames (r 0.95); only the left foot ever moves (a 22 cm step), the right foot is pinned.

Head stabilisation is therefore not a general rule in these clips: the head is partly held in Push, moves as much as the chest in Ride Idle, and moves more than the chest in Stand Idle and the landings.

### 5. Smoothness reference numbers

24 fps series, central differences. Hip is the Hip joint's world position; rotation figures use the joint's world rotation relative to rest.

| Clip | Hip peak speed cm/s | Hip RMS accel cm/s² | Hip RMS jerk cm/s³ | Chest peak turn °/s | Chest RMS jerk °/s³ | Head peak turn °/s | Head RMS jerk °/s³ |
|---|---|---|---|---|---|---|---|
| Stand Idle | 13 | 21 | 216 | 19 | 216 | 42 | 340 |
| Ride Idle | 26 | 85 | 1,116 | 82 | 2,911 | 65 | 3,353 |
| Step Off | 34 | 196 | 1,967 | 40 | 1,364 | 108 | 5,719 |
| Manual | 66 | 266 | 3,960 | 94 | 9,184 | 139 | 15,113 |
| Push | 106 | 416 | 5,584 | 210 | 10,227 | 255 | 12,872 |
| Kickflip | 171 | 1,146 | 21,150 | 58 | 9,242 | 51 | 7,927 |
| Jump on Board | 172 | 1,293 | 20,173 | 328 | 33,443 | 464 | 34,873 |
| Soft Landing 1 | 232 | 1,109 | 17,928 | 322 | 24,908 | 411 | 29,391 |
| Hard Landing 2 | 389 | 1,051 | 14,960 | 237 | 15,024 | 450 | 41,333 |

Limb speeds in Push: thigh up to 536°/s, forearm up to 553°/s, hands 158–187 cm/s.

### 6. Board joints

Board is a child of Root at ground level (Root sits 27.9 cm up, so "on the ground" is y −27.9 in Root space). Its long axis is its local Z. In Ride Idle and Push the Board is held turned 90° about Y, so its nose points along +X while the rider's pelvis faces +Z and the head looks along +X: the rider stands side-on across the board.

| Joint | Clips that move it | What it does |
|---|---|---|
| Board rotation | all flip tricks, grabs intros/outros, slides, manuals, Step Off, Jump on Board | Local Z = flip (Kickflip −359°, 360 Flip −370°, Casper/Dark enter 180°). Local Y = shove-it (360 Shuv −347°, Varial −183°, 360 Flip +89°). Local X = nose up/down (Impossible −337°, Hardflip −94°, Ollie pop, Manual −9°, Nose Manual +10°, 5-0 −24°, Bluntslide −38°). Boardslides hold yaw 180° or 0°; Darkslides and Casper hold roll 180°; Primo holds roll −84°. |
| Board position | 63 of 76 | Up to +80 cm above rest, −55..+50 cm sideways, −53..+31 cm fore-aft. In grabs the board is carried to the hand (Method: 53 cm behind). Stand Idle props it beside the rider (27–45 cm to the side, tilted −26°). |
| Board scale | 4 landing clips | 0.91–1.04 squash, with Leg_IK scale 0.89–1.05. |
| Deck rotation | 35 clips, 13° at most (5-0 Grind) | Rotation about the deck's long axis only: the deck leans on its trucks (Ride Idle 4.4°, landings 4.5–11°). |
| Deck position | never moves (53 constant tracks) | |
| Front_Bend position | 360 Flip and 360 Shuv only, 19 cm | A slide of the nose joint along the deck during the spin. What it does to the mesh was not measured. |
| Center_Bend position | 5 clips (boardslides, darkslides), ±2.9 cm | Small deck flex over a rail. |
| Back_Bend, Bend rotations, both axles | never animated | Wheels are not spun by the clips. |

### 7. Value ranges across the originals

Rotation = largest angle away from the rest pose in any clip. Position = offset from rest, local axes.

| Joint | Largest rotation from rest | Typical swing inside one clip (median / max) | Position range |
|---|---|---|---|
| Hip | 127° | 17° / 89° | x −23..+48, y −38..+30, z −26..+40 |
| Spine1 | 71° | 3.7° / 53° | none |
| Spine2 | 29° | 0° / 22° | none |
| Chest | 69° | 15° / 48° | none |
| Neck | 51° | 7° / 52° | none |
| Head | 83° | 22° / 79° | none |
| Leg_Upper | 148° | 42° / 148° | none |
| Leg_Lower | 136° | 27° / 137° | none |
| Arm_Upper | 99° | 36° / 88° | none |
| Arm_Lower | 127° | 37° / 101° | none |
| Hand (own joint) | 28° offset, never moving | 0 | none |
| Hand_IK (Chest space) | 179° | 59° / 140° | L: x −36..+14, y −7..+52, z −18..+40 |
| Arm_IK (Chest space) | not relevant (pole) | | x −15..+14, y −26..+20, z −17..+21 |
| Leg_IK (Root space) | 137° | 29° / 97° | x −71..+59, y −16..+79, z −38..+73 |
| toe | 43° (Push) | 0.6° / 24° | none |
| Leg_Target (Root space) | not relevant (pole) | | x −31..+61, y −26..+54, z −48..+33 |
| Board | 180° | 14° / 180° | see section 6 |
| Deck | 13° | 1.5° / 18° | none |

Only the control joints and Hip (and Board) ever have position keys. Bone lengths never change: thigh 32.0, shin 33.1, upper arm 20.1, forearm 21.0, foot to toe 16.4.

### 8. Do the baked limb rotations agree with the IK targets?

Distance between the end of the shin (knee joint + 33.08 cm along the shin) and the foot joint, and between the end of the forearm (elbow + 21.04 cm) and the Hand joint, largest value per clip:

| | Median over all 168 clips | Clips over 1 cm |
|---|---|---|
| Shin end → foot | 0.05 cm | Dark Enter 12.8, Dark Exit 12.3, BS Darkslide 12.0, Casper Enter 10.5, Jump on Board 8.9, Ollie 7.9, Casper Exit 7.4, FS Darkslide 6.8, Hard Landing 1 6.3, Varial Kickflip 5.5, Kickflip 5.3, Hardflip 4.1, 360 Shuv 4.1, 360 Flip 3.8, Wallkick 3.6, Nose Casper Exit 2.3, Primo Enter 1.7 |
| Forearm end → hand | 0.03 cm | Push 5.8, Mute 5.3, Stalefish 2.2, Judo 2.0 |

They agree to half a millimetre whenever the target is within reach (Ride Idle 0.04, Stand Idle 0.05, Hard Landing 2 0.04). The gaps appear only when the control joint is put further away than the limb is long: the hip-to-ankle distance reaches 1.17 times the leg length in the worst clip. In those frames the baked leg points at the foot at full stretch and the foot floats ahead of it. The knee sits 11.7° off the line to Leg_Target in every clip checked (a fixed offset in the rig). The elbow is 35–62° off the line to Arm_IK, so Arm_IK is a loose hint, not an exact pole.

Feet on the ground: in Stand Idle the ankle joint sits 14.7 cm up when planted (sole on y = 0); on the board in Ride Idle it sits at 23.6–26.7 cm.

### 9. The `__switch` and `__turned` twins

| Twin | What it is (verified on every frame, every joint) |
|---|---|
| `__switch` (84) | The rider mirrored left-right: joint positions with x negated and L/R names swapped match the original within 0.02 cm in all 84. The board is mirrored too but keeps pointing the same way (front and back board joints swap roles; 79 clips match that within 0.5 cm, in 4 the board matches the original unchanged; Hardflip's board does not fit any simple mirror, 43 cm off, not explained). Same duration to the microsecond. Most were re-sampled at double rate (48 keys/s instead of 24; 80 of 84 have a different key count). They carry a few extra constant tracks (Arm_IK L rotation in 61 clips). |
| `__turned` (8, slides only) | The whole pose turned 180° about the vertical: body and board match a 180° turn to 0.0 cm. Only the Root-space controls differ from the original (Hip, Leg_IK L/R, Leg_Target L/R, Board); everything hanging off the chest is byte-for-byte the same. Same duration and key count. |

### 10. What dance, fight and everyday actions would need from this rig

What there is: 36 joints. Pelvis (Hip), three spine joints (Spine1, Spine2, Chest), Neck, Head; per arm an upper arm, a forearm and one hand joint; per leg a thigh, a shin, a foot and a toe; 7 board joints; control joints Leg_IK, Leg_Target, Hand_IK, Arm_IK.

What is missing and what it costs:

| Missing | Consequence |
|---|---|
| Fingers (one joint per hand) | No fist, no open palm, no grip change, no pointing. A punch is a mitten hitting; picking something up is the object snapping to the hand. |
| Face joints | No expression, blink or mouth from the skeleton. The head piece is rigid. |
| Shoulder / clavicle joints | The shoulder socket is fixed to the chest. Raising an arm overhead, a shrug, a long punch or a wave above the head must be faked by tilting and twisting the chest. Expect pinching of the top at the armpit. |
| Twist joints in forearm, upper arm, thigh | Turning the palm up or down twists the forearm mesh at the wrist only (the hand is rotated through Hand_IK). Strong wrist turns will look like a candy wrapper. |
| Separate hip sockets control | Thighs hang off Hip directly. Fine for kicks, but a deep sit (thigh 90°+ against the pelvis) relies on the clothing weights; originals go to 148° on the thigh so the range exists. |
| Root motion | No clip moves Root. A dance step that travels, a lunge, a walk: the game has to move the character, or the clip has to stay on the spot. |

Rules any new clip must follow on this rig:

- The foot is a child of Leg_IK (in Root space), not of the shin. The hand is a child of Hand_IK (in Chest space), not of the forearm. So every clip has to key Leg_IK and Hand_IK, and also bake thigh/shin and upper-arm/forearm rotations that end on them; otherwise feet and hands detach from the limbs (section 8 shows what a miss looks like).
- Because hands live in Chest space, a hand that must stay still in the world (leaning on a table, holding a rail, hands on hips while the chest turns) has to be counter-animated against every chest movement.
- Because feet live in Root space, planted feet are easy as long as Root is still.
- Punches: reach is 41 cm from a fixed shoulder; commit comes from chest yaw (up to 56° is in-range, see Push) and hip drive. No fist.
- Kicks: thigh and shin ranges are ample (148° / 136°). Balance reads through Hip shift over the standing foot (originals move the hip up to 11 cm sideways in idle).
- Dance: torso is effectively two segments (Hip, Chest) with a mostly idle middle. Body waves and chest isolations will look blocky unless Spine1 and Spine2 are driven too (the originals almost never do).
- Sitting: possible (hip −38 cm is in range, knees to 136°), but hands on knees need the Chest-space counter-animation above.
- Picking things up: needs the object parented to the Hand joint at the contact frame; no finger close.
- The toe joint (43° used in Push) allows a proper heel-lift and toe-off.

### 11. The first own action: Walk (proof clip, `actions.js`)

Built to the same construction as measured above: 24 keys/s, one key per frame, linear, 25 keys for 1.000 s, first key identical to the last, no Root track, 28 animated tracks + 5 one-key constants (Spine2, both Hands, Board position and rotation). Keyed: Hip p/q, Spine1/Chest/Neck/Head q, thigh/shin and upper-arm/forearm q (solved by an own two-bone IK at bake time), Leg_IK p/q, toe q, Leg_Target p, Hand_IK p/q, Arm_IK p. No key value is taken from an original.

Board: flagged `hidden`. The clip also parks it flat on the ground 46 cm to the rider's left so it is never under the feet if the flag is ignored.

Node checks (sampled at the keys and at three points between each pair of keys):

| Check | Result |
|---|---|
| NaN / non-unit quaternions | 0 |
| Loop closure, first vs last key | 0 (exact) |
| Plays in three.js AnimationMixer | all 33 tracks bind; joint positions equal an independent FK to 4e-8 m |
| Shin end → foot joint | 0.00 cm at keys, 0.16 cm at worst between keys |
| Forearm end → hand joint | 0.00 cm at keys, 0.07 cm between keys |
| Planted foot, lowest sole point | −0.17 to 0.00 cm from y = 0 |
| Planted contact point | sideways drift 0.02 cm per sample; speed error against the 92 cm/s belt 5 cm/s at worst between keys (0.05 cm slip per sample) |
| Swing foot clearance | 3.2 cm or more through the middle 60% of the swing; touches down at both ends by design |
| Knees | forward of the hip-ankle line on every sample (3.4 cm at least); flex 12°–71°; leg reach 0.995 of full length at most |
| Hip joint height | 84.2–86.6 cm (rest 86.4) |
| Elbow flex | 16°–33°; toe bend 44° at most (originals' maximum is 43°) |

Against the originals:

| | Walk (own) | Push | Ride Idle | Stand Idle |
|---|---|---|---|---|
| Keys per second | 24 | 24 | 24 | 24 |
| Hip travel side / up / fore-aft cm | 3.4 / 2.4 / 1.2 | 6.6 / 20.0 / 12.7 | 8.3 / 2.9 / 5.2 | 10.9 / 1.9 / 8.3 |
| Hip peak speed cm/s | 17.5 | 106 | 26 | 13 |
| Hip RMS accel cm/s² | 144 | 416 | 85 | 21 |
| Hip RMS jerk cm/s³ | 1,663 | 5,584 | 1,116 | 216 |
| Chest yaw / pitch / roll range ° | 7.9 / 2.3 / 2.4 | 56 / 32 / 8 | 22 / 6 / 14 | 20 / 3 / 9 |
| Chest peak turn °/s, RMS jerk °/s³ | 29, 1,649 | 210, 10,227 | 82, 2,911 | 19, 216 |
| Head yaw / pitch / roll range ° | 1.2 / 1.6 / 1.0 | 29 / 53 / 13 | 22 / 11 / 13 | 48 / 21 / 11 |
| Head peak turn °/s, RMS jerk °/s³ | 11, 970 | 255, 12,872 | 65, 3,353 | 42, 340 |
| Left hand travel x / y / z cm, peak cm/s | 3.7 / 6.2 / 33 , 116 | 50 / 16 / 7 , 158 | 16 / 10 / 20 , 53 | 15 / 7 / 11 , 19 |
| Foot peak speed cm/s | 181 | 312 (pushing foot) | 16 | 35 |
| Thigh peak turn °/s | 231 | 536 | not measured | not measured |
| Offsets built in (frames) | chest 1 behind pelvis, head 2 behind chest, hands 1 behind the opposite foot, elbow 1 behind the arm | 0 to 2, both directions | | |

How close it gets, honestly:

- Construction, key rate, joint set, foot/hand attachment and smoothness are in the originals' band (jerk sits between Ride Idle and Push, as a walk should).
- The upper body is much quieter than anything the artist made: chest 8° of yaw against 20–56°, head nearly locked (1–2°) against 22–53°. Next to the originals this will probably read as stiff and "robot upright". Their idles alone move the chest and head two to twenty times more.
- Every curve is a clean sine with fixed offsets (correlations of 0.98–1.00 between parts; the artist's are 0.7–0.99 with offsets that change sign). There is no hand-made irregularity, no hold, no overshoot. It will loop perfectly and look mechanical.
- Left and right halves are exact mirror images half a cycle apart; the originals are never symmetric.
- Knee angle after heel strike goes 21° → 25° → 17° over three frames. That may show as a small knee pop.
- Arms: forearm twist and wrist are not shaped; the hand simply continues the forearm. Hands pass about 21 cm out from the centre line; whether they clip baggy trousers or jackets was not checked against any clothing mesh.
- Shoe contact points (heel 9.4 cm behind the ankle, ball 13.8 cm ahead, tip about 26 cm ahead, sole 14.6 cm below) come from the rig and from the ground-contact extent of three shoe meshes read as data; the boots are shorter, so their toe will hover slightly at toe-off.
- Nothing was rendered. Skin deformation at the knee, hip and shoulder, and how the walk reads in silhouette, are unknown until it is seen in a browser.

## Ideas worth borrowing for MindCurator World

My suggestions, not Shopify's — none of this is built:

- A checklist panel like theirs (quests + challenges with counts)
  fits the world's activities far better than a plain menu.
- Billboards that show live world figures, the way theirs shows the
  replay sales number.
- Grindable / trickable props (crane arm, globe arc, coping) as a model
  for trick spots in our park.
- A radio panel with now-playing and volume, and a presence list showing
  who is around — the same pattern as our name tags, extended.

## Asset inventory (mirrored 11 December 2026)

182 files under `cdn/shopifycloud/data_stories_website/assets/`, all byte counts matched the server's Content-Length where one was sent.

| File | Type | Bytes |
|---|---|---|
| `ActiveConsentCompact-V6RJC7RC-Bb-623x4.js` | js | 41008 |
| `AtlantisLevel-k0ZVxex5.js` | js | 7384 |
| `ClothingMerchant-B8wCLLXZ.glb` | glb | 186668 |
| `ConstructionGuy-BArE8ZNG.glb` | glb | 166476 |
| `Dux-BjLDb-Dn.js` | js | 52767 |
| `FlyCam-BduGw4pg.js` | js | 2296 |
| `FoodGuy-CJRLEPcL.glb` | glb | 227792 |
| `Game-4-7Se02o.css` | css | 67640 |
| `Game-DwTxadl4.js` | js | 117972 |
| `GroundCargoBot-DSmrdwhB.glb` | glb | 93676 |
| `Head_Antenna-BLhPqFSK.glb` | glb | 50720 |
| `Head_Bear-z2GV2Xqz.glb` | glb | 49104 |
| `Head_Cap-APpg6dC7.glb` | glb | 66600 |
| `Head_Cat-ejpVKemC.glb` | glb | 49940 |
| `Head_Punk-BqsIRszx.glb` | glb | 57136 |
| `Head_Round-4FqGHHoB.glb` | glb | 51744 |
| `Head_Shark-BKGCIm41.glb` | glb | 55904 |
| `Head_Spire-fj9Qrt3W.glb` | glb | 51372 |
| `IBMPlexMono-Medium-CpMRbvtz.woff2` | woff2 | 2264 |
| `Inspector-D4XJ_2CW.js` | js | 167034 |
| `Lifeguard-BsMQ19oH.glb` | glb | 208868 |
| `Logos_and_Patterns-D1_CXiN2.webp` | webp | 2182170 |
| `Logos_and_Patterns-DzGGCOfc.ktx2` | ktx2 | 1399213 |
| `RendererInspector-BHPxfsYm.js` | js | 6220 |
| `ServerGuy-lFCVujUm.glb` | glb | 179648 |
| `ShopifyInter-D3st4T4m.woff2` | woff2 | 60652 |
| `ShopifyInterOrganic-DykDenhX.woff2` | woff2 | 23580 |
| `SkateMerchant-BzxWyiov.glb` | glb | 235404 |
| `Skratchmask_1k-Db_434sm.webp` | webp | 42817 |
| `Skratchmask_1k-wIhsO9kJ.ktx2` | ktx2 | 88266 |
| `ThreeInspector-BISUqvtG.js` | js | 24962 |
| `VirtualShadows-Com2L4eC.css` | css | 28446 |
| `VirtualShadows-tulpyutn.js` | js | 496489 |
| `World-DEmLoTj8.js` | js | 1384946 |
| `World-TjMM6fay.css` | css | 70846 |
| `application-DaC-JNCU.js` | js | 84725 |
| `application-DbBVBQa_.css` | css | 3034 |
| `atlantis-5hC__k-G.glb` | glb | 1501644 |
| `atlas-DOMqrX1-.bin` | bin | 115187 |
| `backpack-lznltcnA.glb` | glb | 79176 |
| `basis_transcoder-gz-VXdx5NbI.wasm` | wasm | 527333 |
| `basis_transcoder-o4Hde_L7.js` | js | 57529 |
| `beach-BNRVQRXQ.glb` | glb | 12346320 |
| `beds-CmDA_3PY.webm` | webm | 309838 |
| `beds-DCvxsc-F.m4a` | m4a | 591635 |
| `bfcm-BVcCqIDB.m4a` | m4a | 750593 |
| `bfcm-black-DnAwmqaO.svg` | svg | 6179 |
| `bfcm-white-BH7u-YjB.svg` | svg | 6159 |
| `bfcm_letters-BPLgSIu5.glb` | glb | 49316 |
| `birds-DHYfyEoS.webm` | webm | 42715 |
| `birds-Dg2cqfYa.m4a` | m4a | 84492 |
| `blossom-wkQoYx6O.webp` | webp | 6957 |
| `board-PfsPWPu7.glb` | glb | 63300 |
| `bottom_baggy-CGSguEFF.glb` | glb | 47860 |
| `bottom_baggy-shorts-COoiJoz4.glb` | glb | 38908 |
| `bottom_jogger-DnQ2y5B6.glb` | glb | 48816 |
| `bottom_shorts-Z1G2fH25.glb` | glb | 58788 |
| `bottom_skinny-BbBk39Rm.glb` | glb | 43004 |
| `bubble-Bt3oWCYG.ktx2` | ktx2 | 5061 |
| `caustics-Daqoetlj.ktx2` | ktx2 | 17797 |
| `celebration-CYmD6goJ.webm` | webm | 29967 |
| `celebration-ChEXpY2a.m4a` | m4a | 78196 |
| `chaching-C7Lf-pjC.m4a` | m4a | 854988 |
| `chunk-QDYO3ITX-BUObafc7.js` | js | 49020 |
| `cities-B1qS0yAv.js` | js | 80302 |
| `cities-DILVGts-.json` | json | 80228 |
| `clips-Cp8eKOfk.glb` | glb | 2033920 |
| `clouds-BPQ2A6dP.ktx2` | ktx2 | 198030 |
| `concrete_base-udzs4FVA.ktx2` | ktx2 | 782748 |
| `confetti-CJXxPwfE.webm` | webm | 32016 |
| `confetti-CaENERCD.m4a` | m4a | 97207 |
| `confetti_gradients_atlas-BYAD4Jx3.webp` | webp | 3836 |
| `content-2E5MZZ3I-cUqQVlwR.js` | js | 2578 |
| `content-6EOPLGFU-cNtfviyT.js` | js | 2330 |
| `content-AUM22KXZ-CcBWFeAM.js` | js | 2344 |
| `content-DHKYITNL-BiF0gVlg.js` | js | 2510 |
| `content-GMHRNDS7-44ozyeqx.js` | js | 2692 |
| `content-PE6O2CJM-92VzbqEU.js` | js | 2462 |
| `content-UCSI3HNT-BKvP8KPV.js` | js | 2529 |
| `content-ZXLK7O4K-CtEx36i5.js` | js | 2505 |
| `countries-CQpgLoc_.js` | js | 376167 |
| `cues-DYatmibq.m4a` | m4a | 148604 |
| `cues-gz6sFa10.webm` | webm | 57644 |
| `curated-categories-DBtZ7Dfd.json` | json | 68291 |
| `curated-categories-DzZTDbMk.js` | js | 68377 |
| `deviceSignal-4BHST67P-BvFEM1y7.js` | js | 3197 |
| `dist-8jNVlKOG.js` | js | 31451 |
| `draco_decoder-fzg4nYZr.js` | js | 719410 |
| `draco_decoder-gz-C32yEggz.wasm` | wasm | 285747 |
| `draco_decoder-gz-Z1_iN-Ht.wasm` | wasm | 192420 |
| `draco_wasm_wrapper-DxJM36Ib.js` | js | 58763 |
| `draco_wasm_wrapper-fZCQGLGb.js` | js | 58456 |
| `drill-1XA3DQAx.webm` | webm | 26440 |
| `drill-Cu0GMOfq.m4a` | m4a | 69407 |
| `electric-BRpp_UlW.webm` | webm | 30226 |
| `electric-DppaCSp9.m4a` | m4a | 75140 |
| `equirectangular_map-DfaGbOVJ.ktx2` | ktx2 | 129955 |
| `equirectangular_map-TTMYl2oH.webp` | webp | 136319 |
| `fans-B2zihcGo.m4a` | m4a | 21092 |
| `fans-D3J-_D97.webm` | webm | 9092 |
| `favicon-BqWNjxT8.ico` | ico | 4543 |
| `feet_boots-Bt9la8cd.glb` | glb | 113872 |
| `feet_converse-CKYSezC6.glb` | glb | 97964 |
| `feet_runners-DedmBoBN.glb` | glb | 84332 |
| `feet_slippers-BYCjhnJe.glb` | glb | 77432 |
| `feet_vans-CsgVER9B.glb` | glb | 69192 |
| `fire-CTYZLvbX.webm` | webm | 46410 |
| `fire-DWyzI7Ou.m4a` | m4a | 74907 |
| `fish_atlas-8kap4ZTK.ktx2` | ktx2 | 59062 |
| `flags-atlas-DbF5sTJM.ktx2` | ktx2 | 238519 |
| `flags-atlas-bF-6i3a6.webp` | webp | 234188 |
| `gameAnalytics-CiZXgEmj.js` | js | 1617 |
| `gulls-D9H9NLwk.m4a` | m4a | 73861 |
| `gulls-DLH6u4NC.webm` | webm | 30377 |
| `hardware-BN_HEKz1.glb` | glb | 36564 |
| `hedge-BhHCIeWf.webm` | webm | 16849 |
| `hedge-SWLp1Qh9.m4a` | m4a | 55260 |
| `hudStore-Cu_WVBb3.js` | js | 432 |
| `humanSignal-Z6CKM37D-BHBwfAy0.js` | js | 1187 |
| `ivy-DHqtIkht.bin` | bin | 378183 |
| `j3-connection-ARVZz7Es.m4a` | m4a | 786268 |
| `j3ntle-loop-t_LoVClF.m4a` | m4a | 607521 |
| `jenny-DgzQ2Fq7.m4a` | m4a | 788521 |
| `kick-it-DS2mS2bo.m4a` | m4a | 768618 |
| `leaf-CUu2KtuG.webp` | webp | 5962 |
| `leaves-C9ZHhWj0.webp` | webp | 6416 |
| `milestone_bag-BWbxxvlR.glb` | glb | 16540 |
| `noise-Ck9lD19L.webp` | webp | 15869 |
| `oneshots-BtOKNaEj.m4a` | m4a | 468225 |
| `oneshots-DzP_JgpR.webm` | webm | 222726 |
| `peak-frames-BKswFks8.json` | json | 740429 |
| `plywood_grain-DxeOx71s.ktx2` | ktx2 | 177521 |
| `quests-CYZ7L1wE.m4a` | m4a | 31013 |
| `quests-DGhr_pdi.webm` | webm | 12448 |
| `race-DLpaUy-h.webm` | webm | 7033 |
| `race-Dc_pjcqB.m4a` | m4a | 18554 |
| `rapier-BZxLuSDh.js` | js | 2853991 |
| `react-XMpEB8Iu.js` | js | 192376 |
| `regions-1I_6tzuy.js` | js | 104851 |
| `rider-8hLA3rnq.glb` | glb | 146724 |
| `rocket-BBTgZAFp.webm` | webm | 18914 |
| `rocket-FlvyJGCZ.m4a` | m4a | 52965 |
| `ropes-BMF5Xrt3.m4a` | m4a | 50748 |
| `ropes-BPxCGDjM.webm` | webm | 11904 |
| `sailboat-D-vzO24p.glb` | glb | 10412 |
| `scanner-BwSvrHSs.js` | js | 23521 |
| `sdfFromMask.worker-B2XRzVN3.js` | js | 1636 |
| `server-BFZYt1rK.m4a` | m4a | 34688 |
| `server-R8vnN_DP.webm` | webm | 14917 |
| `server_room_light-DlCXht87.bin` | bin | 58404 |
| `sewing-Coyyprdm.webm` | webm | 14106 |
| `sewing-Cw3FwZwn.glb` | glb | 50652 |
| `sewing-lXFZOXoM.m4a` | m4a | 29217 |
| `shapes_texture_atlas-5KU5wIQ_.png` | png | 5486 |
| `share-CULONpUG.jpg` | jpg | 154853 |
| `skate-D71EkIR8.glb` | glb | 42404 |
| `slow-cuttah-CiMvMuFc.m4a` | m4a | 670608 |
| `slowMotion-Un9GlUE3.js` | js | 1399 |
| `social-share-BTyKkrTx.mp4` | mp4 | 4813840 |
| `splotches-MyP0AASc.webp` | webp | 42589 |
| `stains-CINJ9cVm.ktx2` | ktx2 | 21466 |
| `stills-DZ_Ts7dh.bin` | bin | 57573 |
| `three.core-BpIcZScr.js` | js | 383129 |
| `three.tsl-Bzjz5Tcw.js` | js | 312915 |
| `three.webgpu-CFJtZTM_.js` | js | 447556 |
| `top_hoodie-C9znF8HW.glb` | glb | 114052 |
| `top_jeans-jacket-BT0MJQ3V.glb` | glb | 130584 |
| `top_puffer-jacket-Bv27dw71.glb` | glb | 103164 |
| `top_shirt-DfLscVO4.glb` | glb | 120500 |
| `top_work-shirt-ApV4jWAI.glb` | glb | 105412 |
| `train-DrwLzsRi.glb` | glb | 16128 |
| `vision_bundle-CEUBM-v-.js` | js | 137230 |
| `voices-Dqf7a1Qa.m4a` | m4a | 140813 |
| `voices-kcMZvpwN.webm` | webm | 36922 |
| `water_normals-oMJIJqEc.ktx2` | ktx2 | 52057 |
| `waterfall-BS8PhG1d.webm` | webm | 40763 |
| `waterfall-DLUFH6Zl.m4a` | m4a | 95821 |
| `waves-B1FnwjDF.m4a` | m4a | 127705 |
| `waves-CrgMTqK8.webm` | webm | 37741 |
| `wear-Bsx2FtBc.webp` | webp | 220970 |
| `webgpu-DxQoK0qX.js` | js | 246255 |
| `worker-Ck4xBtmB.js` | js | 137997 |
