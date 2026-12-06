"use client";

import { playerName } from "../lib/player-identity";
import Link from "next/link";
import { useState } from "react";
import { SkillTag } from "./SkillLevel";
import { Button } from "./ui";
import { Field, useSubmission } from "./ClubForms";
import { matchingPlayers } from "../lib/player-search";
import { PageHeading, Search } from "./Club";

function localStart() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function Create({ db, open, mutate, navigate }) {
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
            label="Find a saved player by name or nickname"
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
                <span className="min-w-0 break-words">{playerName(player)} <SkillTag level={player.skillLevel} /></span>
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
          <Button type="submit" className="primary" busy={busy}>
            Start session
          </Button>
        </div>
      </form>
    </>
  );
}
