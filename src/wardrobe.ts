import { config as C, type Member } from "../config";

/* Regional dress, by [man, woman, boy, girl].
   Najd: wide marwadan sleeves, daqla, red shemagh, silk with gold thread.
   Hijaz: sidairi and sash under a yellow halabi turban, kurta and white mehrama.
   East: Hasawi bisht edged in zari, hashimi thobe, bukhnuq for girls.
   South: short muzayyal over a striped wizra, janbiya, herb garland; black
   muzannad with coloured silk, yellow mandil and straw hat.
   North: farwa lined with fleece, marwadan to the ground, bedouin headband. */
export type Cut = {
  dress: string;
  under?: string;
  trim: string;
  second: string;
  head: number;
  cover: string;
  wear: number;
  layer: string;
  jewel: number;
  points?: boolean;
  wrap?: boolean;
  pattern?: "bands" | "asiri" | "nashal" | "sadu";
};
const cream = "#fff9e8",
  gold = "#ecac4b";
const cuts: Cut[][] = [
  [
    {
      dress: cream,
      trim: "#e8cb92",
      second: "#6d3b22",
      head: 1,
      cover: "check",
      wear: 4,
      layer: "#7c2430",
      jewel: 1,
      points: true,
    },
    {
      dress: "#8c1f33",
      trim: gold,
      second: "#1f1b26",
      head: 1,
      cover: "#1f1b26",
      wear: 1,
      layer: "#1f1b26",
      jewel: 2,
      points: true,
      pattern: "bands",
    },
    {
      dress: cream,
      trim: gold,
      second: "#7c2430",
      head: 2,
      cover: "#fff6df",
      wear: 1,
      layer: "#7c2430",
      jewel: 1,
      points: true,
    },
    {
      dress: "#f2a126",
      trim: "#ac2921",
      second: "#117773",
      head: 5,
      cover: "#1f1b26",
      wear: 1,
      layer: "#b12f27",
      jewel: 2,
      pattern: "bands",
    },
  ],
  [
    {
      dress: "#fffdf6",
      trim: "#d9a441",
      second: "#e2b23a",
      head: 3,
      cover: "#e9b949",
      wear: 3,
      layer: "#8d7a5c",
      jewel: 1,
    },
    {
      dress: "#7fb8cf",
      trim: "#ffffff",
      second: "#d8678a",
      head: 2,
      cover: "#fffaf3",
      wear: 1,
      layer: "#ffffff",
      jewel: 2,
      pattern: "nashal",
    },
    {
      dress: "#fffdf6",
      trim: "#d9a441",
      second: "#e2b23a",
      head: 2,
      cover: "#fffaf0",
      wear: 3,
      layer: "#2f6f7c",
      jewel: 1,
    },
    {
      dress: "#e58ba2",
      trim: "#ffffff",
      second: "#ecac4b",
      head: 4,
      cover: "#fffaf3",
      wear: 1,
      layer: "#ffffff",
      jewel: 2,
    },
  ],
  [
    {
      dress: "#fffef8",
      trim: "#e8cb92",
      second: gold,
      head: 2,
      cover: "#fffaf0",
      wear: 2,
      layer: "#2a2023",
      jewel: 1,
    },
    {
      dress: "#1f7a5a",
      trim: gold,
      second: "#b5304a",
      head: 1,
      cover: "#1c1820",
      wear: 1,
      layer: "#1c1820",
      jewel: 2,
      points: true,
      pattern: "nashal",
    },
    {
      dress: "#fffef8",
      trim: "#e8cb92",
      second: gold,
      head: 2,
      cover: "#fffaf0",
      wear: 1,
      layer: "#2a2023",
      jewel: 1,
    },
    {
      dress: "#c43d5d",
      trim: gold,
      second: "#1f7a5a",
      head: 2,
      cover: "#1c1820",
      wear: 1,
      layer: "#1c1820",
      jewel: 2,
      pattern: "nashal",
    },
  ],
  [
    {
      dress: "#f3ead3",
      under: "wizra",
      trim: "#c7a35c",
      second: "#7a3b22",
      head: 4,
      cover: "#a5402c",
      wear: 6,
      layer: "#5b3a28",
      jewel: 1,
      wrap: true,
    },
    {
      dress: "#1d1a22",
      trim: "#ecac4b",
      second: "#c5352f",
      head: 4,
      cover: "#f0bd2e",
      wear: 1,
      layer: "#1d1a22",
      jewel: 3,
      pattern: "asiri",
    },
    {
      dress: "#f3ead3",
      under: "wizra",
      trim: "#c7a35c",
      second: "#7a3b22",
      head: 5,
      cover: "#a5402c",
      wear: 1,
      layer: "#5b3a28",
      jewel: 1,
      wrap: true,
    },
    {
      dress: "#1d1a22",
      trim: "#ecac4b",
      second: "#2f8a5f",
      head: 3,
      cover: "#f0bd2e",
      wear: 1,
      layer: "#1d1a22",
      jewel: 3,
      pattern: "asiri",
    },
  ],
  [
    {
      dress: "#ead9b6",
      trim: "#8f5b34",
      second: "#5b3a28",
      head: 1,
      cover: "check",
      wear: 5,
      layer: "#4c3126",
      jewel: 1,
      points: true,
    },
    {
      dress: "#25304e",
      trim: "#c5352f",
      second: "#e9d9b0",
      head: 5,
      cover: "#1b171d",
      wear: 1,
      layer: "#1b171d",
      jewel: 3,
      points: true,
      pattern: "sadu",
    },
    {
      dress: "#ead9b6",
      trim: "#8f5b34",
      second: "#5b3a28",
      head: 3,
      cover: "check",
      wear: 5,
      layer: "#6a4632",
      jewel: 1,
    },
    {
      dress: "#9b2f33",
      trim: "#e9d9b0",
      second: "#25304e",
      head: 5,
      cover: "#1b171d",
      wear: 1,
      layer: "#1b171d",
      jewel: 3,
      points: true,
      pattern: "sadu",
    },
  ],
];
export type Outfit = Cut & {
  kind: number;
  region: number;
  skin: string;
  hair: string;
  iris: string;
  cut: number;
  beard: number;
  face: number;
  hold: number;
  scale: number;
};
/** One resolved outfit. Rooms saved with the first editor keep their look. */
export function outfit(m: Member, roomRegion: number): Outfit {
  const region = m.style ? m.style - 1 : roomRegion;
  const base = cuts[region][m.kind];
  const man = m.kind === 0,
    woman = m.kind === 1;
  // A choice left over from another character falls back to the region.
  const pick = m.head && m.head < C.heads[m.kind].length ? m.head : 0;
  let head = pick || base.head,
    cover = C.covers[m.cover ?? 0] || base.cover;
  if (pick && !m.cover) {
    // A head cover borrowed from another region brings its own colour.
    const usual = cuts.find((r) => r[m.kind].head === pick)?.[m.kind];
    if (usual) cover = usual.cover;
    if (man && pick === 2) cover = "#fffaf0";
    if (m.kind === 2 && pick === 4) cover = "#e9b949";
  }
  if (m.head === undefined && m.hair) {
    if (man) {
      head = m.hair === 1 ? 2 : 1;
      cover = m.hair === 1 ? "#fffaf0" : "#8a4931";
    } else if (woman) cover = ["", "#cfab87", "#8a3042"][m.hair];
    else if (m.kind === 2 && m.hair === 2) head = 2;
    else if (m.kind === 3 && m.hair === 2) {
      head = 4;
      cover = base.trim;
    }
  }
  const worn = m.wear || base.wear;
  const tone =
    m.tone !== undefined
      ? C.tones[m.tone]
      : man
        ? "#fff9e8"
        : (["#402120", "#864826", "#402120"][m.hair] ?? "#402120");
  return {
    ...base,
    kind: m.kind,
    region,
    skin: C.skins[m.skin],
    dress: C.fabrics[m.dress] || base.dress,
    trim: C.trims[m.trim ?? 0] || base.trim,
    head,
    cover,
    wear: worn,
    layer: m.wear
      ? { 2: "#2a2023", 3: "#8d7a5c", 4: "#7c2430", 5: "#4c3126" }[m.wear] ||
        base.layer
      : base.layer,
    jewel: m.jewel || (m.jewel === undefined && m.extra === 3 ? 4 : base.jewel),
    hair: tone,
    iris: C.irises[m.eyes ?? 0],
    cut: m.cut && m.cut < C.cuts[m.kind].length ? m.cut : 0,
    beard: m.beard ?? 0,
    face: m.face ?? Number(m.extra === 1),
    // Children keep their hands free unless something was chosen for them.
    hold: m.hold ?? (m.extra === 2 ? 2 : m.kind > 1 ? 1 : 0),
    scale: [1, 0.88, 1.1][m.size ?? 0],
  };
}
