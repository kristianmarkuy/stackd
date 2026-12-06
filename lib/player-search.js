import { nameKey } from "./player-identity.js";
import { unratedLabel } from "./skill-levels.js";

export function matchingPlayers(directory, query) {
  const search = nameKey(query);
  return directory.filter((player) =>
    [player.displayName || player.name, player.nick, player.skillLevel || unratedLabel].some((value) =>
      nameKey(value).includes(search)
    )
  );
}
