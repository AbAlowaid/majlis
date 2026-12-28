# Majlis regions and life: working plan

Branch: `majlis-regions`. `main` deploys to production, so merge only finished, tested items. Items 1 and 6 were merged on 2026-12-28.

## Done

- `config.ts`: optional wardrobe traits on `Member`, their labels, and `traits` (limits).
- `worker/index.ts`: validates the new traits. Sending and creating need Google sign-in only; contact details are optional. Claiming a prize still needs them. City may be blank.
- `src/wardrobe.ts`: `outfit(member, region)` resolves a member to a full regional outfit, keeping old saved rooms valid. Choices left over from another character fall back to the region.
- `src/craft.ts`: `finish()` merges small moving parts into one mesh per joint; `"~#hex"` paints two-sided cloth.
- `tests/shot.mjs`: screenshots by region, time, size and angle.
- **Characters** (item 1, `src/people.ts`): `figure()` builds one person from `outfit()` and `src/family.ts` uses it for the seated family. All dress shapes, head covers, hair, beards, glasses, held items, jewellery, sizes and eye colours are in. Pass `{ stands: true }` and call `stand(true)` for the floor-length robe; the ground is then `floor` times the scale below the figure. Nobody stands in the courtyard yet, that comes with item 9.
- `tests/people.mjs`: builds every wardrobe option, fails if two choices look the same, and saves contact sheets to `qa/`. No server needed.
- **Layout** (item 6): TV on a cabinet, coffee and dates on one low table, radio on a stool, fountain on the carpet, two-seat side sofas; the fire, crescent lantern and cat sit on the ground in front of a shorter carpet. The phone view is slightly wider.
- **Gift table**: up to 30 gifts (`tableFull` in `src/art.ts`) all show and can be tapped; older ones are in the gift list only. `tests/table.mjs` checks that every count fits.

10. **TV sound**: while the TV is on, drop courtyard ambience to about 10% (18% when not watching up close) and raise the distant TV level from 52% to about 80%.
11. **Contact form**: after Google sign-in show it once, marked optional, with a clear one-tap skip that returns to the unfinished gift. Update `needsProfile` in `src/main.tsx` and the privacy text.

## To do

2. **Editor** (`Editor` in `src/Majlis.tsx`): tabs for character, clothes, hair/beard, head cover, accessories, each with colour swatches. Only show options that apply to the character. `C.fabrics[0]` is now `""` (regional).
3. **Rebuild only the family** when a trait changes, not the whole scene, so editing never flashes.
4. **Reset bug**: `animate()` in `src/family.ts` computes poses straight from the clock, so tapping the door, cannon or camel snaps everyone to a new pose. Ease every pose value toward its target. Also keep door, lantern and similar state across scene rebuilds (they reset today).
5. **Region architecture**, not just colour. Najd: mud, triangles, stepped crenels. Hijaz: white coral stone, projecting wooden roshan, pierced parapet. East: gypsum, pointed arches, palms, sea. South: stone with slate courses, white quartz, Al-Qatt mural bands, terraced mountains. North: sandstone, black goat-hair tents with sadu, dunes. Region-specific carpet, sofa cloth, bunting, door and ground. Note `textile(style)` only has 3 colours for 5 regions.
7. **Majlis name sign** on the roof above the door: old bulb marquee, text fitted to short and long names (up to 24 characters), updates live while typing. Move the cannon to about x = 6.3 and keep the chandelier off the sign.
8. **Surroundings**: near houses against the courtyard walls, denser outer ring, painted panorama cylinders (region and time of day) for depth, soft cloud sprites, ground detail, distant minaret, sea or mountains by region.
9. **Life**: visitors enter by the door, greet, sometimes sit, then leave; neighbours open a window and wave; the cat wanders; a child chases a lamb; a child fetches water; an adult pours coffee; children play with camels and sheep outside; night drummer; kite; fireworks after the cannon; short speech bubbles. Everyone returns to their seat when editing starts. Respect reduced motion.

12. **Tests**: tap positions in `tests/ramadan.mjs`, `gestures.mjs`, `opening.mjs` and `television.mjs` follow the layout, so update them when anything moves. Review all 5 regions on phone and desktop.

## Regional dress sources

- https://saudipedia.com/en/traditional-garments-in-aseer-province
- https://saudipedia.com/en/traditional-female-garments-in-saudi-arabia
- https://en.wikipedia.org/wiki/Hejazi_turban
- Saudipedia pages for Hail and Riyadh garments

Belts, jewellery and children's clothes were not covered there, so those are design choices.

## Running it

`npm ci`, `npm run build`, `node preview/serve.mjs` then http://localhost:8000. Browser tests use Chrome through Playwright. `Photos/` and `Videos/` on the original laptop are untracked originals; the site uses the copies in `public/jazl`.
