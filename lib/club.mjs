import path from "node:path";
import { openClub, openPostgresClub } from "../storage.mjs";

const connection = Symbol.for("stackd.prisma");
export function getClub() {
  if (!globalThis[connection]) {
    const directory =
      process.env.STACKD_DATA_DIR || path.join(process.cwd(), ".data");
    const opening = process.env.DATABASE_URL
      ? openPostgresClub(process.env.DATABASE_URL)
      : openClub(directory);
    globalThis[connection] = opening.catch((error) => {
      delete globalThis[connection];
      throw error;
    });
  }
  return globalThis[connection];
}
