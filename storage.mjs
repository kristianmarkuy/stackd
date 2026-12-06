import { labelNamesakes, playerName } from "./lib/player-identity.js";
import postgresClient from "@stackd/postgres-client";
import { postgresUrl } from "./lib/postgres-url.mjs";
import { PrismaClient } from "@prisma/client";
import { execFile } from "node:child_process";
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";
import { seed } from "./seed.mjs";
import { apply } from "./actions.mjs";

const run = promisify(execFile);
const projectRequire = createRequire(path.join(process.cwd(), "package.json"));
const schema = path.join(process.cwd(), "prisma", "sqlite", "schema.prisma");
const baseline = "20261126000000_initial";

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function transaction(db, work) {
  return db.$transaction(async (tx) => {
    if (db.lockClub) await db.lockClub(tx);
    return work(tx);
  }, { maxWait: 10_000, timeout: 10_000 });
}

async function migrate(db, databaseUrl) {
  const manifest = projectRequire.resolve("prisma/package.json");
  const cli = path.resolve(
    path.dirname(manifest),
    projectRequire(manifest).bin.prisma
  );
  const migrateCli = (...args) =>
    run(process.execPath, [cli, "migrate", ...args, "--schema", schema], {
      env: {
        ...process.env,
        SQLITE_DATABASE_URL: databaseUrl,
        PRISMA_HIDE_UPDATE_MESSAGE: "1",
      },
    });
  const tables =
    await db.$queryRaw`SELECT name FROM sqlite_master WHERE type='table'`;
  const names = new Set(tables.map((table) => table.name));
  if (names.has("_prisma_migrations")) {
    const applied =
      await db.$queryRaw`SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
    const completed = new Set(applied.map((row) => row.migration_name));
    const migrations = readdirSync(
      path.join(path.dirname(schema), "migrations"),
      { withFileTypes: true }
    ).filter((entry) => entry.isDirectory());
    if (migrations.every((entry) => completed.has(entry.name))) return;
  }
  // Prisma Migrate opens its own connection and needs exclusive access to switch a WAL database's journal mode.
  await db.$disconnect();
  if (names.has("club_state") && !names.has("_prisma_migrations")) {
    // The pre-Prisma server already created every object in the initial migration.
    await migrateCli("resolve", "--applied", baseline);
  }
  await migrateCli("deploy");
}

export async function openPostgresClub(uri) {
  const db = new postgresClient.PrismaClient({ datasourceUrl: postgresUrl(uri, "DATABASE_URL") }).$extends({
    client: {
      async lockClub(tx) {
        // Serialize state changes and first-organizer setup across app processes.
        await tx.$queryRaw`SELECT id FROM stackd.club_state WHERE id = 1 FOR UPDATE`;
      },
    },
  });
  try {
    // ON CONFLICT handles simultaneous first starts without overwriting a live session.
    await db.$executeRaw`INSERT INTO stackd.club_state (id, revision, "current")
      VALUES (1, 1, ${JSON.stringify(seed())}) ON CONFLICT (id) DO NOTHING`;
    return db;
  } catch (error) {
    await db.$disconnect();
    throw error;
  }
}

export async function openClub(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const filename = path.resolve(dir, "club.sqlite");
  closeSync(openSync(filename, "a", 0o600));
  chmodSync(filename, 0o600);
  const databaseUrl = "file:" + filename;
  const db = new PrismaClient({
    datasourceUrl: databaseUrl + "?connection_limit=1",
  });
  try {
    await migrate(db, databaseUrl);
    await db.$queryRaw`PRAGMA journal_mode = WAL`;
    await db.$queryRaw`PRAGMA busy_timeout = 5000`;
    await transaction(db, async (tx) => {
      if (
        await tx.clubState.findUnique({
          where: { id: 1 },
          select: { id: true },
        })
      )
        return;
      const legacy = path.join(dir, "club.json");
      const state = existsSync(legacy)
        ? JSON.parse(readFileSync(legacy, "utf8"))
        : { revision: 1, current: seed(), undo: null };
      if (
        !Number.isSafeInteger(state.revision) ||
        !Array.isArray(state.current?.directory) ||
        !Array.isArray(state.current?.history)
      ) {
        throw new Error("The existing club file could not be imported.");
      }
      await tx.clubState.create({
        data: {
          id: 1,
          revision: BigInt(state.revision),
          current: JSON.stringify(state.current),
          undo: state.undo ? JSON.stringify(state.undo) : null,
        },
      });
    });
    return db;
  } catch (error) {
    await db.$disconnect();
    throw error;
  }
}

export async function readState(db) {
  // Board polling only needs to know whether a previous snapshot exists.
  const [row] = db.lockClub
    ? await db.$queryRaw`SELECT revision, "current", undo IS NOT NULL AS can_undo FROM stackd.club_state WHERE id=1`
    : await db.$queryRaw`SELECT revision, "current", undo IS NOT NULL AS can_undo FROM club_state WHERE id=1`;
  const state = JSON.parse(row.current);
  return {
    ...state,
    directory: labelNamesakes(state.directory),
    revision: Number(row.revision),
    canUndo: Boolean(row.can_undo),
  };
}

export async function saveAction(db, action, accountId, now = Date.now()) {
  await transaction(db, async (tx) => {
    const row = await tx.clubState.findUniqueOrThrow({ where: { id: 1 } });
    if (action.revision !== Number(row.revision))
      throw new RequestError(
        409,
        "The session changed. Review the refreshed lineup and try again."
      );
    const revision = row.revision + 1n;
    if (action.type === "undo") {
      if (!row.undo) throw new RequestError(400, "There is no action to undo.");
      await tx.match.deleteMany({ where: { revision: row.revision } });
      await tx.clubState.update({
        where: { id: 1 },
        data: { current: row.undo, undo: null, revision },
      });
      return;
    }
    const current = JSON.parse(row.current);
    const session = current.session;
    const court =
      action.type === "finish" &&
      session?.courts.find((c) => c.number === action.court);
    const started = court?.start;
    const roster = court && new Map(labelNamesakes(current.directory).map((person) => [person.id, person]));
    const players = court
      ? court.ids.map((id) => ({
          id,
          name: playerName(roster.get(id)),
        }))
      : [];
    try {
      apply(current, action, now);
    } catch (error) {
      throw new RequestError(400, error.message);
    }
    if (court) {
      await tx.match.create({
        data: {
          revision,
          sessionId: session.id,
          court: court.number,
          started: BigInt(started),
          finished: BigInt(now),
          winner: action.winner,
          scoreA: action.scores?.[0] ?? null,
          scoreB: action.scores?.[1] ?? null,
          players: JSON.stringify(players),
          recordedBy: accountId,
        },
      });
    }
    await tx.clubState.update({
      where: { id: 1 },
      data: { revision, undo: row.current, current: JSON.stringify(current) },
    });
  });
}

export async function matchHistory(db, sessionId, before) {
  const rows = await db.match.findMany({
    where: { sessionId, revision: { lt: BigInt(before) } },
    orderBy: { revision: "desc" },
    take: 51,
    select: {
      revision: true,
      court: true,
      started: true,
      finished: true,
      winner: true,
      scoreA: true,
      scoreB: true,
      players: true,
      recorder: { select: { name: true } },
    },
  });
  return {
    matches: rows.slice(0, 50).map((row) => ({
      revision: Number(row.revision),
      court: row.court,
      started: Number(row.started),
      finished: Number(row.finished),
      winner: row.winner,
      score_a: row.scoreA,
      score_b: row.scoreB,
      players: JSON.parse(row.players),
      recorder: row.recorder.name,
    })),
    next: rows.length > 50 ? Number(rows[49].revision) : null,
  };
}
