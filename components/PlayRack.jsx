"use client";

import { playerName } from "../lib/player-identity";
import { playerLabel } from "../lib/skill-levels";
import { SkillTag } from "./SkillLevel";
import Link from "next/link";
import { Component, createRef, useEffect, useRef, useState } from "react";
import { categories, occupied } from "../lib/matchmaking.js";
import { Button, Icon } from "./ui";
import {
  IconAction,
  PaddleGraphic,
  shortName,
  usePlay,
  useWaitClock,
  waitMinutes,
} from "./PlayShared";

const descriptions = {
  Priority: "Late arrivals",
  Winners: "Won last match",
  Losers: "Lost last match",
  Initial: "First game",
};
const results = {
  Priority: "Late entry",
  Winners: "Won",
  Losers: "Lost",
  Initial: "Unplayed",
};

export function useSelection() {
  const { session, players } = usePlay();
  const [picked, setPicked] = useState([]);
  const playing = occupied(session);
  const eligible = picked.filter((id) => players.has(id) && !playing.has(id));
  const selected = eligible.filter(
    (id) => players.get(id).break === players.get(eligible[0]).break
  );

  useEffect(() => {
    if (selected.length !== picked.length) setPicked(selected);
  }, [picked, selected]);

  function toggle(player) {
    if (selected.includes(player.id))
      setPicked(selected.filter((id) => id !== player.id));
    else if (
      selected.length < 4 &&
      (!selected.length || players.get(selected[0]).break === player.break)
    ) {
      setPicked([...selected, player.id]);
    }
  }

  return { selected, toggle, clear: () => setPicked([]) };
}

function Paddle({ player, full, selected, toggle, now, drag, mutate }) {
  const { people, players } = usePlay();
  const person = people.get(player.id);
  const chosen = selected.includes(player.id);
  const locked =
    !chosen &&
    (selected.length === 4 ||
      (selected.length > 0 && players.get(selected[0]).break !== player.break));
  const minutes = waitMinutes(player.since, now);
  const label = `${playerLabel(person)}, ${player.category}, ${player.games} games, ${
    player.break ? "on break" : `waiting ${minutes} minutes`
  }`;
  function startDrag(event) {
    drag.current = player.id;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", player.id);
    event.currentTarget.classList.add("dragging");
  }
  function drop(event) {
    if (!drag.current || player.break) return;
    event.preventDefault();
    if (drag.current !== player.id) {
      mutate(
        { type: "reorder", id: drag.current, target: player.id },
        "Rack order updated."
      );
    }
    drag.current = null;
  }
  return (
    <button
      type="button"
      className={`paddleitem ${chosen ? "chosen" : ""} ${
        player.break ? "resting" : ""
      }`}
      data-act="pick"
      data-val={player.id}
      draggable={!player.break}
      aria-pressed={chosen}
      aria-label={label}
      title={label}
      disabled={locked}
      onClick={() => toggle(player)}
      onDragStart={startDrag}
      onDragOver={(event) => {
        if (drag.current && !player.break) event.preventDefault();
      }}
      onDrop={drop}
      onDragEnd={(event) => {
        drag.current = null;
        event.currentTarget.classList.remove("dragging");
      }}
    >
      {chosen && (
        <span className="tick">
          <Icon name="check" size={10} />
        </span>
      )}
      <PaddleGraphic person={person} category={player.category} />
      <b>{full ? playerName(person) : shortName(person)}</b>
      <SkillTag level={person.skillLevel} />
      <small>
        {player.break ? (
          "On break"
        ) : (
          <span data-since={player.since}>{minutes}m</span>
        )}
      </small>
      {full && (
        <small>
          {player.games} games · {results[player.category]}
        </small>
      )}
    </button>
  );
}

// Measure the pre-update positions so touch, drag and undo share the same motion.
class PaddleGrid extends Component {
  grid = createRef();

  getSnapshotBeforeUpdate(previous) {
    if (
      previous.order === this.props.order ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    )
      return null;
    const origin = this.grid.current.getBoundingClientRect();
    return new Map(
      Array.from(this.grid.current.children, (node) => {
        const rect = node.getBoundingClientRect();
        return [node, { x: rect.left - origin.left, y: rect.top - origin.top }];
      })
    );
  }

  componentDidUpdate(_previous, _state, positions) {
    if (!positions) return;
    const origin = this.grid.current.getBoundingClientRect();
    for (const node of this.grid.current.children) {
      const from = positions.get(node);
      if (!from || !node.animate) continue;
      node
        .getAnimations()
        .find((animation) => animation.id === "paddle-reorder")
        ?.cancel();
      const rect = node.getBoundingClientRect();
      const x = from.x - (rect.left - origin.left);
      const y = from.y - (rect.top - origin.top);
      if (x || y)
        node.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
          { id: "paddle-reorder", duration: 180, easing: "ease-out" }
        );
    }
  }

  render() {
    return (
      <div className="paddles" ref={this.grid}>
        {this.props.children}
      </div>
    );
  }
}

export function Rack({ full = false, selection, mutate, navigate }) {
  const { available, session } = usePlay();
  const now = useWaitClock();
  const drag = useRef(null);
  const resting = session.players.filter((player) => player.break);
  const paddles = (players) =>
    players.map((player) => (
      <Paddle
        key={player.id}
        player={player}
        full={full}
        {...selection}
        now={now}
        drag={drag}
        mutate={mutate}
      />
    ));
  return (
    <section className={`rack ${full ? "fullrack" : ""}`}>
      {!full && (
        <div className="rackhead">
          <div className="heading-icon">
            <Icon name="layers-3" size={19} />
            <h2>Paddle queue</h2>
          </div>
          <span className="count">{available.length}</span>
        </div>
      )}
      {categories.map((category) => {
        const group = available.filter(
          (player) => player.category === category
        );
        return (
          <section
            key={category}
            className={`rackgroup ${category.toLowerCase()}`}
          >
            <div className="grouphead">
              <h3>
                <i />
                {category} <span>{group.length}</span>
              </h3>
              <small>{descriptions[category]}</small>
            </div>
            <PaddleGrid order={group.map((player) => player.id).join(",")}>
              {group.length ? (
                paddles(group)
              ) : (
                <p className="empty">No players waiting</p>
              )}
            </PaddleGrid>
          </section>
        );
      })}
      {full && resting.length > 0 && (
        <section className="rackgroup">
          <div className="grouphead">
            <h3>
              <Icon name="coffee" /> On break
            </h3>
          </div>
          <div className="paddles">{paddles(resting)}</div>
        </section>
      )}
      {!full && (
        <Link href="/queue" className="racklink">
          Manage paddle queue <Icon name="panel-right-open" size={16} />
        </Link>
      )}
    </section>
  );
}

export function SelectionBar({ selection, open, mutate }) {
  const { available, players } = usePlay();
  const { selected, clear } = selection;
  if (!selected.length) return null;
  const first = players.get(selected[0]);
  const group =
    selected.length === 1 && !first.break
      ? available.filter((player) => player.category === first.category)
      : [];
  const position = group.findIndex((player) => player.id === first.id);
  async function changeBreak() {
    const ok = await mutate(
      { type: first.break ? "resume" : "break", ids: selected },
      first.break ? "Players returned to the queue." : "Players moved to break."
    );
    if (ok) clear();
  }
  return (
    <div
      className="selection"
      role="group"
      aria-label="Selected player actions"
    >
      <strong>{selected.length} selected</strong>
      <Button data-act="clear" onClick={clear}>
        Clear
      </Button>
      {[-1, 1].map((offset) => {
        const target = group[position + offset];
        return (
          target && (
            <Button
              key={offset}
              data-act="move"
              data-val={target.id}
              onClick={() =>
                mutate(
                  { type: "reorder", id: first.id, target: target.id },
                  "Rack order updated."
                )
              }
            >
              {offset === -1 ? "Earlier" : "Later"}
            </Button>
          )
        );
      })}
      <Button
        icon={first.break ? "circle-play" : "coffee"}
        data-act={first.break ? "resume" : "break"}
        onClick={changeBreak}
      >
        {first.break ? "Return to queue" : "Take break"}
      </Button>
      <IconAction
        action="remove"
        label="Remove selected players"
        icon="trash-2"
        onClick={() => open("remove", { ids: selected, onSaved: clear })}
      />
      {!first.break && (
        <Button
          data-act="lineup"
          icon="shuffle"
          className="primary"
          disabled={selected.length !== 4}
          onClick={() => open("lineup", { ids: selected, onSaved: clear })}
        >
          Set teams
        </Button>
      )}
    </div>
  );
}
