"use client";
import { useEffect, useState } from "react";

export function Icon({ name, size = 18, className = "" }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      aria-hidden="true"
    >
      <use href={`/assets/icons.svg#${name}`} />
    </svg>
  );
}
export function Button({
  icon,
  busy = false,
  disabled,
  children,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={`btn ${className}`} {...props}>
      {busy ? <span className="busy-indicator" aria-hidden="true" /> : icon && <Icon name={icon} />} {children}
    </button>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <img src="/assets/mark.svg" width="30" height="30" alt="" />
      PADULAY
    </span>
  );
}
export function Clock({ start, long = false }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const two = (n) => String(n).padStart(2, "0");
  return (
    <span className="tabular-nums" data-clock={start}>
      {hours || long ? two(hours) + ":" : ""}
      {two(minutes % 60)}:{two(seconds % 60)}
    </span>
  );
}
