"use client";

import { Button } from "./ui";
import { MetaItem, usePlay } from "./PlayShared";
import { Rack } from "./PlayRack";
import PlayPage from "./Play";

function QueueOverview({ db, selection, mutate, navigate }) {
  const { session, available } = usePlay();
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Paddle queue</h1>
          <div className="meta">
            <MetaItem icon="layers-3">{available.length} waiting</MetaItem>
            <MetaItem icon="radio">{session.name}</MetaItem>
          </div>
        </div>
        <div className="actions">
          <Button
            data-act="undo"
            icon="undo-2"
            disabled={!db.canUndo}
            onClick={() =>
              mutate({ type: "undo" }, "Previous action undone.")
            }
          >
            Undo
          </Button>
        </div>
      </div>
      <Rack
        full
        selection={selection}
        mutate={mutate}
        navigate={navigate}
      />
    </>
  );
}

export default function Queue(props) {
  return <PlayPage {...props} Overview={QueueOverview} />;
}
