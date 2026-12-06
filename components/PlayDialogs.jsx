"use client";

import PlayerIdentityFields from "./PlayerIdentityFields";
import { playerName } from "../lib/player-identity";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { playerLabel } from "../lib/skill-levels";
import { SkillLevelField } from "./SkillLevel";
import { Button, Clock, Icon } from "./ui";
import { courtNumber, MetaItem, PlayProvider, usePlay } from "./PlayShared";

const titles = {
  add: "Add player",
  assign: "Assign next match",
  end: "End this session?",
  finish: "Finish match",
  lineup: "Edit lineup",
  remove: "Remove from session?",
  saved: "Result confirmed",
  settings: "Session settings",
  share: "Share public board",
};

function Field({ label, name, type = "text", ...props }) {
  return (
    <label className="field">
      {label}
      <input name={name} type={type} {...props} />
    </label>
  );
}

function fields(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function JoinForms({ save }) {
  const { people, players } = usePlay();
  const others = Array.from(people.values()).filter(
    (person) => !players.has(person.id)
  );
  function submit(event) {
    save(
      { type: "join", ...fields(event) },
      "Player added to the priority queue."
    );
  }
  return (
    <>
      <form id="joinexisting" onSubmit={submit}>
        <label className="field">
          From the club directory
          <select name="id" defaultValue="" required>
            <option value="">Choose a player</option>
            {others.map((person) => (
              <option key={person.id} value={person.id}>
                {playerLabel(person)}
              </option>
            ))}
          </select>
        </label>
        <div className="dialogfoot">
          <Button type="submit" className="primary">
            Add to priority queue
          </Button>
        </div>
      </form>
      <div className="divider" />
      <h3>Quick add guest</h3>
      <form id="joinguest" onSubmit={submit}>
        <PlayerIdentityFields directory={Array.from(people.values())} label="Guest name"
          useLabel="Check in" alreadyInSession={players}
          onUse={(person) => save({ type: "join", id: person.id }, "Player added to the priority queue.")} />
        <SkillLevelField />
        <div className="dialogfoot">
          <Button type="submit">Add guest</Button>
        </div>
      </form>
    </>
  );
}

function LineupForm({ values, save, setError }) {
  const { available, next, people } = usePlay();
  const [slots, setSlots] = useState(() =>
    values.ids?.length === 4 ? values.ids : next
  );
  function submit(event) {
    event.preventDefault();
    if (new Set(slots).size !== 4)
      return setError("Choose four available players.");
    save({ type: "lineup", ids: slots }, "Team lineup saved.");
  }
  return (
    <form id="lineupform" onSubmit={submit}>
      {["A", "B"].map((team, index) => (
        <Fragment key={team}>
          <h3>Team {team}</h3>
          <div className="formgrid">
            {[0, 1].map((player) => {
              const slot = index * 2 + player;
              return (
                <label key={slot} className="field">
                  Player {player + 1}
                  <select
                    name="slot"
                    required
                    value={slots[slot] ?? ""}
                    onChange={(event) => {
                      const id = event.target.value;
                      setSlots((current) =>
                        current.map((old, i) => (i === slot ? id : old))
                      );
                      setError("");
                    }}
                  >
                    {available.map(({ id }) => (
                      <option key={id} value={id}>
                        {playerLabel(people.get(id))}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </Fragment>
      ))}
      <div className="dialogfoot">
        <Button
          data-act="swap"
          icon="arrow-left-right"
          onClick={() => setSlots(([a, b, c, d]) => [a, d, c, b])}
        >
          Swap partners
        </Button>
        <Button type="submit" className="primary">
          Save lineup
        </Button>
      </div>
    </form>
  );
}

function AssignForm({ values, save }) {
  const { freeCourts, next, people } = usePlay();
  if (next.length !== 4 || !freeCourts.length)
    return <p>A free court and four available players are required.</p>;
  function submit(event) {
    const court = Number(fields(event).court);
    save(
      { type: "assign", court, ids: next },
      `Match started on Court ${courtNumber(court)}.`
    );
  }
  const initial =
    freeCourts.find((court) => court.number === values.court) || freeCourts[0];
  return (
    <form id="assignform" onSubmit={submit}>
      <label className="field">
        Available court
        <select name="court" defaultValue={initial.number}>
          {freeCourts.map((court) => (
            <option key={court.number} value={court.number}>
              Court {courtNumber(court.number)}
            </option>
          ))}
        </select>
      </label>
      {["A", "B"].map((team, index) => (
        <Fragment key={team}>
          <h3>Team {team}</h3>
          <p>
            {next
              .slice(index * 2, index * 2 + 2)
              .map((id) => playerName(people.get(id)))
              .join(" & ")}
          </p>
        </Fragment>
      ))}
      <div className="dialogfoot">
        <Button type="submit" className="primary">
          Assign to court
        </Button>
      </div>
    </form>
  );
}

function ResultForm({ values, setError, save, open }) {
  const { session, people } = usePlay();
  const [winner, setWinner] = useState(null);
  const court = session.courts.find((item) => item.number === values.court);
  if (!court?.ids.length) return <p>This court is available.</p>;
  function submit(event) {
    const { a, b } = fields(event);
    if (winner === null) return setError("Select the winning team.");
    if ((a === "") !== (b === ""))
      return setError("Enter both scores or leave both blank.");
    const scores = a === "" ? null : [Number(a), Number(b)];
    save(
      { type: "finish", court: court.number, winner, scores },
      undefined,
      () => open("saved", { court: court.number })
    );
  }
  return (
    <>
      <div className="meta">
        <MetaItem icon="layout-grid">
          Court {courtNumber(court.number)}
        </MetaItem>
        <MetaItem icon="timer">
          <Clock start={court.start} />
        </MetaItem>
      </div>
      <form id="resultform" onSubmit={submit}>
        <h3>Winning team</h3>
        <div className="resultteams">
          {["A", "B"].map((team, index) => (
            <button
              className="resultteam"
              type="button"
              key={team}
              data-act="winner"
              data-val={index}
              aria-pressed={winner === index}
              onClick={() => {
                setWinner(index);
                setError("");
              }}
            >
              <b>Team {team}</b>
              <span>
                {court.ids.slice(index * 2, index * 2 + 2).map((id, i) => (
                  <Fragment key={id}>
                    {i > 0 && <br />}
                    {playerName(people.get(id))}
                  </Fragment>
                ))}
              </span>
            </button>
          ))}
        </div>
        <h3>
          Score <small>Optional</small>
        </h3>
        <div className="formgrid scores">
          <Field name="a" label="Team A" type="number" min="0" max="99" />
          <Field name="b" label="Team B" type="number" min="0" max="99" />
        </div>
        <div className="dialogfoot">
          <Button type="submit" className="primary">
            Confirm result
          </Button>
        </div>
      </form>
    </>
  );
}

function SavedResult({ values, close, open }) {
  const { next } = usePlay();
  return (
    <>
      <p>
        Court {courtNumber(values.court)} is available. The players have
        returned to the paddle queue.
      </p>
      <div className="dialogfoot">
        <Button data-act="close" onClick={close}>
          Done
        </Button>
        <Button
          data-act="assign"
          data-val={values.court}
          icon="layout-grid"
          className="primary"
          disabled={!next.length}
          onClick={() => open("assign", { court: values.court })}
        >
          Assign next match
        </Button>
      </div>
    </>
  );
}

function ShareBoard({ db, notify }) {
  const { session } = usePlay();
  const input = useRef(null);
  const path = "/board/" + session.id;
  const url = db.publicOrigin + path;
  async function copy() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        notify("Board link copied.");
        return;
      }
      input.current.select();
      notify(
        document.execCommand("copy")
          ? "Board link copied."
          : "Select and copy the board link."
      );
    } catch {
      input.current.select();
      notify("Select and copy the board link.");
    }
  }
  return (
    <>
      <p>
        Open this read-only board on a phone or display connected to the same
        network.
      </p>
      <label className="field">
        Board link
        <input id="boardlink" ref={input} value={url} readOnly />
      </label>
      <div className="dialogfoot">
        <a className="btn" href={path} target="_blank" rel="noopener">
          Open board <Icon name="external-link" size={16} />
        </a>
        <Button data-act="copy" icon="copy" className="primary" onClick={copy}>
          Copy link
        </Button>
      </div>
    </>
  );
}

function SettingsForm({ save, open }) {
  const { session } = usePlay();
  function submit(event) {
    save({ type: "settings", ...fields(event) }, "Session updated.");
  }
  return (
    <form id="settingsform" onSubmit={submit}>
      <Field
        label="Session name"
        name="name"
        defaultValue={session.name}
        required
        maxLength={100}
      />
      <Field
        label="Venue"
        name="venue"
        defaultValue={session.venue}
        required
        maxLength={100}
      />
      <div className="dialogfoot">
        <Button
          data-act="end"
          className="dangertext"
          onClick={() => open("end")}
        >
          End session
        </Button>
        <Button type="submit" className="primary">
          Save changes
        </Button>
      </div>
    </form>
  );
}

function Confirm({ kind, values, save, close, navigate }) {
  const { people } = usePlay();
  const end = kind === "end";
  function confirm() {
    if (end)
      save({ type: "end" }, "Session added to history.", () => {
        close();
        navigate("home");
      });
    else
      save(
        { type: "remove", ids: values.ids },
        "Players removed from the session."
      );
  }
  return (
    <>
      <p>
        {end
          ? "Completed matches will be saved to history. Any games still in play will close without a result."
          : values.ids
              .map((id) => people.has(id) ? playerName(people.get(id)) : null)
              .filter(Boolean)
              .join(", ") + " will leave this session."}
      </p>
      <div className="dialogfoot">
        <Button data-act="close" onClick={close}>
          Cancel
        </Button>
        <Button data-act="confirm" className="danger" onClick={confirm}>
          {end ? "End session" : "Remove players"}
        </Button>
      </div>
    </>
  );
}

function DialogContents({
  db,
  kind,
  values,
  open,
  close,
  notify,
  navigate,
  mutate,
}) {
  const [error, setError] = useState("");
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  // A completed save belongs to the dialog that submitted it.
  useLayoutEffect(() => () => { pending.current = false; }, []);

  async function save(action, message, done = close) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const state = await mutate(action, message);
      if (state && pending.current) {
        values.onSaved?.();
        done();
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      if (pending.current) setSaving(false);
      pending.current = false;
    }
  }
  let body;
  switch (kind) {
    case "add":
      body = <JoinForms save={save} />;
      break;
    case "assign":
      body = <AssignForm values={values} save={save} />;
      break;
    case "finish":
      body = (
        <ResultForm
          values={values}
          save={save}
          setError={setError}
          open={open}
        />
      );
      break;
    case "lineup":
      body = <LineupForm values={values} save={save} setError={setError} />;
      break;
    case "saved":
      body = <SavedResult values={values} close={close} open={open} />;
      break;
    case "settings":
      body = <SettingsForm save={save} open={open} />;
      break;
    case "share":
      body = <ShareBoard db={db} notify={notify} />;
      break;
    case "remove":
    case "end":
      body = (
        <Confirm
          kind={kind}
          values={values}
          save={save}
          close={close}
          navigate={navigate}
        />
      );
      break;
    default:
      return null;
  }
  return (
    <>
      <h2 id="dialogtitle">{titles[kind]}</h2>
      <div className="modalbody">
        <fieldset className="dialog-fields" disabled={saving} aria-busy={saving}>{body}</fieldset>
        {saving && <p className="save-status" role="status">Saving changes…</p>}
        <p className="error" id="formerror" role="alert">
          {error}
        </p>
      </div>
    </>
  );
}

export default function PlayDialog({ db, kind, values = {}, ...props }) {
  if (!db.session) return null;
  return (
    <PlayProvider db={db}>
      <DialogContents
        key={`${kind}-${values.court ?? ""}`}
        db={db}
        kind={kind}
        values={values}
        {...props}
      />
    </PlayProvider>
  );
}
