import test from "node:test";
import assert from "node:assert/strict";
import { matchingPlayers } from "../lib/player-search.js";

test("Unrated finds legacy and cleared levels in the player directory", () => {
  const players = [
    { name: "Sam" },
    { name: "Lou", skillLevel: null },
    { name: "Jo", skillLevel: "" },
    { name: "Kim", nick: "Ace", skillLevel: "Intermediate" },
  ];
  assert.deepEqual(matchingPlayers(players, " uNrAtEd "), players.slice(0, 3));
  assert.deepEqual(matchingPlayers(players, "intermediate"), [players[3]]);
  assert.deepEqual(matchingPlayers(players, "Ace"), [players[3]]);
  assert.deepEqual(matchingPlayers(players, ""), players);
});
