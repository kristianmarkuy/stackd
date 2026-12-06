export const appearanceKey = "stackd.appearance";

export function appearancePreference(value) {
  return value === "light" || value === "dark" ? value : "system";
}

// Resolve an explicit preference before the first paint. CSS handles system mode.
export const initializeAppearance = `try {
  const value = localStorage.getItem("${appearanceKey}");
  if (value === "light" || value === "dark") document.documentElement.dataset.theme = value;
} catch {}`;
