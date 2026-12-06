import { playerName } from "./player-identity.js";

export const unratedLabel = "Unrated";
export const skillLevels = ["Beginner", "Intermediate", "Advanced"];

export function playerLabel(player) {
  const name = playerName(player);
  return player.skillLevel ? name + " · " + player.skillLevel : name;
}
