/* Facts the page states, kept in one place so each can be checked against its source. */

// Unresolved: the owner has not supplied a contact address yet. example.com is reserved and never delivers.
export const CONTACT_EMAIL = "pilot@example.com";

export type SourceId = "igsu" | "unsar" | "allianz" | "statefarm" | "youi";

/** Listed in the footer in this order; the order gives each its footnote number. */
export const SOURCES: { id: SourceId; label: string; url: string }[] = [
  {
    id: "igsu",
    label: "IGSU, “Peste 6.900 de locuințe din România au fost afectate de incendii în anul 2025”, 27.01.2026",
    url: "https://igsu.ro/stiri-locale/peste-6.900-de-locuinte-din-romania-au-fost-afectate-de-incendii-in-anul-2025-3483",
  },
  {
    id: "unsar",
    label: "UNSAR, “50 de familii despăgubite în fiecare zi pentru avariile instalațiilor interioare ale locuințelor”, 14.07.2026",
    url: "https://unsar.ro/comunicate-de-presa/50-de-familii-despagubite-in-fiecare-zi-pentru-avariile-instalatiilor-interioare-ale-locuintelor.html",
  },
  {
    id: "allianz",
    label: "Forbes România, Allianz-Țiriac home-insurance claims for January–September 2026, 26.10.2026",
    url: "https://www.forbes.ro/allianz-tiriac-a-platit-507-milioane-de-lei-pentru-daune-asupra-locuintelor-in-decursul-a-noua-luni-528096",
  },
  {
    id: "statefarm",
    label: "State Farm newsroom, washing-machine hose failures: 650 US gallons an hour, 27.07.2021 (archived copy)",
    url: "https://web.archive.org/web/20250524190902/https://newsroom.statefarm.com/a-30m-load-of-laundry/",
  },
  {
    id: "youi",
    label: "Youi, burst flexi hoses, quoting the Master Plumbers & Gasfitters Association of WA, 31.10.2025",
    url: "https://www.youi.com.au/home-insurance/articles/flexi-hose-failures-how-to-avoid-this-common-and-costly-home-disaster",
  },
];

export const footnote = (id: SourceId) => SOURCES.findIndex((s) => s.id === id) + 1;

/** The "why" figures in copy order. IGSU counts homes affected; "a day" is 6,900 / 365. */
export const WHY_FIGURES = [6900, 19, 885, 305];
export const WHY_SOURCE: SourceId = "igsu";

/** Leak flow rates, litres per minute. State Farm: 650 US gal/h = 2,460 L/h. Youi: "more than 20 litres a minute". */
export const LEAKS = {
  tap: { lpm: 20, source: "youi" },
  washer: { lpm: 41, source: "statefarm" },
} as const satisfies Record<string, { lpm: number; source: SourceId }>;

export const DURATIONS = { hour: 60, night: 8 * 60, weekend: 48 * 60 } as const; // minutes

export const BATHTUB_LITRES = 200;
/** Water node: 1 s debounce in firmware, plus up to about 15 s for a motorised valve to close (assumption). */
export const SHUTOFF_SECONDS = 16;
