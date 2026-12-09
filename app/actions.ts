"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { feedbackUser, recordFeedback } from "@/lib/feedback";
import { isGroup, withSafety, type Identification } from "@/lib/groups";
import { observations } from "@/lib/schema";
import { ownsKey, uploadUrl } from "@/lib/storage";
import { monthlyLimit, usedThisMonth } from "@/lib/usage";

// Server actions. Každá si ověří přihlášení a vlastnictví (místo RLS v databázi).

/** Presigned URL pro nahrání fotky; soubor leží pod id uživatele. */
export async function prepareUpload() {
  const user = await requireUser();
  if ((await usedThisMonth(user.id)) >= monthlyLimit()) throw new Error("Tento měsíc už jsi vyčerpal limit určení.");
  const key = `${user.id}/${crypto.randomUUID()}.jpg`;
  return { key, url: await uploadUrl(key) };
}

async function hasSpecies(userId: string, nameCs: string, exceptId?: string) {
  const rows = await db()
    .select({ id: observations.id })
    .from(observations)
    .where(
      and(
        eq(observations.userId, userId),
        sql`lower(${observations.nameCs}) = lower(${nameCs})`,
        exceptId ? sql`${observations.id} <> ${exceptId}` : undefined,
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** Existující název druhu se stejným zněním (jiná velká/malá písmena) → sjednotit, ať se počítá jako jeden druh. */
async function canonicalName(userId: string, nameCs: string) {
  const [row] = await db()
    .select({ nameCs: observations.nameCs })
    .from(observations)
    .where(and(eq(observations.userId, userId), sql`lower(${observations.nameCs}) = lower(${nameCs})`))
    .limit(1);
  return row?.nameCs ?? nameCs;
}

export type SaveInput = {
  key: string;
  result: Identification;
  nameCs: string;
  nameLat: string;
  observedAt: string;
  place: string;
  note: string;
};

/** Uloží nález do sbírky. Vrací, jestli jde o první nález druhu. */
export async function saveObservation(input: SaveInput) {
  const user = await requireUser();
  if (!ownsKey(user.id, input.key)) throw new Error("Fotka nenalezena");
  const result = withSafety(input.result);
  const typed = input.nameCs.trim() || result.name_cs;
  const corrected = typed !== result.name_cs || input.nameLat.trim() !== result.name_lat;
  const nameCs = await canonicalName(user.id, typed);
  const firstFind = !(await hasSpecies(user.id, nameCs));

  const [row] = await db()
    .insert(observations)
    .values({
      userId: user.id,
      storagePath: input.key,
      group: isGroup(result.group) ? result.group : "jine",
      nameCs,
      nameLat: input.nameLat.trim(),
      confidence: result.confidence,
      alternatives: result.alternatives,
      description: result.description,
      observedAt: input.observedAt || new Date().toISOString().slice(0, 10),
      place: input.place.trim(),
      note: input.note.trim(),
      manuallyCorrected: corrected,
    })
    .returning({ id: observations.id });
  if (nameCs.toLowerCase() !== result.name_cs.toLowerCase()) {
    // Ruční oprava = zpětná vazba k určení (navrženo → opraveno); jen do databáze, ne jako issue.
    await recordFeedback(
      { kind: "oprava", ref: input.key, group: result.group, suggested: result.name_cs, corrected: nameCs, rating: "down", pageUrl: "/urcit" },
      feedbackUser(user),
      { issue: false },
    );
  }
  revalidatePath("/", "layout");
  return { id: row.id, firstFind };
}

/** Ruční oprava určení (AI se může mýlit) a úprava údajů nálezu. */
export async function updateObservation(id: string, form: FormData) {
  const user = await requireUser();
  const [current] = await db()
    .select()
    .from(observations)
    .where(and(eq(observations.id, id), eq(observations.userId, user.id)));
  if (!current) throw new Error("Nález nenalezen");

  const text = (name: string) => String(form.get(name) ?? "").trim();
  const group = text("group");
  const nameCs = await canonicalName(user.id, text("name_cs") || current.nameCs);
  const nameLat = text("name_lat");
  const corrected =
    current.manuallyCorrected || nameCs !== current.nameCs || nameLat !== current.nameLat || group !== current.group;

  await db()
    .update(observations)
    .set({
      nameCs,
      nameLat,
      group: isGroup(group) ? group : current.group,
      observedAt: text("observed_at") || current.observedAt,
      place: text("place"),
      note: text("note"),
      manuallyCorrected: corrected,
    })
    .where(eq(observations.id, current.id));
  if (nameCs.toLowerCase() !== current.nameCs.toLowerCase()) {
    await recordFeedback(
      {
        kind: "oprava",
        ref: current.storagePath,
        group: current.group,
        suggested: current.nameCs,
        corrected: nameCs,
        rating: "down",
        pageUrl: `/nalez/${current.id}`,
      },
      feedbackUser(user),
      { issue: false },
    );
  }
  revalidatePath("/", "layout");
  redirect(`/nalez/${current.id}${nameCs !== current.nameCs && !(await hasSpecies(user.id, nameCs, current.id)) ? "?prvni=1" : ""}`);
}
