import { isHttps } from "./lib/request-transport.mjs";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { RequestError, transaction } from "./storage.mjs";

const derive = promisify(scrypt);
const ttl = 12 * 60 * 60 * 1000;
const digest = (token) => createHash("sha256").update(token).digest("hex");
const dummySalt = randomBytes(16).toString("hex");
const attempts = new Map();
const windowMs = 15 * 60 * 1000;
export function limitSignIn(address, now = Date.now()) {
  for (const [ip, entry] of attempts)
    if (entry.until <= now) attempts.delete(ip);
  const entry = attempts.get(address) || { count: 0, until: now + windowMs };
  if (entry.count >= 10)
    throw new RequestError(429, "Too many attempts. Try again in 15 minutes.");
  entry.count++;
  attempts.set(address, entry);
}
const key = (password, salt) =>
  derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
const usernameOf = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const validPassword = (value) =>
  typeof value === "string" &&
  Buffer.byteLength(value) <= 256 &&
  value.length > 0;
export const hasAccounts = async (db) =>
  Boolean(await db.account.findFirst({ select: { id: true } }));
export function cookieToken(req) {
  return /(?:^|;\s*)stackd_session=([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.cookie || ""
  )?.[1];
}
export async function currentUser(db, req) {
  const token = cookieToken(req);
  if (!token) return;
  const login = await db.login.findFirst({
    where: { tokenHash: digest(token), expires: { gt: BigInt(Date.now()) } },
    select: {
      account: { select: { id: true, name: true, username: true, role: true } },
    },
  });
  return login?.account;
}
export async function addAccount(db, body, first) {
  const username = usernameOf(body.username);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const role = first ? "organizer" : body.role;
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username))
    throw new RequestError(
      400,
      "Use a 3–40 character username with letters, numbers, dots, underscores or hyphens."
    );
  if (
    !name ||
    name.length > 100 ||
    !["organizer", "queue_master"].includes(role)
  )
    throw new RequestError(
      400,
      "Enter a display name and choose an account role."
    );
  if (!validPassword(body.password) || body.password.length < 12)
    throw new RequestError(
      400,
      "Use a password of at least 12 characters and at most 256 bytes."
    );
  const salt = randomBytes(16).toString("hex");
  const hash = await key(body.password, salt);
  return transaction(db, async (tx) => {
    if (first && (await hasAccounts(tx)))
      throw new RequestError(
        409,
        "Setup is complete. Sign in with your account."
      );
    try {
      const account = await tx.account.create({
        data: {
          username,
          name,
          role,
          salt,
          passwordHash: hash.toString("hex"),
        },
        select: { id: true },
      });
      return account.id;
    } catch (error) {
      if (error.code === "P2002")
        throw new RequestError(409, "That username is in use.");
      throw error;
    }
  });
}
export async function authenticate(db, body, address) {
  limitSignIn(address);
  const account = await db.account.findUnique({
    where: { username: usernameOf(body.username) },
  });
  if (validPassword(body.password)) {
    const hash = await key(body.password, account?.salt ?? dummySalt);
    if (
      account &&
      timingSafeEqual(hash, Buffer.from(account.passwordHash, "hex"))
    ) {
      attempts.delete(address);
      return account.id;
    }
  }
  throw new RequestError(401, "Incorrect username or password.");
}
function cookie(req, token, seconds) {
  return (
    "stackd_session=" +
    token +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    seconds +
    (isHttps(req) ? "; Secure" : "")
  );
}
export async function startLogin(db, req, accountId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  await db.$transaction([
    db.login.deleteMany({ where: { expires: { lte: BigInt(now) } } }),
    db.login.create({
      data: { tokenHash: digest(token), accountId, expires: BigInt(now + ttl) },
    }),
  ]);
  return cookie(req, token, ttl / 1000);
}
export async function endLogin(db, req) {
  const token = cookieToken(req);
  if (token) await db.login.deleteMany({ where: { tokenHash: digest(token) } });
  return cookie(req, "", 0);
}
