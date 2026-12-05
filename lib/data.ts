import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "./db";
import type { Group } from "./groups.ts";
import { observations, species } from "./schema";

// Čtení dat; každý dotaz je omezený na přihlášeného uživatele.

/** Druhy ve sbírce, volitelně podle skupiny a hledání (bez diakritiky, česky i latinsky). */
export function listSpecies(userId: string, filter: { group?: Group; q?: string }) {
  const q = filter.q?.trim();
  return db()
    .select()
    .from(species)
    .where(
      and(
        eq(species.userId, userId),
        filter.group ? eq(species.group, filter.group) : undefined,
        q
          ? sql`(unaccent(${species.nameCs}) ILIKE unaccent(${`%${q}%`}) OR unaccent(${species.nameLat}) ILIKE unaccent(${`%${q}%`}))`
          : undefined,
      ),
    )
    .orderBy(desc(species.lastSeen), asc(species.nameCs));
}

/** Počet unikátních druhů po skupinách. */
export async function speciesPerGroup(userId: string) {
  const rows = await db()
    .select({ group: species.group, count: sql<number>`count(*)::int` })
    .from(species)
    .where(eq(species.userId, userId))
    .groupBy(species.group);
  return Object.fromEntries(rows.map((r) => [r.group, r.count])) as Partial<Record<Group, number>>;
}

export function speciesNames(userId: string) {
  return db()
    .select({ nameCs: species.nameCs, nameLat: species.nameLat })
    .from(species)
    .where(eq(species.userId, userId))
    .orderBy(asc(species.nameCs));
}

/** Moje nálezy jednoho druhu (timeline, nejnovější nahoře). */
export function findsOfSpecies(userId: string, nameCs: string) {
  return db()
    .select()
    .from(observations)
    .where(and(eq(observations.userId, userId), eq(observations.nameCs, nameCs)))
    .orderBy(desc(observations.observedAt), desc(observations.createdAt));
}

export async function getObservation(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [row] = await db()
    .select()
    .from(observations)
    .where(and(eq(observations.id, id), eq(observations.userId, userId)));
  return row ?? null;
}

export function recentFinds(userId: string, limit = 6) {
  return db()
    .select()
    .from(observations)
    .where(eq(observations.userId, userId))
    .orderBy(desc(observations.observedAt), desc(observations.createdAt))
    .limit(limit);
}

/** Všechny nálezy (jen pole potřebná pro statistiky). */
export function allFinds(userId: string) {
  return db()
    .select({ nameCs: observations.nameCs, group: observations.group, observedAt: observations.observedAt })
    .from(observations)
    .where(eq(observations.userId, userId));
}
