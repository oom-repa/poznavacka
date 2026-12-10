import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracyByGroup, cleanReferrer, issueBody, issueTitle, topCorrections, type FeedbackRecord } from "../lib/feedback-logic.ts";

test("jedno určení se počítá jednou; oprava nebo palec dolů = špatně", () => {
  const rows = [
    { ref: "a", group: "ptak", rating: "up" as const, createdAt: "" },
    { ref: "b", group: "ptak", rating: "up" as const, createdAt: "" },
    { ref: "b", group: "ptak", rating: "down" as const, createdAt: "" }, // potvrdil, pak opravil
    { ref: "c", group: "houba", rating: "down" as const, createdAt: "" },
    { ref: "", group: "houba", rating: "up" as const, createdAt: "" }, // bez určení se nepočítá
  ];
  assert.deepEqual(accuracyByGroup(rows), [
    { group: "ptak", total: 2, correct: 1, share: 0.5 },
    { group: "houba", total: 1, correct: 0, share: 0 },
  ]);
});

test("nejčastější opravy navrženo → opraveno", () => {
  const top = topCorrections([
    { suggested: "Kos černý", corrected: "Drozd zpěvný" },
    { suggested: "kos černý", corrected: "drozd zpěvný" },
    { suggested: "Hřib smrkový", corrected: "Hřib dubový" },
    { suggested: "Sýkora", corrected: "Sýkora" },
  ]);
  assert.equal(top.length, 2);
  assert.deepEqual(top[0], { suggested: "Kos černý", corrected: "Drozd zpěvný", count: 2 });
});

test("odkaz ?od= se očistí pro cookie", () => {
  assert.equal(cleanReferrer(" jana;x\n "), "janax");
  assert.equal(cleanReferrer(null), "");
});

test("issue obsahuje typ, text a kontext", () => {
  const f: FeedbackRecord = {
    kind: "chyba", message: "Nejde uložit nález", who: "Jana", referrer: "jana", question: "", rating: null,
    group: "", suggested: "", corrected: "", photoAttached: false, pageUrl: "/urcit", appVersion: "abc1234",
    userEmail: "demo@poznavacka-demo.cz", userRole: "demo", userAgent: "Firefox", viewport: "390×844", consoleError: "TypeError: x",
  };
  assert.equal(issueTitle(f), "[Chyba] Nejde uložit nález");
  const body = issueBody(f);
  assert.match(body, /\| Stránka \| \/urcit \|/);
  assert.match(body, /TypeError: x/);
});
