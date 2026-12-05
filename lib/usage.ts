import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { monthKey } from "./groups.ts";
import { identificationUsage } from "./schema";

// Limit identifikací (volání AI) na uživatele a měsíc – kvůli nákladům.

export const monthlyLimit = () => Number(process.env.MONTHLY_LIMIT) || 50;

export async function usedThisMonth(userId: string) {
  const [row] = await db()
    .select({ count: identificationUsage.count })
    .from(identificationUsage)
    .where(and(eq(identificationUsage.userId, userId), eq(identificationUsage.month, monthKey(new Date()))));
  return row?.count ?? 0;
}

/** Atomicky započte jednu identifikaci; vrátí false, když je limit vyčerpaný. */
export async function takeIdentification(userId: string) {
  const { rows } = await db().execute(sql`
    INSERT INTO identification_usage (user_id, month, count) VALUES (${userId}, ${monthKey(new Date())}, 1)
    ON CONFLICT (user_id, month) DO UPDATE SET count = identification_usage.count + 1
    WHERE identification_usage.count < ${monthlyLimit()}
    RETURNING count`);
  return rows.length > 0;
}

/** Když identifikace selže, započtený pokus vrátíme. */
export async function returnIdentification(userId: string) {
  await db().execute(sql`
    UPDATE identification_usage SET count = greatest(count - 1, 0)
    WHERE user_id = ${userId} AND month = ${monthKey(new Date())}`);
}
