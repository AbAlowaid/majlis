# Majlis regions and life: working plan

Branch: `majlis-regions`. `main` deploys to production, so merge only finished, tested items. The initial release included characters and layout.

## Done

- `config.ts`: optional wardrobe traits on `Member`, their labels, and `traits` (limits).
- `worker/index.ts`: validates the new traits. A browser session lasts 180 days. Only the 30-gift claim needs contact details.
- `src/wardrobe.ts`: `outfit(member, region)` resolves a member to a full regional outfit, keeping old saved rooms valid. Choices left over from another character fall back to the region.
- `src/craft.ts`: `finish()` merges small moving parts into one mesh per joint; `"~#hex"` paints two-sided cloth.
- `tests/shot.mjs`: screenshots by region, time, size and angle.
- **Characters** (item 1, `src/people.ts`): `figure()` builds one person from `outfit()` and `src/family.ts` uses it for the seated family. All dress shapes, head covers, hair, beards, glasses, held items, jewellery, sizes and eye colours are in. Pass `{ stands: true }` and call `stand(true)` for the floor-length robe; the ground is then `floor` times the scale below the figure.
- `tests/people.mjs`: builds every wardrobe option, fails if two choices look the same, and saves contact sheets to `qa/`. No server needed.
- **Layout** (item 6): TV on a cabinet, coffee and dates on one low table, radio on a stool, fountain on the carpet, two-seat side sofas; the fire and cat are in front of the carpet. The only lantern is on the table. The phone view is slightly wider.
- **Gift table**: up to 30 gifts (`tableFull` in `src/art.ts`) all show and can be tapped; older ones are in the gift list only. `tests/table.mjs` checks that every count fits.

- Item 2. **Editor** (`Editor` in `src/Majlis.tsx`): tabs for character, clothes, hair/beard, head cover, accessories, each with colour swatches. Only show options that apply to the character. `C.fabrics[0]` is now `""` (regional).
- Item 3. **Family updates**. Trait changes replace the family meshes and hit targets in place, preserving the camera and scenery.
- Item 4. **Pose continuity**: damped family reactions and cat movement. Door, lamp and incense state survive scene changes.
- Item 5. **Region architecture**, not just colour. Najd: mud, triangles, stepped crenels. Hijaz: white coral stone, projecting wooden roshan, pierced parapet. East: gypsum, pointed arches, palms, sea. South: stone with slate courses, white quartz, Al-Qatt mural bands, terraced mountains. North: sandstone, black goat-hair tents with sadu, dunes. Region-specific carpet, sofa cloth, bunting, door and ground. These are stylised interpretations of the five wardrobe regions, informed by the [Saudi Architecture map](https://architsaudi.dasc.gov.sa/sites/default/files/2025-12/5_250210_Al_Ahsa_Oasis_compressed.pdf#page=4).
- Item 7. **Majlis name sign** on the roof above the door: old bulb marquee, text fitted to short and long names (up to 24 characters), updates live while typing. The cannon and chandelier flank the sign.
- Item 8. **Surroundings**: near houses against the courtyard walls, denser outer ring, painted panorama cylinders (region and time of day) for depth, soft cloud sprites, ground detail, distant minaret, sea or mountains by region.
- Item 9. **Life**. The visitor greets the family, pours coffee, sits and leaves. Tap the door for a visit, the left shutter for a wave or the cannon for fireworks. A child with a free hand on the left can fetch water. Outside, a child plays among the camels with a lamb and kite. A drummer appears at night. Editing and reduced motion suspend these scenes.
- Item 10. **TV sound**: ambience drops to 10% up close or 18% at a distance. Distant TV retains 80% volume.
- Item 11. **Contact form** at the 30-gift WhatsApp claim. The private 10-gift coupon is configured separately in Admin.
- Item 12. **Verification**. Reviewed all five regional views at 390 × 844 and 1366 × 768 in Chrome, including the east and north reverse views. Checked wardrobe changes, long names, the live roof sign and reduced motion. The browser suites use emulated phones. The public sharing flow was exercised locally.

### Courtyard follow-up

- Optional public names for the family, up to 20 characters. The profile API saves them with the wardrobe. Blank names hide the labels.
- The eye control hides the invitation and centers the camera. Mouse drag stops on release. Zoom, turn and reset are available in the unobstructed view.
- JZL logo inlaid on the tabletop, short cuffs, a roaming cat and independently timed camel walks inside the camp clearing.
- WhatsApp links pass the message without a phone number to WhatsApp Web on desktop and the WhatsApp send endpoint on mobile. Device sharing is available where supported. Recipient selection belongs to WhatsApp.
- Run `node tests/explore.mjs` against the preview and `node tests/animals.mjs` for motion clearance.

- Lowered both ambient loops to about one third of their previous gain.

- **Launch UI**. Name-only creation, optional wardrobe, labelled family actions, segmented scene controls and countdown. New gifts and the 10-gift coupon celebrate with motion-aware sparkles. The 30-gift WhatsApp handoff remains separate.

- **Returning visitor**. His speech bubbles show greetings only, without a character name. A custom face, black thobe and checked shemagh for the returning visitor. He waves and sprays perfume from a gold bottle. Tap the door to invite him. Automatic visits alternate with the coffee guest. Butterflies cross the courtyard between visits. Reduced motion keeps the scene still.

- **Interaction review**. Keyboard focus returns to the opening control. The invitation sheet groups public share actions separately from private recovery. Check 320, 390, 768 and 1366 px with `node tests/launch.mjs`.

- **Invitation images**. Owners can share a photo of their Majlis as a vertical Snapchat or Instagram story or a shorter WhatsApp image. A QR code opens the public room. Devices without WebGL get a named card with a stock scene. The OS chooses available share targets, with download and copy as fallbacks. `tests/invitations.mjs` checks the QR, image dimensions, cancellation and file handoff at 320, 390 and 1366 px.

- **Gift inbox and sharing controls**. Search long lists by sender, expand actions for one gift at a time, and confirm the sender before removal. Public links wrap beside the copy action. Returning visitors can go straight to their own room. The gift picker has larger touch targets.
- **Reward progress**. Owner actions appear beside the corresponding reward. The 30-gift label is «جائزة مميزة!». The store code stays in private settings. See `tests/inbox.mjs`, `tests/prizes.mjs` and `tests/platinum.mjs`.

- **Separate admin dashboard** at `/admin`. Verified Google sign-in, two private account slots, single-use challenges and revocable eight-hour sessions. Daily activity, CSV export, product clicks, searchable rooms, pause controls, reports, schedules, discounts, reward review and audit history. Unopened messages and perfumes stay locked. See `tests/admin.mjs` for the browser flows and `tests/postgres.mjs` for signed-token and role checks.

- **Security review** (29 December 2026). Reviewed the worker, browser code, admin sign-in, dependencies, git history, Vercel settings and database grants. Changes need a same-origin JSON object, recovery keys are saved only once the server verifies them, and new rooms keep the owner key out of the URL. Image rendering, click counts, claims and profile edits have per-address limits. Names can't use invisible characters. Static files get the same basic headers as pages. Admin prize requests show when the first and last gifts arrived. Run `node tests/recovery.mjs` for recovery links. The preview accepts `PORT`, and the browser tests accept `URL`.

- **WhatsApp invitation text**. `inviteText()` in `config.ts` writes the message for WhatsApp and device sharing: a bold first line, the opening time, then the link. Guests sharing another Majlis get its name, and the time is dropped after opening.

- **New Majlis popup**. After creation the owner sees the 10-gift coupon goal once, before the share sheet. The redirect carries `new=1`, which is removed from the address on load. See `tests/welcome.mjs`.

## To do

No remaining items in this plan.

## Regional dress sources

- https://saudipedia.com/en/traditional-garments-in-aseer-province
- https://saudipedia.com/en/traditional-female-garments-in-saudi-arabia
- https://en.wikipedia.org/wiki/Hejazi_turban
- Saudipedia pages for Hail and Riyadh garments

Belts, jewellery and children's clothes were not covered there, so those are design choices.

## Running it

`npm ci`, `npm run build`, `node preview/serve.mjs` then http://localhost:8000. Browser tests use Chrome through Playwright. Run `node tests/regions.mjs` and `node tests/editor.mjs` with the preview running. The screenshots go to `qa/`. Run `npm run test:postgres` for cookie sessions, duplicate protection and both reward thresholds. `Photos/` and `Videos/` on the original laptop are untracked originals; the site uses the copies in `public/jazl`.
