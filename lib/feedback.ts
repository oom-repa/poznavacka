import { desc, eq, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "./db";
import { DEMO_EMAIL } from "./demo-account";
import { accuracyByGroup, issueBody, issueTitle, topCorrections, type FeedbackRecord } from "./feedback-logic.ts";
import { feedback } from "./schema";
import { GITHUB_TIMEOUT_MS } from "./feedback-limit";

// Zpětná vazba: uloží se do tabulky `feedback` a s tokenem se pošle i jako issue do soukromého repa.
// Token (jen právo zakládat issues v tom jednom repu) zná jen server, do prohlížeče nikdy nejde.

const DEFAULT_REPO = "oom-repa/zpetna-vazba";
const APP_LABEL = "poznavacka";
export const REFERRER_COOKIE = "od";

export type FeedbackUser = { id: string; email: string; role?: string | null } | null;

export const appVersion = () => (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.APP_VERSION ?? "dev").slice(0, 7);

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Přihlášený uživatel z Neon Auth → údaje, které se přikládají ke zpětné vazbě. */
export function feedbackUser(user: { id: string; email: string } | null): FeedbackUser {
  if (!user) return null;
  return { id: user.id, email: user.email, role: (user as { role?: string | null }).role };
}

function roleOf(user: FeedbackUser) {
  if (!user) return "nepřihlášený";
  if (user.email === DEMO_EMAIL) return "demo";
  return user.role || "uživatel";
}

export type FeedbackInput = Partial<Omit<FeedbackRecord, "appVersion" | "userEmail" | "userRole" | "referrer">> &
  Pick<FeedbackRecord, "kind"> & { ref?: string; photoPath?: string };

async function createIssue(record: FeedbackRecord) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return "";
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_REPO;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "poznavacka-feedback",
      },
      body: JSON.stringify({ title: issueTitle(record), body: issueBody(record), labels: [APP_LABEL] }),
    });
    if (!res.ok) {
      console.error("feedback: issue se nepodařilo založit", res.status, await res.text());
      return "";
    }
    return ((await res.json()) as { html_url: string }).html_url;
  } catch (error) {
    console.error("feedback: issue se nepodařilo založit", error);
    return "";
  }
}

/**
 * Uloží zpětnou vazbu. `issue: false` = jen do databáze (automaticky zaznamenané opravy určení,
 * aby repo se zpětnou vazbou nezaplavily).
 */
export async function recordFeedback(input: FeedbackInput, user: FeedbackUser, { issue = true } = {}) {
  const referrer = (await cookies()).get(REFERRER_COOKIE)?.value ?? "";
  const record: FeedbackRecord = {
    kind: input.kind,
    message: (input.message ?? "").trim().slice(0, 5000),
    who: (input.who ?? "").trim().slice(0, 200),
    referrer: safeDecode(referrer),
    question: input.question ?? "",
    rating: input.rating ?? null,
    group: input.group ?? "",
    suggested: input.suggested ?? "",
    corrected: input.corrected ?? "",
    photoAttached: Boolean(input.photoPath),
    pageUrl: (input.pageUrl ?? "").slice(0, 500),
    appVersion: appVersion(),
    userEmail: user?.email ?? "",
    userRole: roleOf(user),
    userAgent: (input.userAgent ?? "").slice(0, 500),
    viewport: (input.viewport ?? "").slice(0, 50),
    consoleError: (input.consoleError ?? "").slice(0, 2000),
  };
  const [row] = await db()
    .insert(feedback)
    .values({
      kind: record.kind,
      message: record.message,
      who: record.who,
      referrer: record.referrer,
      question: record.question,
      rating: record.rating,
      ref: input.ref ?? "",
      group: record.group,
      suggested: record.suggested,
      corrected: record.corrected,
      photoPath: input.photoPath ?? "",
      pageUrl: record.pageUrl,
      appVersion: record.appVersion,
      userId: user?.id ?? "",
      userEmail: record.userEmail,
      userRole: record.userRole,
      userAgent: record.userAgent,
      viewport: record.viewport,
      consoleError: record.consoleError,
    })
    .returning({ id: feedback.id });

  if (issue) {
    const issueUrl = await createIssue(record);
    if (issueUrl) await db().update(feedback).set({ issueUrl }).where(eq(feedback.id, row.id));
  }
  return row.id;
}

/** Přesnost určení po skupinách a nejčastější opravy – souhrnně za všechny uživatele, bez fotek a textů. */
export async function identificationQuality() {
  const rows = await db()
    .select({
      kind: feedback.kind,
      ref: feedback.ref,
      group: feedback.group,
      rating: feedback.rating,
      suggested: feedback.suggested,
      corrected: feedback.corrected,
      createdAt: feedback.createdAt,
    })
    .from(feedback)
    .where(or(eq(feedback.kind, "oprava"), eq(feedback.question, "spravne")))
    .orderBy(desc(feedback.createdAt))
    .limit(5000);
  return {
    accuracy: accuracyByGroup(rows),
    corrections: topCorrections(rows.filter((r) => r.kind === "oprava")),
  };
}

