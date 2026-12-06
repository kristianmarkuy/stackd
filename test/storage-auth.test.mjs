import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tmpdir } from "node:os";
import path from "node:path";
import { seed } from "../seed.mjs";
import { openClub, readState, saveAction, matchHistory } from "../storage.mjs";
import {
  addAccount,
  authenticate,
  currentUser,
  startLogin,
  endLogin,
} from "../auth.mjs";

async function fixture(t, legacy) {
  const dir = mkdtempSync(path.join(tmpdir(), "stackd-test-"));
  if (legacy)
    writeFileSync(path.join(dir, "club.json"), JSON.stringify(legacy));
  const sql = await openClub(dir);
  t.after(async () => {
    await sql.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  return { dir, sql };
}
const staff = {
  name: "Test Official",
  username: "referee",
  password: "test-fixture-password",
  role: "queue_master",
};
const matches = async (sql, id) =>
  (await matchHistory(sql, id, Number.MAX_SAFE_INTEGER)).matches;

test("legacy session and undo state import once, without fabricating results", async (t) => {
  const legacy = { revision: 39, current: seed(), undo: seed() };
  const { sql, dir } = await fixture(t, legacy);
  assert.deepEqual(await readState(sql), {
    ...legacy.current,
    revision: 39,
    canUndo: true,
  });
  assert.deepEqual(await matches(sql, legacy.current.session.id), []);
  await saveAction(sql, { type: "undo", revision: 39 }, 1);
  const again = await openClub(dir);
  try {
    assert.deepEqual(await readState(again), {
      ...legacy.undo,
      revision: 40,
      canUndo: false,
    });
  } finally {
    await again.$disconnect();
  }
});

test("first-account setup is single use and tokens expire and revoke independently", async (t) => {
  const { sql } = await fixture(t);
  const results = await Promise.allSettled([
    addAccount(sql, staff, true),
    addAccount(sql, staff, true),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.find((r) => r.status === "rejected").reason.status, 409);
  const id = await authenticate(
    sql,
    { ...staff, username: "REFEREE" },
    "local-test"
  );
  const login = await sql.account.findUniqueOrThrow({ where: { id } });
  assert.equal(login.role, "organizer");
  assert.notEqual(login.passwordHash, staff.password);
  await assert.rejects(
    authenticate(sql, { ...staff, password: "incorrect" }, "local-test"),
    { status: 401 }
  );
  const req = { socket: { encrypted: true }, headers: {} };
  const cookie = await startLogin(sql, req, id);
  assert.match(cookie, /HttpOnly; SameSite=Strict;.*; Secure/);
  req.headers.cookie = cookie.split(";")[0];
  assert.equal((await currentUser(sql, req)).id, id);
  await sql.login.updateMany({ data: { expires: 0n } });
  assert.ok(!(await currentUser(sql, req)));
  req.headers.cookie = (await startLogin(sql, req, id)).split(";")[0];
  await endLogin(sql, req);
  assert.ok(!(await currentUser(sql, req)));
});

test("result, score, roster, attribution, queue, and undo commit together", async (t) => {
  const { sql, dir } = await fixture(t);
  const account = await addAccount(sql, staff, true);
  const initial = await readState(sql);
  const action = {
    type: "finish",
    court: 1,
    winner: 0,
    scores: [11, 8],
    revision: initial.revision,
  };
  await assert.rejects(saveAction(sql, action, account + 99)); // foreign key prevents a partial result
  assert.deepEqual(await readState(sql), initial);
  await saveAction(sql, action, account);
  await assert.rejects(saveAction(sql, action, account), { status: 409 });
  let [m] = await matches(sql, initial.session.id);
  assert.equal(m.players.length, 4);
  assert.equal(m.players[0].name, "Maya Santos");
  assert.equal(m.winner, 0);
  assert.deepEqual([m.score_a, m.score_b], [11, 8]);
  assert.equal(m.recorder, staff.name);
  await saveAction(
    sql,
    { type: "undo", revision: initial.revision + 1 },
    account
  );
  assert.deepEqual(await matches(sql, initial.session.id), []);
  assert.deepEqual((await readState(sql)).session, initial.session);
  await saveAction(
    sql,
    { ...action, revision: initial.revision + 2, scores: null },
    account
  );
  await saveAction(
    sql,
    {
      type: "member",
      id: "p0",
      name: "Updated Name",
      revision: initial.revision + 3,
    },
    account
  );
  await saveAction(
    sql,
    { type: "end", revision: initial.revision + 4 },
    account
  );
  const restarted = await openClub(dir);
  try {
    assert.equal(
      (await readState(restarted)).history[0].id,
      initial.session.id
    );
    [m] = await matches(restarted, initial.session.id);
    assert.equal(m.players[0].name, "Maya Santos");
    assert.equal(m.score_a, null);
    assert.equal(m.court, 1);
    assert.ok(m.finished >= m.started);
  } finally {
    await restarted.$disconnect();
  }
});

test("existing SQLite users, tokens, snapshots and results survive baselining", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "stackd-old-sqlite-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const legacy = new PrismaClient({
    datasourceUrl: "file:" + path.join(dir, "club.sqlite"),
  });
  const state = seed();
  const revision = 3_000_000_000;
  const token = "c".repeat(64);
  const digest = createHash("sha256").update(token).digest("hex");
  try {
    await legacy.$queryRaw`PRAGMA journal_mode = WAL`;
    const migration = readFileSync(
      new URL(
        "../prisma/sqlite/migrations/20261126000000_initial/migration.sql",
        import.meta.url
      ),
      "utf8"
    );
    for (const statement of migration.split(";").filter((s) => s.trim())) {
      await legacy.$executeRawUnsafe(statement);
    }
    await legacy.$executeRaw`INSERT INTO club_state VALUES (1, ${revision}, ${JSON.stringify(
      state
    )}, ${JSON.stringify(state)})`;
    await legacy.$executeRaw`INSERT INTO accounts VALUES (42, 'LegacyOfficial', 'Legacy Official', 'queue_master', 'existing-salt', 'existing-hash')`;
    await legacy.$executeRaw`INSERT INTO logins VALUES (${digest}, 42, ${BigInt(
      Date.now() + 120_000
    )})`;
    await legacy.$executeRaw`INSERT INTO matches VALUES (${revision}, ${state.session.id}, 2, 1650000000000, 1650001000000, 1, 3, 11, '[]', 42)`;
  } finally {
    await legacy.$disconnect();
  }
  const db = await openClub(dir);
  t.after(() => db.$disconnect());
  const req = { headers: { cookie: "stackd_session=" + token } };
  assert.deepEqual(await currentUser(db, req), {
    id: 42,
    username: "LegacyOfficial",
    name: "Legacy Official",
    role: "queue_master",
  });
  await assert.rejects(
    addAccount(db, { ...staff, username: "legacyofficial" }, false),
    { status: 409 }
  );
  assert.deepEqual(await readState(db), { ...state, revision, canUndo: true });
  assert.deepEqual(await matches(db, state.session.id), [
    {
      revision,
      court: 2,
      started: 1650000000000,
      finished: 1650001000000,
      winner: 1,
      score_a: 3,
      score_b: 11,
      players: [],
      recorder: "Legacy Official",
    },
  ]);
});

test("concurrent actions from separate clients can consume a revision only once", async (t) => {
  const { sql, dir } = await fixture(t);
  const other = await openClub(dir);
  t.after(() => other.$disconnect());
  const initial = await readState(sql);
  const action = {
    type: "member",
    name: "Test player",
    revision: initial.revision,
  };
  const results = await Promise.allSettled([
    saveAction(sql, action, 1),
    saveAction(other, action, 1),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.find((r) => r.status === "rejected").reason.status, 409);
  const next = await readState(sql);
  assert.equal(next.revision, initial.revision + 1);
  assert.equal(next.directory.length, initial.directory.length + 1);
});
