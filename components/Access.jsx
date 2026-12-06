"use client";

import { AppearanceControl } from "./Appearance";
import { Brand, Button } from "./ui";
import { Credentials, post, readForm, useSubmission } from "./ClubForms";

export default function Access({ first, request, onSuccess }) {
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
    <main className="access page-enter" id="main">
      <section className="panel">
        <div className="access-head"><Brand /><AppearanceControl /></div>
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
          <Button className="primary" type="submit" busy={busy}>
            {first ? title : "Sign in"}
          </Button>
        </form>
      </section>
    </main>
  );
}
