import { boolean, date, integer, jsonb, pgTable, pgView, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Alternative, Confidence, Group } from "./groups.ts";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const observations = pgTable("observations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  storagePath: text("storage_path").notNull(),
  group: text("group").$type<Group>().notNull(),
  nameCs: text("name_cs").notNull(),
  nameLat: text("name_lat").notNull().default(""),
  confidence: text("confidence").$type<Confidence>().notNull().default("stredni"),
  alternatives: jsonb("alternatives").$type<Alternative[]>().notNull().default([]),
  description: text("description").notNull().default(""),
  observedAt: date("observed_at").notNull(),
  place: text("place").notNull().default(""),
  note: text("note").notNull().default(""),
  manuallyCorrected: boolean("manually_corrected").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const species = pgView("species", {
  userId: text("user_id").notNull(),
  nameCs: text("name_cs").notNull(),
  nameLat: text("name_lat").notNull(),
  group: text("group").$type<Group>().notNull(),
  finds: integer("finds").notNull(),
  firstSeen: date("first_seen").notNull(),
  lastSeen: date("last_seen").notNull(),
  storagePath: text("storage_path").notNull(),
}).existing();

export const identificationUsage = pgTable(
  "identification_usage",
  {
    userId: text("user_id").notNull(),
    month: text("month").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.month] })],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: text("user_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

/** Uživatel už dostal ukázkové nálezy (lib/demo-data.ts). */
export const demoSeeded = pgTable("demo_seeded", {
  userId: text("user_id").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true }).notNull().defaultNow(),
});
