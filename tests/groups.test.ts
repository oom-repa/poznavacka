import assert from "node:assert/strict";
import { test } from "node:test";
import { MUSHROOM_WARNING, monthlyCounts, speciesOfMonth, withSafety, type Identification } from "../lib/groups.ts";

const base: Identification = {
  group: "ptak",
  name_cs: "Sýkora koňadra",
  name_lat: "Parus major",
  confidence: "vysoka",
  alternatives: [],
  description: "",
  warning: "",
};

test("u houby je varování vždy, i když ho AI vynechá", () => {
  assert.equal(withSafety({ ...base, group: "houba", warning: "" }).warning, MUSHROOM_WARNING);
  assert.equal(withSafety(base).warning, "");
});

test("nanejvýš 3 alternativy", () => {
  const alt = { name_cs: "x", name_lat: "y", difference: "z" };
  assert.equal(withSafety({ ...base, alternatives: [alt, alt, alt, alt] }).alternatives.length, 3);
});

test("nálezy po měsících za posledních 12 měsíců", () => {
  const rows = monthlyCounts(["2026-12-01", "2026-12-04", "2026-01-10", "2025-12-31"], new Date(2026, 11, 5));
  assert.equal(rows.length, 12);
  assert.deepEqual(rows.at(-1), { month: "2026-12", count: 2 });
  assert.deepEqual(rows[0], { month: "2026-01", count: 1 });
});

test("druh měsíce = nejčastější druh v měsíci", () => {
  const finds = [
    { nameCs: "Kos černý", observedAt: "2026-12-01" },
    { nameCs: "Sýkora koňadra", observedAt: "2026-12-02" },
    { nameCs: "Sýkora koňadra", observedAt: "2026-12-03" },
    { nameCs: "Kos černý", observedAt: "2026-11-03" },
  ];
  assert.deepEqual(speciesOfMonth(finds, "2026-12"), { nameCs: "Sýkora koňadra", count: 2 });
  assert.equal(speciesOfMonth(finds, "2026-10"), null);
});
