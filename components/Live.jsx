"use client";

import { occupied } from "../lib/matchmaking.js";
import { Icon } from "./ui";
import { CourtGrid, LiveHeader, NextMatch } from "./Courts";
import { usePlay } from "./PlayShared";
import { Rack } from "./PlayRack";
import PlayPage from "./Play";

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

export default function Live(props) {
  return <PlayPage {...props} Overview={LiveOverview} />;
}
