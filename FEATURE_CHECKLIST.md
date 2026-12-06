# PADULAY feature checklist

Padulay Pickleball Club · 26 November 2026

Checked items are available in the current app. **Partial** identifies the usable portion of a feature. Other unchecked items are open. The four optional matchmaking ideas are marked **Proposed**.

## 1. Open play management

- [x] Create, start, and end sessions. Starting a replacement session asks for confirmation.
- [x] Configure courts per session, with two selected by default.
- [x] Set session name, venue, start date/time and optional end time.
- [x] Check in players through the setup roster or the live Add player action.
- [x] Register latecomers during play and put them in Priority.
- [x] Add guests during setup or during play.
- [ ] Bulk register players by pasting names.
- [ ] Pause and resume the session clock and play.
- [x] Recover the active session after a server restart.
- [x] Track elapsed session duration.

## 2. Digital paddle queue

- [x] Visual paddle cards with initials and player names.
- [ ] **Partial** — Recommendations rank eligible players automatically. The visible rack retains its insertion or manually arranged order within categories.
- [x] Drag to reorder within a category. Earlier and Later controls also support touch and keyboard use.
- [x] Select up to four players manually.
- [x] Show elapsed waiting time.
- [x] Show session games played.
- [x] Show previous result on the full rack.
- [x] Move waiting players to break.
- [x] Return players from break.
- [x] Remove players from the session queue.
- [x] Undo the most recent session or directory action.
- [x] Prevent duplicate court assignments.
- [x] Priority category for latecomers.
- [x] Winners category for previous winners.
- [x] Losers category for previous losers.
- [x] Initial category for check-ins awaiting their first game.

## 3. Intelligent matchmaking

- [x] Prioritize latecomers for the next available match.
- [x] Prefer a four-player winners group when eligible.
- [x] Prefer a four-player losers group when eligible.
- [x] Prioritize fewer completed games within eligible groups and when filling latecomer matches.
- [x] Use longest wait to break ties.
- [x] Allow mixed matches when a full eligible group is unavailable.
- [x] Let the queue master choose partners.
- [x] Allow staff to override recommendations.
- [x] Expire latecomer priority after the first completed match.
- [ ] **Proposed** — Avoid repeated partners.
- [ ] **Proposed** — Automatically shuffle partners.
- [ ] **Proposed** — Enforce a maximum wait.
- [ ] **Proposed** — Configure rotation rules.

## 4. Court management

- [x] Run multiple courts simultaneously.
- [x] Show a top-down pickleball court diagram.
- [x] Indicate available and occupied courts.
- [x] Recommend the next four players.
- [x] Let staff assign a lineup to a free court.
- [x] Select Team A and Team B.
- [x] Swap partners before assignment.
- [x] Replace selected players before starting a match.
- [x] Start a match on assignment.
- [x] Show the match duration timer.
- [x] Finish a match.
- [x] Select the winning team.
- [x] Optionally record both scores.
- [ ] Cancel an individual in-progress match independently of the last-action undo.
- [x] Automatically requeue players according to the result.

## 5. Player management

- [x] Club player directory.
- [x] Add, edit and remove directory entries.
- [x] Store names and nicknames.
- [x] Reuse saved profiles at check-in and distinguish players who share a name.
- [x] Tag members and guests as Beginner, Intermediate or Advanced, and find players by skill level.
- [x] Show player initials.
- [ ] **Partial** — Search by name or nickname. Membership and activity filters are open.
- [x] Support guests without player accounts.
- [ ] **Partial** — Show sessions-attended counts. A per-player attendance history is open.
- [x] Show cumulative games played.
- [ ] Show cumulative wins and losses per player.
- [ ] Show player win percentage.
- [ ] Track active/inactive membership separately from member/guest classification.

## 6. Public live board

- [x] Share a read-only session link.
- [ ] Generate a QR code.
- [x] Show live court assignments.
- [x] Show both team lineups.
- [x] Show match timers.
- [ ] **Partial** — Preview the next recommended match. A multi-match forecast is open.
- [ ] **Partial** — Show waiting players grouped by paddle category. On the public board they appear as rows.
- [x] Show positions within each queue category.
- [x] Show session games played for waiting and playing participants.
- [ ] Estimate remaining waiting time.
- [x] Automatically synchronize from the host every three seconds while visible.
- [x] Responsive mobile layout.
- [x] Responsive tablet layout.
- [ ] **Partial** — Large-screen TV layout is available. A dedicated full-screen control is open.
- [x] Spectators can open the board without signing in.

## 7. Announcements and notifications

- [ ] Automatic voice announcements using browser speech synthesis.
- [ ] Call the next four players.
- [ ] Announce court assignments.
- [ ] Sound an alert when a court becomes available.
- [ ] Manually repeat an announcement.
- [ ] Optional browser notifications.
- [ ] Notify a player when they are up next.

## 8. Session history and statistics

### Session statistics

- [x] Total participants, including those who left before the end.
- [x] Completed match count.
- [x] Session duration.
- [ ] Average match duration. Individual new results record start and finish times.
- [ ] Average session waiting time.
- [ ] Court utilization.
- [x] Match history for newly recorded results, including court, team rosters, winning side, optional scores, duration and staff attribution.
- [ ] Filter the session history list.
- [ ] **Partial** — New session history entries open a result view with venue, date and match count. Older summaries retain their original totals.
- [ ] Shareable completed-session summaries.
- [ ] Exportable reports.

### Player statistics

- [x] Games played.
- [ ] Wins and losses aggregated per player.
- [ ] Win percentage.
- [ ] Average player waiting time.
- [x] Sessions attended count.
- [ ] Previous partners listed on the player profile.
- [ ] Previous opponents listed on the player profile.

## 9. Club management

- [ ] Editable club name. The app displays Padulay Pickleball Club.
- [ ] Custom club logo.
- [ ] Customizable brand colors in club settings.
- [ ] Editable club-wide default court count. Setup starts at two.
- [ ] Editable club-wide default venue. Each session can set its own venue.
- [ ] Editable club-wide matchmaking defaults.
- [x] Named queue master accounts provisioned by an organizer.
- [x] Organizer authentication and sign-out. Organizers can also provision additional organizers.
- [ ] Multiple clubs with isolated accounts, directories and history.
- [x] Club-branded public board with a separate link per active session.

## 10. Offline and reliability

- [ ] Progressive Web App with a service worker and app manifest.
- [ ] Installable mobile PWA.
- [ ] Offline queue changes while disconnected from the host.
- [x] Local data persistence in SQLite on the host.
- [x] Automatic recovery of the live session and last undo snapshot.
- [ ] Replay offline changes after reconnection. Connected clients resume reading the host when reachable.
- [x] Database transactions cover match results, queue changes and undo.
- [x] Duplicate assignment protection with availability checks and revision conflict detection.
- [x] Undo the previous action, including a newly recorded match result.
- [x] Persist completed session history and detailed new match records.

## Implementation evidence

The [matchmaking rules](lib/matchmaking.js), [session actions](actions.mjs) and [React views](components/) implement the queue and court workflows. The [Next.js API routes](pages/api/), [authentication](auth.mjs) and [Prisma storage](storage.mjs) implement access control, recovery and history. The [tests](test/) exercise rankings, eligibility, concurrency conflicts, result recording, migration, authentication and undo.
