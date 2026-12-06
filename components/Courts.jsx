"use client";

import { playerName } from "../lib/player-identity";
import { Fragment } from "react";
import { matchup } from "../lib/matchmaking.js";
import { Button, Clock, Icon } from "./ui";
import { courtNumber, IconAction, initials, MetaItem, PaddleGraphic, shortName, usePlay } from "./PlayShared";

function Status({ live = false, children }) {
  return (
    <span className={`status ${live ? "live" : ""}`}>
      <i />
      {children}
    </span>
  );
}

export function LiveHeader({ open }) {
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
                  {playerName(people.get(id))}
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

export function CourtGrid({ open }) {
  const { session } = usePlay();
  return (
    <div className="courtgrid">
      {session.courts.map((court) => (
        <CourtCard key={court.number} court={court} open={open} />
      ))}
    </div>
  );
}

export function NextMatch({ open, selection }) {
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
