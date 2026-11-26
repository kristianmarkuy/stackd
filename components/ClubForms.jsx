"use client";

import { useEffect, useRef, useState } from "react";
import { Brand, Button } from "./ui";

export const minutes = (ms) => Math.max(0, Math.floor(ms / 60000));

export function DateLabel({ value, time = false }) {
  const date = new Date(value);
  return (
    <>
      {date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}
      {time &&
        ", " +
          date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })}
    </>
  );
}

export function Field({ label, type = "text", ...props }) {
  return (
    <label className="field">
      {label}
      <input type={type} {...props} />
    </label>
  );
}

export function Credentials({ newAccount }) {
  return (
    <>
      {newAccount && (
        <Field
          label="Display name"
          name="name"
          autoComplete="name"
          maxLength={100}
          required
        />
      )}
      <Field
        label="Username"
        name="username"
        autoCapitalize="none"
        spellCheck={false}
        autoComplete="username"
        maxLength={40}
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={newAccount ? "new-password" : "current-password"}
        minLength={newAccount ? 12 : undefined}
        required
      />
      {newAccount && <p className="submeta">Use at least 12 characters.</p>}
    </>
  );
}

export function useSubmission() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(operation) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function post(request, route, values) {
  return request("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
}

function readForm(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

export function Access({ first, request, onSuccess }) {
  const { busy, error, run } = useSubmission();
  const title = first ? "Create organizer account" : "Staff sign-in";
  function submit(event) {
    const fields = readForm(event);
    run(async () => {
      await post(request, first ? "setup" : "login", fields);
      await onSuccess();
    });
  }
  return (
    <main className="access" id="main">
      <section className="panel">
        <Brand />
        <p className="cap">Padulay Pickleball Club</p>
        <h1>{title}</h1>
        {first && (
          <p>
            Create the first organizer for this club. You can add queue masters
            after signing in.
          </p>
        )}
        <form
          id="accessform"
          data-first={first}
          onSubmit={submit}
          aria-busy={busy}
        >
          <Credentials newAccount={first} />
          <p id="accesserror" className="error" role="alert">
            {error}
          </p>
          <Button className="primary" type="submit" disabled={busy}>
            {first ? title : "Sign in"}
          </Button>
        </form>
      </section>
    </main>
  );
}

function DialogContent({ title, error, children }) {
  return (
    <>
      <h2 id="dialogtitle">{title}</h2>
      <div className="modalbody">
        {children}
        <p className="error" id="formerror" role="alert">
          {error}
        </p>
      </div>
    </>
  );
}

function Account({ db, open, request }) {
  const { busy, error, run } = useSubmission();
  function signOut() {
    run(async () => {
      await post(request, "logout", {});
      window.location.reload();
    });
  }
  const organizer = db.user.role === "organizer";
  return (
    <DialogContent title="Staff account" error={error}>
      <p>
        <b>{db.user.name}</b> · {organizer ? "Organizer" : "Queue master"}
      </p>
      <p>{db.user.username}</p>
      <div className="dialogfoot">
        <Button
          icon="log-out"
          data-act="logout"
          disabled={busy}
          onClick={signOut}
        >
          Sign out
        </Button>
        {organizer && (
          <Button
            icon="user-plus"
            data-act="newAccount"
            className="primary"
            disabled={busy}
            onClick={() => open("newAccount")}
          >
            Add staff account
          </Button>
        )}
      </div>
    </DialogContent>
  );
}

function StaffAccount({ request, close, notify }) {
  const { busy, error, run } = useSubmission();
  function submit(event) {
    const fields = readForm(event);
    run(async () => {
      await post(request, "accounts", fields);
      close();
      notify("Staff account created.");
    });
  }
  return (
    <DialogContent title="Add staff account" error={error}>
      <form id="staffform" onSubmit={submit} aria-busy={busy}>
        <Credentials newAccount />
        <label className="field">
          Role
          <select name="role">
            <option value="queue_master">Queue master</option>
            <option value="organizer">Organizer</option>
          </select>
        </label>
        <div className="dialogfoot">
          <Button className="primary" type="submit" disabled={busy}>
            Create account
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

function Member({ db, kind, values, mutate, close }) {
  const { busy, error, run } = useSubmission();
  const guest = kind === "guest";
  const player = db.directory.find((person) => person.id === values.id);
  function submit(event) {
    const fields = readForm(event);
    run(async () => {
      const state = await mutate(
        {
          type: "member",
          id: values.id || null,
          name: fields.name,
          nick: fields.nick,
          member: fields.member === "on",
        },
        "Player saved."
      );
      if (guest) {
        const previous = new Set(db.directory.map((person) => person.id));
        const added = state.directory.find(
          (person) => !previous.has(person.id)
        );
        if (added) values.onAdded(added.id);
      }
      close();
    });
  }
  return (
    <DialogContent
      title={
        guest ? "Quick add guest" : values.id ? "Edit player" : "Add player"
      }
      error={error}
    >
      <form id="memberform" onSubmit={submit} aria-busy={busy}>
        <div className="formgrid">
          <Field
            label="Player name"
            name="name"
            defaultValue={player?.name}
            required
            maxLength={100}
          />
          <Field
            label="Nickname · optional"
            name="nick"
            defaultValue={player?.nick}
            maxLength={50}
          />
          {!guest && (
            <label className="option">
              <input
                name="member"
                type="checkbox"
                defaultChecked={player ? player.member : true}
              />
              Club member
            </label>
          )}
        </div>
        <div className="dialogfoot">
          <Button type="submit" className="primary" disabled={busy}>
            {values.id ? "Save changes" : "Add player"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

function Confirmation({ db, kind, values, mutate, navigate, close }) {
  const { busy, error, run } = useSubmission();
  const replace = kind === "replaceSession";
  const person = db.directory.find((player) => player.id === values.id);
  const detail = replace
    ? "This will end " +
      (db.session?.name || "the active session") +
      ", save its completed matches to history and close any unfinished games."
    : (person?.name || "This player") +
      " will be removed from the club directory.";
  function confirm() {
    run(async () => {
      if (replace && db.session?.id !== values.id)
        throw Error(
          "The active session changed. Close this dialog and review the new session."
        );
      const action = replace
        ? { ...values.action, replace: true }
        : { type: "deleteMember", id: values.id };
      await mutate(action, replace ? "Session started." : "Player removed.");
      close();
      if (replace) navigate("live");
    });
  }
  return (
    <DialogContent
      title={replace ? "Start a new session?" : "Remove player?"}
      error={error}
    >
      <p>{detail}</p>
      <div className="dialogfoot">
        <Button data-act="close" onClick={close}>
          Cancel
        </Button>
        <Button
          data-act="confirm"
          className="danger"
          onClick={confirm}
          disabled={busy}
        >
          {replace ? "End and start new" : "Remove player"}
        </Button>
      </div>
    </DialogContent>
  );
}

function MatchRecord({ match }) {
  const number = String(match.court).padStart(2, "0");
  return (
    <article className="matchrecord break-words">
      <h3>
        Court {number} · Team {"AB"[match.winner]} won
        {match.score_a != null && " · " + match.score_a + "–" + match.score_b}
      </h3>
      {[0, 1].map((team) => (
        <p key={team}>
          Team {"AB"[team]} ·{" "}
          {match.players
            .slice(team * 2, team * 2 + 2)
            .map((p) => p.name)
            .join(" & ")}
        </p>
      ))}
      <small>
        <DateLabel value={match.finished} time /> ·{" "}
        {minutes(match.finished - match.started)} min · Recorded by{" "}
        {match.recorder}
      </small>
    </article>
  );
}

function History({ db, values, request }) {
  const session = [db.session, ...db.history].find(
    (entry) => entry?.id === values.id
  );
  const [page, setPage] = useState({ before: null });
  const [matches, setMatches] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const id = values.id;

  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    const params = new URLSearchParams({ session: id });
    if (page.before !== null) params.set("before", String(page.before));
    async function load() {
      try {
        const data = await request("/api/matches?" + params, {
          signal: controller.signal,
        });
        if (!current) return;
        setMatches((previous) =>
          page.before === null
            ? data.matches
            : [
                ...previous.filter((match) => match.revision >= page.before),
                ...data.matches,
              ]
        );
        setNext(data.next);
      } catch (err) {
        if (current) setError(err.message);
      } finally {
        if (current) setLoading(false);
      }
    }
    load();
    return () => {
      current = false;
      controller.abort();
    };
  }, [id, page, request]);

  function loadMore(before) {
    setError("");
    setLoading(true);
    setPage({ before });
  }
  return (
    <DialogContent title="Match history" error={error}>
      {session && (
        <>
          <h3>{session.name}</h3>
          <p>
            {session.venue} ·{" "}
            <DateLabel value={session.start ?? session.date} />
          </p>
          <p>{session.completed ?? session.matches} completed matches</p>
        </>
      )}
      <div id="matchrows">
        {matches.map((match) => (
          <MatchRecord key={match.revision} match={match} />
        ))}
        {!loading && !error && !matches.length && (
          <p className="empty">
            No individual results recorded for this session.
          </p>
        )}
      </div>
      <div id="historymore" aria-live="polite">
        {loading ? (
          "Loading results…"
        ) : error ? (
          <Button
            data-act={page.before === null ? "history" : "moreHistory"}
            onClick={() => loadMore(page.before)}
          >
            Retry
          </Button>
        ) : (
          next != null && (
            <Button
              data-act="moreHistory"
              data-val={id}
              data-before={next}
              onClick={() => loadMore(next)}
            >
              Load more results
            </Button>
          )
        )}
      </div>
    </DialogContent>
  );
}

export function ClubDialog({ values = {}, ...props }) {
  switch (props.kind) {
    case "account":
      return <Account {...props} />;
    case "newAccount":
      return <StaffAccount {...props} />;
    case "member":
    case "guest":
      return (
        <Member key={values.id || props.kind} {...props} values={values} />
      );
    case "deleteMember":
    case "replaceSession":
      return <Confirmation key={values.id} {...props} values={values} />;
    case "history":
      return <History key={values.id} {...props} values={values} />;
    default:
      return null;
  }
}
