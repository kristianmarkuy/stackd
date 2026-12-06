export function postgresUrl(value, name) {
  if (!value) throw new Error(`Set ${name} in .env.local.`);
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid PostgreSQL connection URI.`);
  }
  if (!["postgresql:", "postgres:"].includes(url.protocol))
    throw new Error("Use a PostgreSQL connection URI for Prisma.");
  if (decodeURIComponent(url.password) === "[YOUR-PASSWORD]")
    throw new Error(`Replace the password placeholder in ${name} in .env.local.`);
  if (name === "DIRECT_URL" && url.port === "6543" && url.hostname.endsWith(".supabase.com"))
    throw new Error("Use the Supabase session pooler on port 5432.");
  url.searchParams.set("schema", "stackd");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    url.searchParams.set("sslmode", "require");
  return url.toString();
}
