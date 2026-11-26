export const categories = ["Priority", "Winners", "Losers", "Initial"];
export const occupied = (s) => new Set(s.courts.flatMap((c) => c.ids));
export function waiting(s) {
  const playing = occupied(s);
  return s.players.filter((p) => !p.break && !playing.has(p.id));
}
export function rank(a, b) {
  return a.games - b.games || a.since - b.since;
}
export function recommend(s) {
  const eligible = waiting(s).sort(rank);
  if (eligible.length < 4) return [];
  const priority = eligible.filter((p) => p.category === "Priority");
  if (priority.length)
    return [...priority, ...eligible.filter((p) => p.category !== "Priority")]
      .slice(0, 4)
      .map((p) => p.id);
  const groups = categories
    .slice(1)
    .map((cat) => eligible.filter((p) => p.category === cat))
    .filter((g) => g.length >= 4);
  groups.sort((a, b) => rank(a[0], b[0]));
  return (groups[0] || eligible).slice(0, 4).map((p) => p.id);
}
export function lineup(s) {
  const avail = new Set(waiting(s).map((p) => p.id));
  return s.override?.length === 4 && s.override.every((id) => avail.has(id))
    ? s.override
    : recommend(s);
}
export function matchup(s, ids) {
  if (s.override?.length && s.override.join() === ids.join())
    return "Manual lineup";
  const cats = new Set(
    ids.map((id) => s.players.find((p) => p.id === id)?.category)
  );
  return cats.has("Priority")
    ? "Priority mix"
    : cats.size === 1
    ? [...cats][0] + " group"
    : "Mixed group";
}
