import path from "node:path";
import { openClub, openPostgresClub, RequestError } from "../storage.mjs";

const connection = Symbol.for("stackd.prisma");
export function getClub() {
  if (!globalThis[connection]) {
    if (process.env.VERCEL === "1" && !process.env.DATABASE_URL) {
      console.error("STACKD database startup: DATABASE_URL is missing from the Vercel deployment environment.");
      throw new RequestError(503, "The club database connection has not been configured.");
    }
    const directory =
      process.env.STACKD_DATA_DIR || path.join(process.cwd(), ".data");
    const opening = process.env.DATABASE_URL
      ? openPostgresClub(process.env.DATABASE_URL)
      : openClub(directory);
    globalThis[connection] = opening.catch((error) => {
      delete globalThis[connection];
      if (process.env.DATABASE_URL) {
        const code = error.code ?? error.errorCode;
        if (code === "P1000" || /Authentication failed against database server/i.test(error.message)) {
          console.error("STACKD database startup: PostgreSQL rejected the DATABASE_URL credentials.");
          throw new RequestError(503, "The club database rejected the server’s credentials.");
        }
        if (error.meta?.code === "42P01") {
          console.error("STACKD database startup: missing club table. Apply npm run db:deploy using DIRECT_URL.");
          throw new RequestError(503, "The club database needs its schema migration.");
        }
      }
      throw error;
    });
  }
  return globalThis[connection];
}
