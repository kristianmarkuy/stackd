import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../seed.mjs";
import { apply } from "../actions.mjs";
import { waiting, recommend, lineup } from "../lib/matchmaking.js";
const now = 100000000;
test("latecomers get first play and lowest-game players fill remaining positions", () => {
  const db = seed(now),
    ids = recommend(db.session);
  assert.deepEqual(new Set(ids), new Set(["p8", "p9", "p18", "p19"]));
  assert.ok(ids.slice(0, 2).every((id) => ["p8", "p9"].includes(id)));
});
test("same-result groups sort by games and then by time waiting", () => {
  const s = seed(now).session;
  s.players = waiting(s).filter((p) =>
    ["Winners", "Losers"].includes(p.category)
  );
  s.players[0].games = 1;
  const ids = recommend(s);
  assert.deepEqual(ids, ["p10", "p11", "p13", "p12"]);
  s.players = s.players.slice(0, 2).concat(s.players.slice(4, 6));
  assert.equal(recommend(s).length, 4);
});
test("manual lineup survives refresh and courts reject double assignment", () => {
  const db = seed(now),
    ids = recommend(db.session).reverse();
  apply(db, { type: "lineup", ids });
  assert.deepEqual(lineup(db.session), ids);
  apply(db, { type: "finish", court: 1, winner: 1, scores: [7, 11] }, now);
  assert.equal(db.session.completed, 13);
  assert.equal(db.session.players[2].category, "Winners");
  assert.equal(db.session.players[0].category, "Losers");
  apply(db, { type: "assign", court: 1, ids }, now);
  assert.ok(waiting(db.session).every((p) => !ids.includes(p.id)));
  assert.throws(() => apply(db, { type: "assign", court: 2, ids }));
  apply(db, { type: "finish", court: 1, winner: 0 }, now);
  for (const id of ids) {
    const p = db.session.players.find((p) => p.id === id);
    assert.notEqual(p.category, "Priority");
    assert.equal(p.games, 1);
  }
});
test("players on break cannot enter a recommendation or manual assignment", () => {
  const db = seed(now);
  apply(db, { type: "break", ids: ["p9"] });
  assert.ok(!recommend(db.session).includes("p9"));
  assert.throws(() =>
    apply(db, { type: "lineup", ids: ["p9", "p8", "p18", "p19"] })
  );
  apply(db, { type: "resume", ids: ["p9"] });
  assert.ok(recommend(db.session).includes("p9"));
});
test("new session records history and initializes empty courts", () => {
  const db = seed(now);
  apply(
    db,
    {
      type: "create",
      replace: true,
      ids: ["p0"],
      count: 2,
      name: "Doubles",
      venue: "North",
      start: now,
    },
    now
  );
  assert.equal(db.history[0].name, "Evening Open Play");
  assert.equal(db.session.courts.length, 2);
  assert.equal(db.session.players[0].category, "Initial");
  assert.deepEqual(recommend(db.session), []);
});
test("returning players retain their completed games and attendance", () => {
  const db = seed(now),
    p = db.directory.find((p) => p.id === "p10"),
    attended = p.attended;
  apply(db, { type: "remove", ids: ["p10"] });
  apply(db, { type: "join", id: "p10" }, now + 5000);
  assert.equal(
    db.session.players.find((p) => p.id === "p10").category,
    "Winners"
  );
  assert.equal(p.attended, attended);
  apply(db, { type: "remove", ids: ["p10"] });
  apply(db, { type: "end" }, now + 10000);
  assert.equal(db.history[0].attendance, 20);
});

test("optional skill tags persist across edits and preserve latecomer priority", () => {
  const db = seed(now);
  const profile = { type: "member", name: "Sam", member: true };
  apply(db, { ...profile, skillLevel: "Intermediate" });
  const sam = db.directory.at(-1);
  apply(db, { ...profile, id: sam.id, name: "Sam R." });
  assert.equal(sam.skillLevel, "Intermediate");
  apply(db, { ...profile, id: sam.id, skillLevel: "" });
  assert.equal(sam.skillLevel, null);

  const guest = { type: "join", name: "Guest", skillLevel: "Beginner" };
  assert.throws(() => apply(db, { ...guest, skillLevel: "Other" }), /valid skill level/);
  assert.ok(!db.directory.some((person) => person.name === guest.name));
  apply(db, guest, now);
  const person = db.directory.at(-1);
  assert.equal(person.skillLevel, "Beginner");
  assert.equal(db.session.players.find((player) => player.id === person.id).category, "Priority");
});
