# PADULAY

A standalone, mobile-first open play manager for Padulay Pickleball Club. A fresh installation includes a sample session with two courts and 20 players.

## Run locally

Use Node.js 24 or later. From this directory run:

```sh
npm ci
npm run build
npm start
```

For development with hot reload, use `npm run dev` after installation. Both modes serve [the organizer](http://localhost:4173). On first use, choose a display name, username and password to create the first organizer. Setup closes as soon as that account exists. Existing installations retain their active session, players, undo snapshot and older session summaries.

Sign in, then select your name or initials in the header. **Add staff account** creates another organizer or a queue master. Both roles run sessions and view results. Only organizers can provision staff. Players and spectators do not need accounts. Staff sessions expire after 12 hours and can be revoked through **Sign out**.

**Share board** opens a read-only link on the same network. The board refreshes every three seconds while visible. Keep the host running. For staff sign-in from another device, configure HTTPS with `STACKD_TLS_KEY` and `STACKD_TLS_CERT` pointing to a private key and a certificate trusted by that device. Use the hostname or address covered by the certificate. Plain HTTP supports staff access through localhost and spectator access on the LAN.

## Match history and storage

Choose **Home → Match history** for the current session or select a completed session’s name. Each newly confirmed result records court, start and finish times, four player IDs and names at the time of play, winner, optional scores and the staff account recording it. A subsequent rename preserves the original roster. Undoing the result restores the court and removes that result in the same transaction.

The host stores accounts, expiring sign-in sessions, club state and match results in `.data/club.sqlite`. Prisma applies the migrations in `prisma/sqlite/migrations` on startup and adopts existing SQLite tables. The first start also imports an existing `.data/club.json` once and retains that file. Older summaries contain aggregate counts only. Match-level recording starts with the first result confirmed after migration. To back up a running database, use SQLite’s backup facility, or stop PADULAY before copying the data directory.

Set `STACKD_DATA_DIR` to select another data directory, `PORT` to change the port or `STACKD_HOST=127.0.0.1` for host-only use. Fonts and icons are bundled for local use.

### Supabase PostgreSQL

The Next.js host uses Supabase when `DATABASE_URL` is set. In the project’s **Connect** dialog, copy the transaction pooler URI on port 6543 for `DATABASE_URL` (include `pgbouncer=true`) and the session pooler URI on port 5432 for `DIRECT_URL`. Store both in the project root’s gitignored `.env.local`, with the URL-encoded database password. The publishable browser key is unnecessary for Prisma.

Run `npm run db:generate`, `npm run db:deploy`, and `npm run db:status`. Restart the host to use the new connection. The Prisma commands and app target the dedicated `stackd` schema. Keep this schema private to the server. First startup creates a fresh sample session and offers local organizer setup. Existing SQLite players, accounts and match history stay in the local database. With `DATABASE_URL` unset, the app uses SQLite.

On Vercel, set both server-side variables in the project’s **Production** environment and redeploy after changing them. Apply the checked-in migration to that same Supabase project with `npm run db:deploy` and verify it with `npm run db:status`. For a new database, start STACKD locally against it and create the first organizer on localhost. That account can then sign in on Vercel.

## Framework and routes

Next.js App Router serves the organizer at `/home`, `/live`, `/queue`, `/players` and `/create`, and the read-only board at `/board/<session-id>`. Existing bookmarks such as `/#queue` open the corresponding route. React components share the Tailwind theme in `app/globals.css`.

The Next.js API routes retain the existing URLs. The Node launcher preserves local-only setup, LAN board access and optional HTTPS. Prisma Client manages the local SQLite database, including transactions for results and undo. The active session and undo snapshots keep their existing JSON format.

## Verification and features

Run `npm test` for matchmaking, staff credentials, session expiry, migration, match recording and undo. See the [complete feature checklist](FEATURE_CHECKLIST.md) for current coverage and open items.
