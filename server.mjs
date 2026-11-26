import http from "node:http";
import https from "node:https";
import { readFileSync } from "node:fs";
import next from "next";
import { getClub } from "./lib/club.mjs";

const dev = process.argv.includes("--dev");
const port = Number(process.env.PORT || 4173);
const hostname = process.env.STACKD_HOST || "0.0.0.0";
const { STACKD_TLS_KEY: key, STACKD_TLS_CERT: cert } = process.env;
if (Boolean(key) !== Boolean(cert))
  throw Error("Set both STACKD_TLS_KEY and STACKD_TLS_CERT.");
const app = next({ dev, hostname, port, webpack: true });
const handle = app.getRequestHandler();
const prisma = await getClub();
await app.prepare();
const server = key
  ? https.createServer(
      { key: readFileSync(key), cert: readFileSync(cert) },
      handle
    )
  : http.createServer(handle);
server.on("upgrade", app.getUpgradeHandler());
server.listen(port, hostname, () => {
  console.log(
    "STACKD organizer: " +
      (key ? "https://" : "http://") +
      "localhost:" +
      server.address().port
  );
});
async function stop() {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
