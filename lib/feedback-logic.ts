// Čistá logika zpětné vazby bez závislostí (testuje se přes node --test).

export const FEEDBACK_KINDS = {
  chyba: "Chyba",
  napad: "Nápad",
  dojem: "Dojem",
  otazka: "Odpověď na otázku",
  oprava: "Oprava určení",
} as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;
export const isFeedbackKind = (value: unknown): value is FeedbackKind => typeof value === "string" && value in FEEDBACK_KINDS;

export const QUESTIONS = {
  spravne: "Je to správně?",
  dalsi_fotka: "Pomohla by další fotka?",
} as const;
export type QuestionKey = keyof typeof QUESTIONS;

export type FeedbackRecord = {
  kind: FeedbackKind;
  message: string;
  who: string;
  referrer: string;
  question: string;
  rating: "up" | "down" | null;
  group: string;
  suggested: string;
  corrected: string;
  photoAttached: boolean;
  pageUrl: string;
  appVersion: string;
  userEmail: string;
  userRole: string;
  userAgent: string;
  viewport: string;
  consoleError: string;
};

/** Hodnota z `?od=jmeno` – krátký text bez středníků, aby šel do cookie. */
export function cleanReferrer(value: string | null | undefined) {
  return (value ?? "").replace(/[;\r\n]/g, "").trim().slice(0, 60);
}

export function issueTitle(f: FeedbackRecord) {
  const head = f.kind === "otazka" ? `${QUESTIONS[f.question as QuestionKey] ?? f.question} ${f.rating === "up" ? "👍" : "👎"}` : FEEDBACK_KINDS[f.kind];
  const text = f.message.replace(/\s+/g, " ").trim();
  return `[${head}] ${text.length > 70 ? `${text.slice(0, 70)}…` : text || "(bez textu)"}`;
}

export function issueBody(f: FeedbackRecord) {
  const rows: [string, string][] = [
    ["Typ", FEEDBACK_KINDS[f.kind]],
    ["Kdo", f.who],
    ["Odkaz (?od=)", f.referrer],
    ["Otázka", f.question ? `${QUESTIONS[f.question as QuestionKey] ?? f.question} → ${f.rating === "up" ? "ano 👍" : "ne 👎"}` : ""],
    ["Skupina", f.group],
    ["Navrženo → opraveno", f.suggested || f.corrected ? `${f.suggested} → ${f.corrected}` : ""],
    ["Fotka", f.photoAttached ? "přiložena (uložena v appce)" : ""],
    ["Stránka", f.pageUrl],
    ["Verze", f.appVersion],
    ["Účet", [f.userEmail, f.userRole].filter(Boolean).join(" · ")],
    ["Prohlížeč", f.userAgent],
    ["Okno", f.viewport],
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `| ${k} | ${v.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)
    .join("\n");
  const error = f.consoleError ? `\n\n**Poslední chyba z konzole**\n\n\`\`\`\n${f.consoleError}\n\`\`\`` : "";
  return `${f.message || "_(bez textu)_"}\n\n| | |\n|---|---|\n${table}${error}`;
}

export type Verdict = { ref: string; group: string; rating: "up" | "down" | null; createdAt: Date | string };

/**
 * Podíl správných určení podle skupiny. Jedno určení (ref = klíč fotky) se počítá jednou:
 * špatně, když na „Je to správně?“ odpověděl palcem dolů nebo určení ručně opravil.
 */
export function accuracyByGroup(rows: Verdict[]) {
  const byRef = new Map<string, { group: string; wrong: boolean }>();
  for (const r of rows) {
    if (!r.ref || !r.rating) continue;
    const prev = byRef.get(r.ref);
    byRef.set(r.ref, { group: prev?.group || r.group, wrong: (prev?.wrong ?? false) || r.rating === "down" });
  }
  const groups = new Map<string, { total: number; correct: number }>();
  for (const { group, wrong } of byRef.values()) {
    const g = groups.get(group) ?? { total: 0, correct: 0 };
    g.total++;
    if (!wrong) g.correct++;
    groups.set(group, g);
  }
  return [...groups.entries()]
    .map(([group, g]) => ({ group, ...g, share: g.correct / g.total }))
    .sort((a, b) => b.total - a.total);
}

/** Nejčastější opravy (navrženo → opraveno). */
export function topCorrections(rows: { suggested: string; corrected: string }[], limit = 10) {
  const counts = new Map<string, { suggested: string; corrected: string; count: number }>();
  for (const r of rows) {
    if (!r.suggested || !r.corrected || r.suggested === r.corrected) continue;
    const key = `${r.suggested.toLowerCase()}→${r.corrected.toLowerCase()}`;
    const c = counts.get(key) ?? { suggested: r.suggested, corrected: r.corrected, count: 0 };
    c.count++;
    counts.set(key, c);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
