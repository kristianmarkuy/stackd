"use client";

import { useRef, useState } from "react";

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

export function post(request, route, values) {
  return request("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
}

export function readForm(event) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}
