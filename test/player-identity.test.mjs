import test from "node:test";
import assert from "node:assert/strict";
import { apply } from "../actions.mjs";
import { labelNamesakes, playerName } from "../lib/player-identity.js";
import { seed } from "../seed.mjs";

test("manual check-in reuses an ID and requires a distinct nickname for a namesake", () => {
  const db = seed();
  const original = db.directory.at(-1);
  const name = "  " + original.name.toUpperCase().replace(" ", "   ") + " ";
  const total = db.directory.length;
  for (const type of ["member", "join"]) {
    assert.throws(() => apply(db, { type, name }), /distinct nickname/);
    assert.throws(() => apply(db, { type, name, nick: original.nick.toUpperCase() }), /distinct nickname/);
  }
  apply(db, { type: "join", id: original.id });
  assert.throws(() => apply(db, { type: "join", id: original.id }), /already/);
  assert.equal(db.directory.length, total);

  apply(db, { type: "join", name, nick: "Ace" });
  const second = db.directory.at(-1);
  assert.notEqual(second.id, original.id);
  assert.equal(db.session.players.filter((p) => [original.id, second.id].includes(p.id)).length, 2);
  assert.throws(() => apply(db, { type: "member", id: second.id, name, nick: original.nick }), /distinct nickname/);
  const entries = labelNamesakes([original, second]);
  assert.ok(playerName(entries[0]).endsWith("(" + original.nick + ")"));
  assert.ok(playerName(entries[1]).endsWith("(Ace)"));
});

test("legacy namesakes with identical nicknames stay individually identifiable and editable", () => {
  const db = seed();
  db.directory = [
    { id: "abcdef-1", name: "Sam Lee", nick: "Sam" },
    { id: "abcdef-2", name: "Sam Lee", nick: "Sam" },
  ];
  apply(db, { type: "member", id: "abcdef-1", name: "Sam Lee", nick: "Sam", skillLevel: "Beginner" });
  assert.deepEqual(labelNamesakes(db.directory).map(playerName), ["Sam Lee #abcdef-1", "Sam Lee #abcdef-2"]);
  assert.equal(db.directory[0].skillLevel, "Beginner");
});
