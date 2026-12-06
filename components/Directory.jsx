"use client";

import { playerName } from "../lib/player-identity";
import { useState } from "react";
import { SkillTag } from "./SkillLevel";
import { Button, Icon } from "./ui";
import { matchingPlayers } from "../lib/player-search";
import { PageHeading, Search, TableHeading } from "./Club";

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

export default function Directory({ db, open }) {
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
          label="Search by name or skill level"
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
                        <b>{playerName(player)}</b>
                        <small>{player.nick || "—"}</small>
                        <SkillTag level={player.skillLevel} />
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
                      name={"Edit " + playerName(player)}
                      action="editMember"
                      icon="square-pen"
                      id={player.id}
                      onClick={() => open("member", { id: player.id })}
                    />
                    <RowAction
                      name={"Remove " + playerName(player)}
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
