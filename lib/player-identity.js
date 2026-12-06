export function nameKey(value) {
  return (value || "").normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export function namesakes(directory, name, exceptId) {
  const key = nameKey(name);
  return key ? directory.filter((p) => p.id !== exceptId && nameKey(p.name) === key) : [];
}

export function playerName(person) {
  return person.displayName || person.name;
}

// Keep the registered name editable. Labels distinguish profiles in lists and on court.
export function labelNamesakes(directory) {
  const groups = new Map();
  for (const person of directory) {
    const key = nameKey(person.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(person);
  }
  return directory.map((person) => {
    const group = groups.get(nameKey(person.name));
    if (group.length === 1) return person;
    const nick = nameKey(person.nick);
    if (nick && group.every((other) => other.id === person.id || nameKey(other.nick) !== nick))
      return { ...person, displayName: person.name + " (" + person.nick + ")" };
    const prefix = person.id.slice(0, 6);
    const ambiguous = group.some((other) => other.id !== person.id && other.id.startsWith(prefix));
    return { ...person, displayName: person.name + " #" + (ambiguous ? person.id : prefix) };
  });
}
