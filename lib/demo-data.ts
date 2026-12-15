import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, inArray, sql } from "drizzle-orm";
import finds from "../seed/nalezy.json";
import { db } from "./db";
import { DEMO_ACCOUNTS } from "./demo-account";
import type { Alternative, Confidence, Group } from "./groups";
import { demoSeeded, identificationUsage, observations } from "./schema";
import { deletePrefix, putObject } from "./storage";

// Ukázkové nálezy pro nového uživatele (stejné jako seed demo účtu: seed/nalezy.json + ilustrace),
// ať po přihlášení nevidí prázdnou sbírku. Fotky se nahrají pod jeho id jako jeho vlastní.
// Data jsou relativní k dnešku (days_ago), takže sbírka nikdy nevypadá zastarale.

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

/** Založí uživateli ukázkové nálezy, pokud ještě žádné nedostal a nemá vlastní. Idempotentní, chyby vyhazuje. */
async function seedDemoData(userId: string) {
  await db().transaction(async (tx) => {
    // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
    const marked = await tx.insert(demoSeeded).values({ userId }).onConflictDoNothing().returning();
    if (!marked.length) return;
    const [own] = await tx.select({ id: observations.id }).from(observations).where(eq(observations.userId, userId)).limit(1);
    if (own) return;

    for (const f of finds) {
      const key = `${userId}/seed-${f.file}`;
      await putObject(key, await readFile(path.join(process.cwd(), "seed", f.file)), "image/jpeg");
      await tx.insert(observations).values({
        userId,
        storagePath: key,
        group: f.group as Group,
        nameCs: f.name_cs,
        nameLat: f.name_lat,
        confidence: f.confidence as Confidence,
        alternatives: f.alternatives as Alternative[],
        description: f.description,
        observedAt: daysAgo(f.days_ago),
        place: f.place,
        note: f.note,
      });
    }
  });
}

/** Jako seedDemoData, ale chybu jen zaloguje: appka funguje i bez ukázkových nálezů. */
export async function ensureDemoData(userId: string) {
  try {
    await seedDemoData(userId);
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error);
  }
}

/** Id existujících demo účtů (uživatelé žijí v neon_auth, viz scripts/seed.mjs). */
async function demoUserIds(): Promise<string[]> {
  const emails = DEMO_ACCOUNTS.map((a) => a.email);
  const { rows } = await db().execute<{ id: string }>(
    sql`SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) IN (${sql.join(
      emails.map((e) => sql`${e}`),
      sql`, `,
    )})`,
  );
  return rows.map((r) => r.id);
}

/**
 * Přegenerování dema: všem demo účtům smaže nálezy, jejich fotky a měsíční počítadlo určení
 * a nahraje výchozí ukázkovou sadu s daty relativně k dnešku. Denní strop AI (ai_usage) a zpětná
 * vazba zůstávají. Demo účet, který ještě neexistuje, se založí sám při „Vyzkoušet jako …“.
 * Vrací počet přegenerovaných účtů.
 */
export async function resetDemoData(): Promise<number> {
  const userIds = await demoUserIds();
  if (!userIds.length) return 0;

  await db().transaction(async (tx) => {
    await tx.delete(observations).where(inArray(observations.userId, userIds));
    await tx.delete(demoSeeded).where(inArray(demoSeeded.userId, userIds));
    await tx.delete(identificationUsage).where(inArray(identificationUsage.userId, userIds));
  });
  for (const userId of userIds) {
    // Fotky z ukázek a testování; kdyby úložiště mazání nezvládlo, nálezy jsou stejně pryč.
    await deletePrefix(`${userId}/`).catch((error) => console.error("Fotky demo účtu se nepodařilo smazat", error));
    await seedDemoData(userId);
  }
  return userIds.length;
}
