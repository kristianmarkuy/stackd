"use client";

import Link from "next/link";
import { Button, Clock, Icon } from "./ui";
import { DateLabel, minutes } from "./ClubForms";
import { PageHeading, TableHeading } from "./Club";

export default function Home({ db, open }) {
  const { directory, history, session } = db;
  const totals = [
    ["users", "Registered players", directory.length],
    ["flag", "Completed sessions", history.length],
    [
      "trophy",
      "Completed matches",
      history.reduce((sum, entry) => sum + entry.matches, 0),
    ],
  ];
  const historyButton = (entry, active) => (
    <Button
      icon="history"
      className={active ? "" : "historylink"}
      data-act="history"
      data-val={entry.id}
      onClick={() => open("history", { id: entry.id })}
    >
      {active ? "Match history" : entry.name}
    </Button>
  );
  return (
    <>
      <PageHeading
        title="Club dashboard"
        subtitle={
          <span>
            <Icon name="map-pin" size={15} />
            Padulay Pickleball Club
          </span>
        }
      >
        <Link className="btn primary" href="/create">
          Start open play
        </Link>
      </PageHeading>
      <div className="metrics">
        {totals.map(([icon, label, count]) => (
          <div key={label}>
            <span className="metriclabel">
              <Icon name={icon} size={16} />
              {label}
            </span>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      {session && (
        <section className="panel activepanel">
          <div>
            <span className="status live">
              <i />
              Active session
            </span>
            <h2>{session.name}</h2>
            <p>
              {session.venue} · {session.players.length} players ·{" "}
              <Clock start={session.start} long />
            </p>
          </div>
          <div className="actions">
            {historyButton(session, true)}
            <Link className="btn primary" href="/live">
              Resume session
            </Link>
          </div>
        </section>
      )}
      <div className="sectiontitle">
        <h2>Session history</h2>
        <span className="submeta">{history.length} completed</span>
      </div>
      <div className="tablewrap">
        <table>
          <TableHeading
            columns={[
              "Open play session",
              "Date",
              "Attendance",
              "Duration",
              "Matches",
            ]}
          />
          <tbody>
            {history.map((entry, index) => (
              <tr key={entry.id || index}>
                <td>
                  {entry.id ? historyButton(entry, false) : <b>{entry.name}</b>}
                  <small>{entry.venue}</small>
                </td>
                <td>
                  <DateLabel value={entry.date} />
                </td>
                <td>{entry.attendance}</td>
                <td>{minutes(entry.duration)} min</td>
                <td>{entry.matches}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
