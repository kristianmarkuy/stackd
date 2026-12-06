"use client";

import { AppearanceControl } from "../components/Appearance";
import { Brand, Button } from "../components/ui";

export default function PageError() {
  return (
    <main id="main" className="loading">
      <Brand />
      <AppearanceControl />
      <h1>This page couldn’t load</h1>
      <Button onClick={() => window.location.reload()}>Reload page</Button>
    </main>
  );
}
