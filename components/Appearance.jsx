"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { appearanceKey, appearancePreference } from "../lib/appearance";

const AppearanceContext = createContext(null);

function applyPreference(value) {
  const html = document.documentElement;
  if (value === "system") delete html.dataset.theme;
  else html.dataset.theme = value;
  const dark = value === "dark" || (value === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#000000" : "#F4F4F5";
}

export function AppearanceProvider({ children }) {
  const [preference, setPreference] = useState("system");
  useEffect(() => {
    const current = () => appearancePreference(document.documentElement.dataset.theme);
    const media = matchMedia("(prefers-color-scheme: dark)");
    function syncSystem() { applyPreference(current()); }
    function syncStorage(event) {
      if (event.key !== appearanceKey && event.key !== null) return;
      const next = appearancePreference(event.newValue);
      applyPreference(next);
      setPreference(next);
    }
    setPreference(current());
    syncSystem();
    window.addEventListener("storage", syncStorage);
    media.addEventListener("change", syncSystem);
    return () => {
      window.removeEventListener("storage", syncStorage);
      media.removeEventListener("change", syncSystem);
    };
  }, []);
  function change(value) {
    const next = appearancePreference(value);
    applyPreference(next);
    setPreference(next);
    try {
      if (next === "system") localStorage.removeItem(appearanceKey);
      else localStorage.setItem(appearanceKey, next);
    } catch { /* The selection still applies to this tab. */ }
  }
  return <AppearanceContext.Provider value={{ preference, change }}>{children}</AppearanceContext.Provider>;
}

export function AppearanceControl() {
  const { preference, change } = useContext(AppearanceContext);
  return (
    <label className="appearance-control" title="Color theme">
      <span className="appearance-glyph" aria-hidden="true" />
      <select aria-label="Color theme" value={preference} onChange={(event) => change(event.target.value)}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
