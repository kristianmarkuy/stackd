"use client";

import Link from "next/link";
import { Fragment } from "react";
import { categories, matchup, occupied } from "../lib/matchmaking.js";
import { Brand, Button, Clock, Icon } from "./ui";
import {
  courtNumber,
  IconAction,
  initials,
  MetaItem,
  PaddleGraphic,
  PlayProvider,
  shortName,
  usePlay,
  useWaitClock,
  waitMinutes,
} from "./PlayShared";
import { Rack, SelectionBar, useSelection } from "./PlayRack";

export { PlayDialog } from "./PlayDialogs";

function Status({ live = false, children }) {
  return (
    <span className={`status ${live ? "live" : ""}`}>
      <i />
      {children}
    </span>
  );
}

function LiveHeader({ open }) {
  const { session } = usePlay();
  return (
    <div className="title-row">
      <div>
        <div className="eyeline">
          <Status live>Live session</Status>
        </div>
        <h1>{session.name}</h1>
        <div className="meta">
          <MetaItem icon="map-pin">{session.venue}</MetaItem>
          <MetaItem icon="clock-3">
            <Clock start={session.start} long /> elapsed
          </MetaItem>
        </div>
      </div>
      {open && (
        <div className="actions">
          <Button data-act="share" icon="share-2" onClick={() => open("share")}>
            Share board
          </Button>
          <IconAction
            action="settings"
            label="Session settings"
            icon="settings-2"
            onClick={() => open("settings")}
          />
        </div>
      )}
    </div>
  );
}

function CourtCard({ court, open }) {
  const { people, players, next } = usePlay();
  const inPlay = court.ids.length > 0;
  const publicView = !open;
  return (
    <article className="court-card">
      <div className="court-head">
        <h3>Court {courtNumber(court.number)}</h3>
        <Status live={inPlay}>{inPlay ? "In play" : "Available"}</Status>
      </div>
      <div
        className={`courtmap ${inPlay ? "" : "vacant"}`}
        role="img"
        aria-label="Pickleball court diagram"
      >
        <div className="playing-area">
          <i className="horizontal-line" />
          <i className="kitchen" />
          <i className="net" />
          {court.ids.map((id, slot) => (
            <span key={id} className={`marker m${slot}`}>
              {initials(people.get(id).name)}
            </span>
          ))}
        </div>
      </div>
      {inPlay ? (
        <div className="teams">
          {["A", "B"].map((team, index) => (
            <div key={team} className="team">
              <div className={`cap teamlabel t${index}`}>
                <i />
                Team {team}
              </div>
              {court.ids.slice(index * 2, index * 2 + 2).map((id) => (
                <div key={id} className="rostername">
                  {people.get(id).name}
                  {publicView && (
                    <small> · {players.get(id).games} games</small>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">Ready for the next four players.</p>
      )}
      <div className="courtfoot">
        <span className="matchtime">
          <Icon name="timer" size={16} />
          {inPlay ? <Clock start={court.start} /> : "Idle"}
        </span>
        {open && (
          <Button
            data-act={inPlay ? "finish" : "assign"}
            data-val={court.number}
            icon={inPlay ? "flag" : "user-plus"}
            className="small"
            disabled={!inPlay && !next.length}
            onClick={() =>
              open(inPlay ? "finish" : "assign", { court: court.number })
            }
          >
            {inPlay ? "Finish match" : "Assign players"}
          </Button>
        )}
      </div>
    </article>
  );
}

function CourtGrid({ open }) {
  const { session } = usePlay();
  return (
    <div className="courtgrid">
      {session.courts.map((court) => (
        <CourtCard key={court.number} court={court} open={open} />
      ))}
    </div>
  );
}

function NextMatch({ open, selection }) {
  const { next, session, people, players, available, freeCourts } = usePlay();
  const canAssign = next.length === 4 && freeCourts.length > 0;
  return (
    <section className="nextbox">
      <div className="nexthead">
        <div>
          <div className="cap accent">
            <Icon name="shuffle" size={14} /> Matchmaking
          </div>
          <h2>Next match</h2>
        </div>
        {next.length > 0 && (
          <span className="tag">{matchup(session, next)}</span>
        )}
      </div>
      {next.length ? (
        <div className="nextteams">
          {["A", "B"].map((team, index) => (
            <Fragment key={team}>
              {index === 1 && <span className="versus">vs</span>}
              <div>
                <div className="cap">Team {team}</div>
                <div className="nextpair">
                  {next.slice(index * 2, index * 2 + 2).map((id) => (
                    <div key={id}>
                      <PaddleGraphic
                        person={people.get(id)}
                        category={players.get(id).category}
                      />
                      <b>{shortName(people.get(id))}</b>
                    </div>
                  ))}
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      ) : (
        <p className="empty">
          Four available players are needed for a recommendation.
        </p>
      )}
      {open && (
        <div className="nextfoot">
          <Button
            data-act="lineup"
            icon="sliders-horizontal"
            disabled={available.length < 4}
            onClick={() =>
              open("lineup", {
                ids:
                  selection.selected.length === 4 ? selection.selected : next,
                onSaved: selection.clear,
              })
            }
          >
            Edit lineup
          </Button>
          <Button
            data-act="assign"
            icon="layout-grid"
            className="primary"
            disabled={!canAssign}
            title={!canAssign ? "A court must be available" : undefined}
            onClick={() => open("assign")}
          >
            Assign to court
          </Button>
        </div>
      )}
    </section>
  );
}

function Metrics() {
  const { session, available } = usePlay();
  const metrics = [
    [session.players.length, "Total players", "users"],
    [occupied(session).size, "Playing", "activity"],
    [available.length, "Waiting", "layers-3"],
    [session.completed, "Completed matches", "trophy"],
  ];
  return (
    <div className="metrics">
      {metrics.map(([value, label, icon]) => (
        <div key={label}>
          <span className="metriclabel">
            <Icon name={icon} size={16} />
            {label}
          </span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function LiveOverview({ open, selection, mutate, navigate }) {
  const { session, freeCourts } = usePlay();
  return (
    <>
      <LiveHeader open={open} />
      <Metrics />
      <div className="workspace">
        <div className="courtspace min-w-0">
          <div className="sectiontitle">
            <div className="heading-icon">
              <h2>Court overview</h2>
            </div>
            <span className="submeta">
              {session.courts.length - freeCourts.length} of{" "}
              {session.courts.length} in play
            </span>
          </div>
          <CourtGrid open={open} />
          <NextMatch open={open} selection={selection} />
          <section className="activity">
            <h2>Session activity</h2>
            {session.activity.slice(0, 4).map((event, index) => (
              <div key={`${event.time}-${index}`}>
                <Icon name="history" size={16} />
                <span>{event.text}</span>
                <small>
                  {new Date(event.time).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </small>
              </div>
            ))}
          </section>
        </div>
        <aside className="rackside min-w-0">
          <Rack selection={selection} mutate={mutate} navigate={navigate} />
        </aside>
      </div>
    </>
  );
}

function StaffSession({ db, open, mutate, notify, navigate, fullRack }) {
  const { session, available } = usePlay();
  const selection = useSelection();
  async function update(action, message) {
    try {
      return await mutate(action, message);
    } catch (error) {
      notify(error.message);
      return null;
    }
  }
  return (
    <>
      {fullRack ? (
        <>
          <div className="title-row">
            <div>
              <h1>Paddle queue</h1>
              <div className="meta">
                <MetaItem icon="layers-3">{available.length} waiting</MetaItem>
                <MetaItem icon="radio">{session.name}</MetaItem>
              </div>
            </div>
            <div className="actions">
              <Button
                data-act="undo"
                icon="undo-2"
                disabled={!db.canUndo}
                onClick={() =>
                  update({ type: "undo" }, "Previous action undone.")
                }
              >
                Undo
              </Button>
            </div>
          </div>
          <Rack
            full
            selection={selection}
            mutate={update}
            navigate={navigate}
          />
        </>
      ) : (
        <LiveOverview
          selection={selection}
          open={open}
          mutate={update}
          navigate={navigate}
        />
      )}
      <SelectionBar selection={selection} open={open} mutate={update} />
    </>
  );
}

function PlayPage(props) {
  if (!props.db.session)
    return (
      <>
        <h1>No active session</h1>
        <p className="empty">
          Start an open play session to open the courts and paddle queue.
        </p>
        <Link href="/create" className="btn primary">
          Start open play
        </Link>
      </>
    );
  return (
    <PlayProvider db={props.db}>
      <StaffSession key={props.db.session.id} {...props} />
    </PlayProvider>
  );
}

export function Live(props) {
  return <PlayPage {...props} />;
}
export function Queue(props) {
  return <PlayPage {...props} fullRack />;
}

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
                  <b>{people.get(player.id).name}</b>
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

export function Board({ db }) {
  return (
    <main id="main" className="board" tabIndex={-1}>
      {db.session ? (
        <PlayProvider db={db}>
          <header className="boardhead">
            <Brand />
            <b>Padulay Pickleball Club</b>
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
