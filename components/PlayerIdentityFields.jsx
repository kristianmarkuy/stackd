import { useState } from "react";
import { namesakes, playerName } from "../lib/player-identity";
import { Button } from "./ui";
import { Field } from "./ClubForms";

export default function PlayerIdentityFields({
  directory, player, label = "Player name", onUse, useLabel, alreadyInSession,
}) {
  const [name, setName] = useState(player?.name || "");
  const matches = namesakes(directory, name, player?.id);
  return (
    <>
      <Field label={label} name="name" value={name} required maxLength={100}
        onChange={(event) => setName(event.target.value)} />
      <Field label={matches.length ? "Distinguishing nickname" : "Nickname · optional"}
        name="nick" defaultValue={player?.nick || ""} maxLength={50}
        required={!player && matches.length > 0} />
      {matches.length > 0 && (
        <div className="name-matches">
          <p>Already in the directory. For a different person, enter a distinct nickname.</p>
          {matches.map((match) => (
            <div className="name-match" key={match.id}>
              <span>
                <b>{playerName(match)}</b>
                <small>{[!match.displayName && match.nick, match.member ? "Member" : "Guest"].filter(Boolean).join(" · ")}</small>
              </span>
              {alreadyInSession?.has(match.id) ? <small>Checked in</small> : onUse && (
                <Button className="small" onClick={() => onUse(match)}>{useLabel}</Button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
