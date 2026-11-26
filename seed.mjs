import { randomUUID } from "node:crypto";
export function seed(now = Date.now()) {
  const names = [
    "Maya Santos",
    "Leo Reyes",
    "Nina Cruz",
    "Kai Navarro",
    "Ava Lim",
    "Eli Tan",
    "Sofia Ramos",
    "Noah Lee",
    "Jules Rivera",
    "Alex Park",
    "Bea Flores",
    "Ezra Kim",
    "Cara Go",
    "Gabe Yu",
    "Lena Diaz",
    "Theo Ong",
    "Isla Chen",
    "Rafi Silva",
    "Mia Torres",
    "Owen Chua",
    "Luis Garcia",
    "Chloe Ang",
    "Ben Lopez",
    "Zoe Chan",
  ];
  const directory = names.map((name, i) => ({
    id: "p" + i,
    name,
    nick: name.split(" ")[0],
    member: i !== 9,
    attended: 4 + ((i * 3) % 18),
    total: 12 + ((i * 7) % 61),
  }));
  const players = directory
    .slice(0, 20)
    .map((p, i) => ({
      id: p.id,
      category:
        i < 8
          ? "Winners"
          : i < 10
          ? "Priority"
          : i < 14
          ? "Winners"
          : i < 18
          ? "Losers"
          : "Initial",
      games: i < 8 ? 3 : i < 10 || i >= 18 ? 0 : 3,
      since:
        now -
        (i < 10 ? 7 + (i % 2) : i >= 18 ? 16 + (i % 2) : 10 + (i % 4)) * 60000,
      break: false,
    }));
  return {
    directory,
    history: [
      "Sunday Social",
      "Thursday Club Night",
      "Sunday Open Play",
      "Friday Doubles",
    ].map((name, i) => ({
      name,
      venue: "Padulay Pickleball Club",
      date: now - (i * 3 + 3) * 86400000,
      duration: (95 + i * 8) * 60000,
      attendance: 16 + i * 2,
      matches: 14 + i * 2,
    })),
    session: {
      id: randomUUID(),
      name: "Evening Open Play",
      venue: "Padulay Pickleball Club",
      start: now - 5022000,
      end: null,
      players,
      completed: 12,
      override: [],
      courts: [
        { number: 1, ids: ["p0", "p1", "p2", "p3"], start: now - 738000 },
        { number: 2, ids: ["p4", "p5", "p6", "p7"], start: now - 496000 },
      ],
      activity: [
        { time: now - 496000, text: "Court 02 started a new match" },
        { time: now - 738000, text: "Court 01 started a new match" },
      ],
    },
  };
}
