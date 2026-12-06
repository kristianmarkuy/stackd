import { spawnSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
import { postgresUrl } from "../lib/postgres-url.mjs";

const command = process.argv[2];
if (!["deploy", "status"].includes(command)) throw new Error("Choose deploy or status.");
const require = createRequire(import.meta.url);
const manifest = require.resolve("prisma/package.json");
const cli = path.resolve(path.dirname(manifest), require(manifest).bin.prisma);
const result = spawnSync(process.execPath, [cli, "migrate", command, "--schema", "prisma/schema.prisma"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: postgresUrl(process.env.DATABASE_URL, "DATABASE_URL"), DIRECT_URL: postgresUrl(process.env.DIRECT_URL, "DIRECT_URL") },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
