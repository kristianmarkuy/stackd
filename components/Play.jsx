"use client";

import Link from "next/link";
import { PlayProvider } from "./PlayShared";
import { SelectionBar, useSelection } from "./PlayRack";

function StaffSession({ db, open, mutate, notify, navigate, Overview }) {
  const selection = useSelection();
  async function update(action, message) {
    try {
      return await mutate(action, message);
    } catch (error) {
      notify(error.message);
      return null;
    }
  }
  return (
    <>
      <Overview db={db} selection={selection} open={open} mutate={update} navigate={navigate} />
      <SelectionBar selection={selection} open={open} mutate={update} />
    </>
  );
}

export default function PlayPage(props) {
  if (!props.db.session)
    return (
      <>
        <h1>No active session</h1>
        <p className="empty">
          Start an open play session to open the courts and paddle queue.
        </p>
        <Link href="/create" className="btn primary">
          Start open play
        </Link>
      </>
    );
  return (
    <PlayProvider db={props.db}>
      <StaffSession key={props.db.session.id} {...props} />
    </PlayProvider>
  );
}
