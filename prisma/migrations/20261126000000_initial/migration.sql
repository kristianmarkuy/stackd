-- Keep the layout and constraints of club.sqlite databases created before Prisma.
CREATE TABLE IF NOT EXISTS club_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  current TEXT NOT NULL,
  undo TEXT
);

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('organizer', 'queue_master')),
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS logins (
  token_hash TEXT PRIMARY KEY NOT NULL,
  account_id INTEGER NOT NULL REFERENCES accounts(id),
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS matches (
  revision INTEGER PRIMARY KEY,
  session_id TEXT NOT NULL,
  court INTEGER NOT NULL,
  started INTEGER NOT NULL,
  finished INTEGER NOT NULL,
  winner INTEGER NOT NULL,
  score_a INTEGER,
  score_b INTEGER,
  players TEXT NOT NULL,
  recorded_by INTEGER NOT NULL REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS matches_by_session ON matches(session_id, revision DESC);
