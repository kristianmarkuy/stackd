import { isHttps } from "../../lib/request-transport.mjs";
import { networkInterfaces } from "node:os";
import {
  readState,
  saveAction,
  matchHistory,
  RequestError,
} from "../../storage.mjs";
import {
  addAccount,
  authenticate,
  currentUser,
  hasAccounts,
  startLogin,
  endLogin,
} from "../../auth.mjs";
import { getClub } from "../../lib/club.mjs";

export const config = { api: { bodyParser: false } };
const lan = Object.values(networkInterfaces())
  .flat()
  .find((i) => i?.family === "IPv4" && !i.internal)?.address;
function onHost(req) {
  return (
    process.env.VERCEL !== "1" &&
    ["127.0.0.1", "::ffff:127.0.0.1", "::1"].includes(
      req.socket.remoteAddress
    ) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(
      new URL("http://" + req.headers.host).hostname
    )
  );
}
async function jsonBody(req, origin) {
  if (
    req.headers.origin !== origin ||
    req.headers["content-type"]?.split(";")[0] !== "application/json"
  )
    throw new RequestError(403, "Use the PADULAY organizer to submit changes.");
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 100000) throw new RequestError(413, "Request too large.");
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw Error();
    return body;
  } catch {
    throw new RequestError(400, "Enter valid form data.");
  }
}
export default async function handle(req, res) {
  function send(status, data, type = "application/json") {
    res.writeHead(status, {
      "Content-Type": type,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
    });
    res.end(type === "application/json" ? JSON.stringify(data) : data);
  }
  try {
    const sql = await getClub();
    const local = onHost(req);
    const protocol = isHttps(req) ? "https:" : "http:";
    const origin = protocol + "//" + req.headers.host;
    const publicOrigin = local
      ? protocol + "//" +
        (lan || "localhost") +
        ":" +
        (process.env.PORT || 4173)
      : origin;
    const url = new URL(req.url, "http://localhost"),
      p = url.pathname;
    if (p.startsWith("/api/board/") && req.method === "GET") {
      const { session: s, directory, revision } = await readState(sql);
      if (!s || s.id !== p.slice(11))
        return send(404, { error: "This session has ended." });
      const ids = new Set(s.players.map((p) => p.id));
      const { id, name, venue, start, courts, players, override } = s;
      return send(200, {
        session: { id, name, venue, start, courts, players, override },
        directory: directory
          .filter((p) => ids.has(p.id))
          .map(({ id, name, nick, displayName }) => ({ id, name, nick, displayName })),
        revision,
      });
    }
    if (p.startsWith("/api/")) {
      if (!local && protocol !== "https:")
        throw new RequestError(
          403,
          "Organizer sign-in uses HTTPS on other devices. Open localhost on the host computer or use the club’s HTTPS address."
        );
      const body = req.method === "POST" ? await jsonBody(req, origin) : null;
      if (p === "/api/setup" && body) {
        if (!local || (await hasAccounts(sql)))
          throw new RequestError(
            403,
            "First-account setup is available on the host computer before any accounts exist."
          );
        const id = await addAccount(sql, body, true);
        res.setHeader("Set-Cookie", await startLogin(sql, req, id));
        return send(201, { ok: true });
      }
      if (p === "/api/login" && body) {
        const id = await authenticate(sql, body, req.socket.remoteAddress);
        res.setHeader("Set-Cookie", await startLogin(sql, req, id));
        return send(200, { ok: true });
      }
      if (p === "/api/logout" && body) {
        res.setHeader("Set-Cookie", await endLogin(sql, req));
        return send(200, { ok: true });
      }
      const user = await currentUser(sql, req);
      if (!user)
        return send(401, {
          error: "Sign in to manage open play.",
          setupAvailable: local && !(await hasAccounts(sql)),
        });
      const payload = async () => ({
        ...(await readState(sql)),
        user,
        publicOrigin,
      });
      if (p === "/api/state" && req.method === "GET")
        return send(200, await payload());
      if (p === "/api/accounts" && body) {
        if (user.role !== "organizer")
          throw new RequestError(403, "Only organizers can create accounts.");
        await addAccount(sql, body, false);
        return send(201, { ok: true });
      }
      if (p === "/api/action" && body) {
        await saveAction(sql, body, user.id);
        return send(200, await payload());
      }
      if (p === "/api/matches" && req.method === "GET") {
        const sessionId = url.searchParams.get("session"),
          before = Number(
            url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER
          );
        if (!sessionId || !Number.isSafeInteger(before) || before < 1)
          throw new RequestError(
            400,
            "Choose a session and valid history page."
          );
        return send(200, await matchHistory(sql, sessionId, before));
      }
      return send(404, { error: "Unknown endpoint." });
    }
    return send(404, { error: "Unknown endpoint." });
  } catch (error) {
    const status = error instanceof RequestError ? error.status : 500;
    if (status === 500) console.error("STACKD request failed:", error.message);
    send(status, {
      error:
        status === 500
          ? "PADULAY could not complete this request."
          : error.message,
    });
  }
}
