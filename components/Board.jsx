"use client";

import { AppearanceControl } from "./Appearance";
import { playerName } from "../lib/player-identity";
import { categories } from "../lib/matchmaking.js";
import { Brand } from "./ui";
import { CourtGrid, LiveHeader, NextMatch } from "./Courts";
import { courtNumber, PlayProvider, usePlay, useWaitClock, waitMinutes } from "./PlayShared";

function WaitingBoard() {
  const { available, people } = usePlay();
  const now = useWaitClock();
  return (
    <aside className="boardqueue">
      <div className="rackhead">
        <h2>Waiting players</h2>
        <span className="count">{available.length}</span>
      </div>
      {categories.map((category) => {
        const group = available.filter(
          (player) => player.category === category
        );
        if (!group.length) return null;
        return (
          <section
            key={category}
            className={`boardgroup ${category.toLowerCase()}`}
          >
            <div className="grouphead">
              <h3>
                <i />
                {category} <span>{group.length}</span>
              </h3>
            </div>
            <ol>
              {group.map((player, index) => (
                <li key={player.id}>
                  <span className="position">{courtNumber(index + 1)}</span>
                  <b>{playerName(people.get(player.id))}</b>
                  <small>{player.games} games</small>
                  <small data-since={player.since}>
                    {waitMinutes(player.since, now)}m
                  </small>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {!available.length && <p className="empty">No players waiting.</p>}
    </aside>
  );
}

export default function Board({ db }) {
  return (
    <main id="main" className="board page-enter" tabIndex={-1}>
      {db.session ? (
        <PlayProvider db={db}>
          <header className="boardhead">
            <Brand />
            <div className="board-tools"><b>Padulay Pickleball Club</b><AppearanceControl /></div>
          </header>
          <LiveHeader />
          <div className="board-layout">
            <div>
              <CourtGrid />
              <NextMatch />
            </div>
            <WaitingBoard />
          </div>
        </PlayProvider>
      ) : (
        <p className="empty">This session has ended.</p>
      )}
    </main>
  );
}
