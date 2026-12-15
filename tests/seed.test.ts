import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Výchozí sada demo dat (seed/nalezy.json) se nahrává při „Přegenerovat demo data“: žádné testovací zbytky.
const finds = JSON.parse(readFileSync(new URL("../seed/nalezy.json", import.meta.url), "utf8")) as Record<string, unknown>[];

test("výchozí demo data neobsahují testovací zbytky", () => {
  assert.ok(finds.length >= 5);
  for (const f of finds) {
    const text = [f.name_cs, f.name_lat, f.place, f.note, f.description].join(" ");
    assert.doesNotMatch(text, /\b(test|e2e|lorem|ipsum|asdf|foo|todo)\b/i, String(f.name_cs));
    assert.doesNotMatch(text, /[a-z0-9]{16,}/i, String(f.name_cs)); // náhodné řetězce
  }
});

test("data nálezů jsou relativní k dnešku a soubory existují", () => {
  for (const f of finds) {
    assert.ok(Number.isInteger(f.days_ago) && (f.days_ago as number) >= 0 && (f.days_ago as number) < 365, String(f.name_cs));
    assert.ok(readFileSync(new URL(`../seed/${f.file}`, import.meta.url)).length > 0);
  }
});
