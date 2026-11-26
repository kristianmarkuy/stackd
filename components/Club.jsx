"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Clock, Icon } from "./ui";
import { DateLabel, Field, minutes, useSubmission } from "./ClubForms";

export { Access, ClubDialog, Credentials } from "./ClubForms";

function PageHeading({ title, subtitle, children }) {
  return (
    <div className="title-row">
      <div className="min-w-0">
        <h1>{title}</h1>
        {subtitle && <div className="meta">{subtitle}</div>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

function TableHeading({ columns }) {
  return (
    <thead>
      <tr>
        {columns.map((column) => (
          <th key={column} scope="col">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function Home({ db, open }) {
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

function Search({ id, label, value, onChange }) {
  return (
    <label className="searchbox">
      <Icon name="search" />
      <input
        type="search"
        id={id}
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function matchingPlayers(directory, query) {
  const search = query.toLowerCase();
  return directory.filter((player) =>
    (player.name + " " + (player.nick || "")).toLowerCase().includes(search)
  );
}

function RowAction({ name, action, icon, id, onClick }) {
  return (
    <button
      className="iconbtn"
      type="button"
      data-act={action}
      data-val={id}
      aria-label={name}
      title={name}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

export function Directory({ db, open }) {
  const [query, setQuery] = useState("");
  const players = matchingPlayers(db.directory, query);
  return (
    <>
      <PageHeading
        title="Player directory"
        subtitle={db.directory.length + " registered players"}
      >
        <Button
          icon="user-plus"
          data-act="member"
          className="primary"
          onClick={() => open("member")}
        >
          Add player
        </Button>
      </PageHeading>
      <div className="tablehead">
        <Search
          id="directorySearch"
          label="Search players"
          value={query}
          onChange={setQuery}
        />
      </div>
      <div className="tablewrap directory">
        <table>
          <TableHeading
            columns={["Player", "Sessions", "Games", "Status", "Actions"]}
          />
          <tbody id="dirrows">
            {players.map((player) => {
              const words = player.name.trim().split(/\s+/);
              const initials = (
                words[0][0] + (words.length > 1 ? words.at(-1)[0] : "")
              ).toUpperCase();
              return (
                <tr key={player.id}>
                  <td>
                    <div className="identity">
                      <span className="avatar">{initials}</span>
                      <div className="min-w-0 break-words">
                        <b>{player.name}</b>
                        <small>{player.nick || "—"}</small>
                      </div>
                    </div>
                  </td>
                  <td>{player.attended}</td>
                  <td>{player.total}</td>
                  <td>
                    <span className="tag">
                      {player.member ? "Member" : "Guest"}
                    </span>
                  </td>
                  <td className="rowactions">
                    <RowAction
                      name={"Edit " + player.name}
                      action="editMember"
                      icon="square-pen"
                      id={player.id}
                      onClick={() => open("member", { id: player.id })}
                    />
                    <RowAction
                      name={"Remove " + player.name}
                      action="deleteMember"
                      icon="trash-2"
                      id={player.id}
                      onClick={() => open("deleteMember", { id: player.id })}
                    />
                  </td>
                </tr>
              );
            })}
            {!players.length && (
              <tr>
                <td colSpan={5}>No matching players.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function localStart() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function Create({ db, open, mutate, navigate }) {
  const [ids, setIds] = useState([]);
  const [query, setQuery] = useState("");
  const [start] = useState(localStart);
  const { run, error, busy } = useSubmission();
  const players = matchingPlayers(db.directory, query);
  const selectedIds = ids.filter((id) =>
    db.directory.some((player) => player.id === id)
  );
  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const action = {
      type: "create",
      ...fields,
      count: Number(fields.count),
      start: new Date(fields.start).getTime(),
      end: fields.end ? new Date(fields.end).getTime() : null,
      ids: selectedIds,
    };
    if (db.session) {
      open("replaceSession", { action, id: db.session.id });
      return;
    }
    run(async () => {
      await mutate(action, "Session started.");
      navigate("live");
    });
  }
  function addGuest(id) {
    setIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }
  return (
    <>
      <PageHeading title="Create open play">
        <Link className="btn" href="/home">
          Cancel
        </Link>
      </PageHeading>
      <form id="createform" className="setup" onSubmit={submit}>
        <section className="panel">
          <h2>Session details</h2>
          <div className="formgrid">
            <Field label="Session name" name="name" maxLength={100} required />
            <Field
              label="Venue name"
              name="venue"
              defaultValue="Padulay Pickleball Club"
              maxLength={100}
              required
            />
            <Field
              label="Courts"
              name="count"
              type="number"
              min={1}
              max={16}
              defaultValue={2}
              required
            />
            <Field
              label="Start time"
              name="start"
              type="datetime-local"
              defaultValue={start}
              required
            />
            <Field
              label="End time · optional"
              name="end"
              type="datetime-local"
            />
          </div>
        </section>
        <section className="panel">
          <div className="sectiontitle">
            <h2>Players</h2>
            <Button
              type="button"
              data-act="guest"
              icon="user-plus"
              onClick={() => open("guest", { onAdded: addGuest })}
            >
              Add guest
            </Button>
          </div>
          <Search
            id="setupsearch"
            label="Find a player"
            value={query}
            onChange={setQuery}
          />
          <div id="setupoptions" className="optionlist overscroll-contain">
            {players.map((player) => (
              <label className="option" key={player.id}>
                <input
                  type="checkbox"
                  value={player.id}
                  checked={ids.includes(player.id)}
                  onChange={(event) =>
                    event.target.checked
                      ? addGuest(player.id)
                      : setIds((prev) => prev.filter((id) => id !== player.id))
                  }
                />
                <span className="min-w-0 break-words">{player.name}</span>
                <small className="shrink-0">
                  {player.member ? "Member" : "Guest"}
                </small>
              </label>
            ))}
            {!players.length && <p className="empty">No matching players.</p>}
          </div>
        </section>
        <section className="panel rules">
          <h2>Matchmaking rules</h2>
          <p>
            Late arrivals get their first game first. Players with matching
            results play together when possible. Fewer games and longer waits
            take precedence within a group.
          </p>
        </section>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="formfoot">
          <strong id="numselected">{selectedIds.length} selected</strong>
          <Button type="submit" className="primary" disabled={busy}>
            Start session
          </Button>
        </div>
      </form>
    </>
  );
}
