import assert from "node:assert/strict";
import test from "node:test";
import { isDraftRequest } from "../server/draftRequest.ts";

test("draft validation enforces roster limits, unique champions and prior locks", () => {
  const draft = {
    blueTeamId: "a", redTeamId: "b", gameNumber: 2, fearlessLocked: ["Vi"],
    blueBans: ["Ahri"], redBans: [], bluePicks: [], redPicks: [],
    activeTurnSide: "red", activeTurnType: "ban",
  };
  assert.ok(isDraftRequest(draft));
  for (const invalid of [null, {}, { redTeamId: "a" }, { gameNumber: 1 },
    { blueBans: [null] }, { redBans: ["ahri"] }, { bluePicks: ["Vi"] },
    { redBans: "Ashe" }, { activeTurnType: "skip" },
    { bluePicks: ["A", "B", "C", "D", "E", "F"] }]) {
    assert.equal(isDraftRequest(invalid && Object.keys(invalid).length ? { ...draft, ...invalid } : invalid), false);
  }
});
