"use client";

import { Icon } from "./ui";

export function PageHeading({ title, subtitle, children }) {
  return (
    <div className="title-row">
      <div className="min-w-0">
        <h1>{title}</h1>
        {subtitle && <div className="meta">{subtitle}</div>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export function TableHeading({ columns }) {
  return (
    <thead>
      <tr>
        {columns.map((column) => (
          <th key={column} scope="col">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function Search({ id, label, value, onChange }) {
  return (
    <label className="searchbox">
      <Icon name="search" />
      <input
        type="search"
        id={id}
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
