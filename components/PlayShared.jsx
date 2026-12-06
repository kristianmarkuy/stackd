"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { lineup, waiting } from "../lib/matchmaking.js";
import { Icon } from "./ui";

const PlayContext = createContext(null);

export function PlayProvider({ db, children }) {
  const value = useMemo(() => {
    const session = db.session;
    const directory = new Map(
      db.directory.map((person) => [person.id, person])
    );
    return {
      session,
      people: directory,
      players: new Map(session.players.map((player) => [player.id, player])),
      available: waiting(session),
      next: lineup(session),
      freeCourts: session.courts.filter((court) => !court.ids.length),
    };
  }, [db]);
  return <PlayContext.Provider value={value}>{children}</PlayContext.Provider>;
}

export const usePlay = () => useContext(PlayContext);
export const courtNumber = (number) => String(number).padStart(2, "0");
export const waitMinutes = (start, now) =>
  Math.max(0, Math.floor((now - start) / 60000));
export const shortName = (person) => person.displayName || person.nick || person.name.split(" ")[0];

export function useWaitClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function initials(name) {
  const parts = name.trim().split(/\s+/);
  return (
    parts[0].slice(0, 1) + (parts.length > 1 ? parts.at(-1).slice(0, 1) : "")
  ).toUpperCase();
}

export function IconAction({ action, label, icon, ...props }) {
  return (
    <button
      type="button"
      className="iconbtn"
      data-act={action}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}

export function MetaItem({ icon, children }) {
  return (
    <span>
      <Icon name={icon} size={15} />
      {children}
    </span>
  );
}

export function PaddleGraphic({ person, category }) {
  return (
    <svg
      className={`paddle ${category.toLowerCase()}`}
      viewBox="0 0 58 69"
      aria-hidden="true"
    >
      <g transform="rotate(13 29 35)">
        <path
          className="paddleshape"
          d="M21 3 Q15 3 12 8 Q9 12 10 23 L12 35 Q13 41 19 45 L24 49 L24 62 Q23 65 26 66 L31 66 Q34 66 33 63 L33 49 L39 44 Q45 39 46 32 L47 18 Q48 11 43 6 Q40 3 34 3 Z"
        />
        <path className="grip" d="M24 50h9v13q0 3-3 3h-3q-3 0-3-3Z" />
        <path d="m25 55 7-2m-7 7 7-2" fill="none" stroke="white" opacity=".6" />
      </g>
      <text x="30" y="30" textAnchor="middle">
        {initials(person.name)}
      </text>
    </svg>
  );
}
