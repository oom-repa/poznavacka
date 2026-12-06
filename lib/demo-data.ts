import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import finds from "../seed/nalezy.json";
import { db } from "./db";
import type { Alternative, Confidence, Group } from "./groups";
import { demoSeeded, observations } from "./schema";
import { putObject } from "./storage";

// Ukázkové nálezy pro nového uživatele (stejné jako seed demo účtu: seed/nalezy.json + ilustrace),
// ať po přihlášení nevidí prázdnou sbírku. Fotky se nahrají pod jeho id jako jeho vlastní.

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

/** Založí uživateli ukázkové nálezy, pokud ještě žádné nedostal a nemá vlastní. Idempotentní. */
export async function ensureDemoData(userId: string) {
  try {
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, userId));
    if (done) return;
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
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}
