import path from "node:path";
import { openClub } from "../storage.mjs";

const connection = Symbol.for("stackd.prisma");
export function getClub() {
  if (!globalThis[connection]) {
    const directory =
      process.env.STACKD_DATA_DIR || path.join(process.cwd(), ".data");
    globalThis[connection] = openClub(directory).catch((error) => {
      delete globalThis[connection];
      throw error;
    });
  }
  return globalThis[connection];
}
