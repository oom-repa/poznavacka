// Čistá logika bez závislostí (testuje se přes node --test).

export const GROUPS = {
  ptak: { label: "Ptáci", one: "pták", emoji: "🐦" },
  rostlina: { label: "Rostliny", one: "rostlina", emoji: "🌿" },
  houba: { label: "Houby", one: "houba", emoji: "🍄" },
  hmyz: { label: "Hmyz", one: "hmyz", emoji: "🐞" },
  ryba: { label: "Ryby", one: "ryba", emoji: "🐟" },
  savec: { label: "Savci", one: "savec", emoji: "🦔" },
  jine: { label: "Ostatní", one: "jiné", emoji: "🔎" },
} as const;
export type Group = keyof typeof GROUPS;
export const GROUP_KEYS = Object.keys(GROUPS) as Group[];

export const CONFIDENCE = {
  vysoka: { label: "Jistota vysoká", className: "bg-emerald-100 text-emerald-800" },
  stredni: { label: "Jistota střední", className: "bg-amber-100 text-amber-800" },
  nizka: { label: "Jistota nízká", className: "bg-rose-100 text-rose-800" },
} as const;
export type Confidence = keyof typeof CONFIDENCE;

export const MUSHROOM_WARNING = "Nikdy nejez houbu jen podle aplikace!";

export type Alternative = { name_cs: string; name_lat: string; difference: string };

/** Výsledek identifikace tak, jak ho vrací AI (a jak se ukazuje na kartě). */
export type Identification = {
  group: Group;
  name_cs: string;
  name_lat: string;
  confidence: Confidence;
  alternatives: Alternative[];
  description: string;
  warning: string;
};

export const isGroup = (value: string): value is Group => value in GROUPS;

/** U hub je varování povinné vždy, ať AI napíše cokoli. */
export function withSafety(result: Identification): Identification {
  const warning = result.group === "houba" ? MUSHROOM_WARNING : result.warning.trim();
  return { ...result, warning, alternatives: result.alternatives.slice(0, 3) };
}

/** Měsíc ve tvaru RRRR-MM (pro limit identifikací a statistiky). */
export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Počty nálezů po měsících za posledních `months` měsíců (nejstarší první). */
export function monthlyCounts(dates: string[], now: Date, months = 12) {
  const result: { month: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    result.push({ month: monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)), count: 0 });
  }
  for (const d of dates) {
    const row = result.find((r) => r.month === d.slice(0, 7));
    if (row) row.count++;
  }
  return result;
}

/** „Druh měsíce“: nejčastěji nalezený druh v daném měsíci (při shodě ten, který přibyl první). */
export function speciesOfMonth(finds: { nameCs: string; observedAt: string }[], month: string) {
  const counts = new Map<string, number>();
  for (const f of [...finds].sort((a, b) => a.observedAt.localeCompare(b.observedAt))) {
    if (f.observedAt.startsWith(month)) counts.set(f.nameCs, (counts.get(f.nameCs) ?? 0) + 1);
  }
  let best: { nameCs: string; count: number } | null = null;
  for (const [nameCs, count] of counts) if (!best || count > best.count) best = { nameCs, count };
  return best;
}

const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
export const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
export const monthShort = (month: string) => `${Number(month.slice(5, 7))}/${month.slice(2, 4)}`;

export const REGIONS = [
  "Praha", "Středočeský", "Jihočeský", "Plzeňský", "Karlovarský", "Ústecký", "Liberecký",
  "Královéhradecký", "Pardubický", "Vysočina", "Jihomoravský", "Olomoucký", "Zlínský", "Moravskoslezský",
];
export const HABITATS = ["les", "louka", "voda", "město", "zahrada", "pole", "hory"];
