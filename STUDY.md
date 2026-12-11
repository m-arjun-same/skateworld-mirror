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

### Character lab

`/lab/` on this site is a page of our own code (three.js 0.182, WebGL,
plain GLSL; the stock meshoptimizer decoder) that puts the rider together
from these files, swaps pieces and colourways, plays any clip, and draws
it with our own version of the game's look (see "How the look is made").
None of the game's scripts are loaded.

- `assemble.js` binds pieces by joint name and bakes colours, ink ids,
  print and deck-graphic UVs into vertex data.
- `look.js` is the look: flat two-band shading, prints, the ink-detail
  sheet, visor eyes with blink, and a screen-space ink pass.
- `shape.js` changes body shape on the same skeleton (height, legs,
  torso, shoulders, arms, limb thickness, build, head, hands, feet) with
  presets Tall lanky, Short stocky, Broad, Slim, Kid size. The board is
  never scaled; feet stay where the clip puts them.
- `cast.js` is a cast of nine characters and a line-up view.

Checked without a browser, in Node with our own modules: every piece
binds; over Push, Ollie, Kickflip and Stand Idle no cast member's bounds
blow up; in every body preset the leg and arm ends meet the feet and
hands, except Kid size, where a limb is up to 5 cm short in some frame
(their own baked poses are up to 4.5 cm short in the standard body).
Pictures were made only with a small software renderer of ours, which
does not run the GLSL. **The shaders and the page were never run in a
browser on the machine that built them.**

In jump tricks (Ollie, Kickflip) the board stays at ground height while
the feet rise: those clips have no Root track, and the game's physics
adds the jump. That is the clip data, not a lab fault.

### Own-made pieces

Everything marked "(own)" is built from code by `lab/tools/make_own.py`
(kit in `lab/tools/ownkit.py`; trimesh, scipy) and written to `lab/own/`
with `own.json`. They are our designs; from the mirror they take only
the skeleton (joint order and inverse bind matrices copied from the
rider file) and, for clothes, skin weights copied from the six nearest
vertices of a mirror piece (hoodie, jeans jacket, baggy, boots).

- Masks: Dome, Slab, Crest, Facet mask. Rigid on the Head joint, with a
  neck column and seat ring that tuck into the collar, a visor screen
  and their own eye style and colour.
- Tops with arms and blocky hands: Panel jacket, Crop bomber. Bottom:
  Cargo trousers. Shoes: Block boots.
- Add-ons: Collar (Chest joint), Gauntlets with claws (forearm and hand
  joints).
- Decks "Night pink" and "Signal": our colour sets on the mirror's board
  mesh, no graphic.

Honest state: the shapes are simple (lofted tubes, hulls, boxes), far
below the mirror's modelling. Copied weights hold together through the
test clips, but hems crumple where a ring crosses two weight regions,
and the own hands are stiff mitts. `make_own.py` needs reference dumps of
the mirror's decoded pieces (made by a Node script outside the repo), so
it does not re-run from the repo alone.

## How the look is made (ink, flat shading, eyes, prints)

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
  sampled at `TEXCOORD_2` and multiplied onto the colour. This is what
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
