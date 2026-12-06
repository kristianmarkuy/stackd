import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import test from "node:test";
import handle from "../pages/api/[...endpoint].js";
import { openClub } from "../storage.mjs";
import { addAccount } from "../auth.mjs";

async function request(endpoint, body, origin = "https://club.example") {
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  req.method = body ? "POST" : "GET";
  req.url = "/api/" + endpoint;
  req.socket = { remoteAddress: "192.0.2.1" };
  req.headers = { host: "club.example", origin, "content-type": "application/json", "x-forwarded-proto": "https" };
  const response = { headers: {}, setHeader(k, v) { this.headers[k] = v; },
    writeHead(status) { this.status = status; }, end(data) { this.data = JSON.parse(data); } };
  await handle(req, response);
  return response;
}

test("Vercel serves staff sign-in behind HTTPS termination and issues a secure cookie", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "stackd-vercel-"));
  const db = await openClub(dir);
  const connection = Symbol.for("stackd.prisma");
  globalThis[connection] = Promise.resolve(db);
  const originalVercel = process.env.VERCEL;
  t.after(async () => {
    delete globalThis[connection];
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
    await db.$disconnect();
    await rm(dir, { recursive: true, force: true });
  });
  delete process.env.VERCEL;
  assert.equal((await request("state")).status, 403);
  process.env.VERCEL = "1";
  const access = await request("state");
  assert.equal(access.status, 401);
  assert.equal(access.data.setupAvailable, false);
  const staff = { name: "Official", username: "official", password: "local-test-password" };
  await addAccount(db, staff, true);
  assert.equal((await request("login", staff, "https://other.example")).status, 403);
  const login = await request("login", staff);
  assert.equal(login.status, 200);
  assert.match(login.headers["Set-Cookie"], /; Secure/);
});
