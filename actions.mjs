import { randomUUID } from "node:crypto";
import { waiting, occupied } from "./lib/matchmaking.js";
import { skillLevels } from "./lib/skill-levels.js";
import { nameKey, namesakes, labelNamesakes, playerName } from "./lib/player-identity.js";
const check = (ok, text) => {
  if (!ok) throw new Error(text);
};
const field = (v, label) => {
  check(
    typeof v === "string" && v.trim().length > 0 && v.trim().length <= 100,
    "Enter a valid " + label + "."
  );
  return v.trim();
};
function readSkillLevel(value) {
  if (value == null || value === "") return null;
  check(skillLevels.includes(value), "Choose a valid skill level.");
  return value;
}
function fresh(id, category, now) {
  return { id, category, games: 0, since: now, break: false };
}
export function apply(db, a, now = Date.now()) {
  const s = db.session,
    person = (id) => db.directory.find((p) => p.id === id);
  function profileFields(previous) {
    const name = field(a.name, "player name");
    const nick = String(a.nick || "").trim().slice(0, 50);
    const unchanged = previous && nameKey(name) === nameKey(previous.name) &&
      nameKey(nick) === nameKey(previous.nick);
    if (!unchanged) {
      const matches = namesakes(db.directory, name, previous?.id);
      if (matches.length) {
        check(nick && matches.every((other) => nameKey(other.nick) !== nameKey(nick)),
          "This name is already in the directory. Select the existing player or enter a distinct nickname for a different person.");
      }
    }
    return { name, nick, member: !!a.member };
  }
  const createMember = () => {
    const p = {
      id: randomUUID(),
      ...profileFields(),
      skillLevel: readSkillLevel(a.skillLevel),
      attended: 0,
      total: 0,
    };
    db.directory.push(p);
    return p;
  };
  if (a.type === "member") {
    if (a.id) {
      const p = person(a.id);
      check(p, "Player was removed.");
      Object.assign(p, {
        ...profileFields(p),
        ...(Object.hasOwn(a, "skillLevel") && { skillLevel: readSkillLevel(a.skillLevel) }),
      });
    } else createMember();
    return;
  }
  if (a.type === "deleteMember") {
    check(
      !s?.players.some((p) => p.id === a.id),
      "Remove this player from the session first."
    );
    db.directory = db.directory.filter((p) => p.id !== a.id);
    return;
  }
  if (a.type === "create") {
    if (s && a.replace === true) apply(db, { type: "end" }, now);
    check(!db.session, "End the active session before starting another.");
    const ids = [...new Set(a.ids)];
    check(
      ids.every((id) => person(id)),
      "A selected player is unavailable."
    );
    check(
      Number.isInteger(a.count) && a.count >= 1 && a.count <= 16,
      "Choose between 1 and 16 courts."
    );
    check(
      Number.isFinite(a.start) &&
        (!a.end || (Number.isFinite(a.end) && a.end > a.start)),
      "Check the session times."
    );
    db.session = {
      id: randomUUID(),
      name: field(a.name, "session name"),
      venue: field(a.venue, "venue name"),
      start: a.start,
      end: a.end || null,
      players: ids.map((id) => fresh(id, "Initial", now)),
      completed: 0,
      override: [],
      courts: Array.from({ length: a.count }, (_, i) => ({
        number: i + 1,
        ids: [],
        start: null,
      })),
      activity: [{ time: now, text: "Session started" }],
    };
    ids.forEach((id) => person(id).attended++);
    return;
  }
  check(s, "There is no active session.");
  const event = (text) => s.activity.unshift({ time: now, text });
  const court = s.courts.find((c) => c.number === a.court);
  if (a.type === "assign" || a.type === "lineup") {
    const avail = new Set(waiting(s).map((p) => p.id));
    check(
      Array.isArray(a.ids) &&
        a.ids.length === 4 &&
        new Set(a.ids).size === 4 &&
        a.ids.every((id) => avail.has(id)),
      "Choose four available players."
    );
    if (a.type === "lineup") {
      s.override = a.ids;
      return;
    }
    check(court && !court.ids.length, "This court is in play.");
    court.ids = a.ids;
    court.start = now;
    s.override = [];
    event(
      "Court " + String(court.number).padStart(2, "0") + " started a new match"
    );
    return;
  }
  if (a.type === "finish") {
    check(
      court?.ids.length === 4 && [0, 1].includes(a.winner),
      "Choose the winning team."
    );
    if (a.scores) {
      check(
        a.scores.length === 2 &&
          a.scores.every((v) => Number.isInteger(v) && v >= 0 && v <= 99) &&
          a.scores[a.winner] > a.scores[1 - a.winner],
        "The winner must have the higher score."
      );
    }
    court.ids.forEach((id, i) => {
      const p = s.players.find((p) => p.id === id);
      p.games++;
      p.since = now;
      p.category = Math.floor(i / 2) === a.winner ? "Winners" : "Losers";
      person(id).total++;
    });
    s.completed++;
    event(
      "Court " +
        String(court.number).padStart(2, "0") +
        " · Team " +
        "AB"[a.winner] +
        " won" +
        (a.scores ? " (" + a.scores.join("–") + ")" : "")
    );
    court.ids = [];
    court.start = null;
    return;
  }
  if (a.type === "join") {
    const p = a.id ? person(a.id) : createMember();
    check(
      p && !s.players.some((q) => q.id === p.id),
      "This player is already in the session."
    );
    const previous = s.departed?.find((q) => q.id === p.id);
    if (previous) {
      s.departed = s.departed.filter((q) => q.id !== p.id);
      s.players.push({
        ...previous,
        since: now,
        break: false,
        category: previous.games ? previous.category : "Priority",
      });
    } else {
      s.players.push(fresh(p.id, "Priority", now));
      p.attended++;
    }
    event(playerName(labelNamesakes(namesakes(db.directory, p.name)).find((person) => person.id === p.id)) + " joined the queue");
    return;
  }
  if (["break", "resume", "remove"].includes(a.type)) {
    const ids = new Set(a.ids);
    check(
      ids.size &&
        [...ids].every(
          (id) => s.players.some((p) => p.id === id) && !occupied(s).has(id)
        ),
      "Select available session players."
    );
    if (a.type === "remove") {
      s.departed = [
        ...(s.departed || []),
        ...s.players.filter((p) => ids.has(p.id)),
      ];
      s.players = s.players.filter((p) => !ids.has(p.id));
    } else
      s.players
        .filter((p) => ids.has(p.id))
        .forEach((p) => {
          p.break = a.type === "break";
          if (!p.break) p.since = now;
        });
    s.override = [];
    return;
  }
  if (a.type === "reorder") {
    const from = s.players.findIndex((p) => p.id === a.id),
      to = s.players.findIndex((p) => p.id === a.target);
    check(
      from >= 0 &&
        to >= 0 &&
        waiting(s).some((p) => p.id === a.id) &&
        waiting(s).some((p) => p.id === a.target) &&
        s.players[from].category === s.players[to].category,
      "Reorder within the same queue category."
    );
    s.players.splice(to, 0, s.players.splice(from, 1)[0]);
    return;
  }
  if (a.type === "settings") {
    s.name = field(a.name, "session name");
    s.venue = field(a.venue, "venue name");
    return;
  }
  if (a.type === "end") {
    db.history.unshift({
      id: s.id,
      name: s.name,
      venue: s.venue,
      date: s.start,
      duration: Math.max(0, now - s.start),
      attendance: s.players.length + (s.departed?.length || 0),
      matches: s.completed,
    });
    db.session = null;
    return;
  }
  throw new Error("Unknown session action.");
}
