-- SQLite stores 64-bit integers under either declaration. Prisma uses the
-- declared type when decoding values, so epoch milliseconds require BIGINT.
BEGIN IMMEDIATE;

CREATE TABLE club_state_new (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision BIGINT NOT NULL,
  current TEXT NOT NULL,
  undo TEXT
);
INSERT INTO club_state_new (id, revision, current, undo)
  SELECT id, revision, current, undo FROM club_state;
DROP TABLE club_state;
ALTER TABLE club_state_new RENAME TO club_state;

CREATE TABLE logins_new (
  token_hash TEXT PRIMARY KEY NOT NULL,
  account_id INTEGER NOT NULL REFERENCES accounts(id),
  expires BIGINT NOT NULL
);
INSERT INTO logins_new (token_hash, account_id, expires)
  SELECT token_hash, account_id, expires FROM logins;
DROP TABLE logins;
ALTER TABLE logins_new RENAME TO logins;

CREATE TABLE matches_new (
  revision BIGINT NOT NULL PRIMARY KEY,
  session_id TEXT NOT NULL,
  court INTEGER NOT NULL,
  started BIGINT NOT NULL,
  finished BIGINT NOT NULL,
  winner INTEGER NOT NULL,
  score_a INTEGER,
  score_b INTEGER,
  players TEXT NOT NULL,
  recorded_by INTEGER NOT NULL REFERENCES accounts(id)
);
INSERT INTO matches_new (revision, session_id, court, started, finished, winner, score_a, score_b, players, recorded_by)
  SELECT revision, session_id, court, started, finished, winner, score_a, score_b, players, recorded_by FROM matches;
DROP TABLE matches;
ALTER TABLE matches_new RENAME TO matches;
CREATE INDEX matches_by_session ON matches(session_id, revision DESC);

COMMIT;
