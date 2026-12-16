# Configuration Documentation (`settings.json`)

This document explains the structure and possible values for the `src/api/settings.json` file, which acts as the database for the Friends Awards service.

## Global Service Configuration (`service`)

The `service` object tracks the overall state of the awards ceremony.

```json
"service": {
  "name": "Friends Awards",
  "description": "Annual Friends Awards",
  "status": "started",
  "active_round_id": "1763931255233",
  "started_at": "2026-12-12T21:00:00.000Z",
  "finished_at": "2026-12-13T01:30:00.000Z",
  "archive_id": "2026-12-12_friends-awards-2026"
}
```

The host sets `name` and `description` in the Host Panel. `started_at` and `finished_at` are recorded automatically; `archive_id` names the folder in `src/api/archives/` where the results were saved when the event finished.

### `status` Options
- **`not_started`**: The initial state. In the Host Panel the host names the event, adds, reorders and removes categories, and can remove participants. "Start Awards" needs at least one category and three participants. Users see a "Waiting for the Host" message.
- **`started`**: The awards ceremony is in progress. The `active_round_id` points to the current category being voted on. Users are directed to the Voting page.
- **`finished`**: All categories have been voted on and completed. The results are archived (see below) and the app offers the results and the retrospective. **Start a New Event** in the Host Panel goes back to `not_started`: rounds are cleared, participants and categories are kept. (If an unfinished event is reset, it is first backed up to `src/api/backups/`.)

## Participants Configuration (`participants`)

The `participants` array stores information about all users in the session.

```json
{
  "id": "1763931255233",
  "name": "User Name",
  "ip": "192.168.1.10",
  "photo": "/uploads/user-1763931255233.jpeg",
  "is_admin": false,
  "token": "3f9c…"
}
```

### Key Fields
- **`token`** *(string)*: Secret given to the participant's browser at sign-up and sent with every request (`X-Auth-Token` header). The server identifies users by it, so keep it private: `/api/status` and `/api/results` never return it, nor `ip`. A device without a token is recognised by `ip` and given the participant's token (participants created before tokens existed get one then).
- **`is_admin`** *(boolean)*: Always `false` for new participants. The host is not a participant: it is whoever uses the app **on the computer running the server** (requests from `localhost`), so it never appears in this list. The host can't vote or be voted for, and its voting screen is a TV view (status and controls, no ballot).
    - Databases from before the host role may have a participant with `is_admin: true`. That participant can still run the show from their own device, and is left out of voting, results and the retrospective, as before.

## Rounds Configuration (`rounds`)

The `rounds` array stores the history and current state of voting for each category. A new round object is created when the service starts and when moving to the next category.

```json
{
  "id": "1763931255233",
  "category_id": "1763929507959",
  "status": "voting",
  "votes": [],
  "has_draw": false,
  "tie_break_participants": [],
  "tie_break_votes": [],
  "result": null
}
```

### `status` Options
- **`voting`**: The default state for a new round. All participants (except the user themselves) are eligible to be voted for.
- **`tie_breaker`**: Entered automatically if a `reveal` action results in a tie.
    - Only participants listed in `tie_break_participants` can receive votes.
    - Votes are stored in `tie_break_votes` instead of the main `votes` array.
- **`revealing`**: Entered when the admin clicks "Reveal Votes" and there is a clear winner.
    - The frontend plays a dramatic animation.
    - The winner is displayed.
- **`completed`**: Entered when the admin clicks "Next Category". The round is finalized, and the system moves to the next category (creating a new round).

### Key Fields
- **`has_draw`** *(boolean)*: Indicates if a tie occurred during the main voting phase.
- **`tie_break_participants`** *(array of strings)*: List of participant IDs involved in the tie. Only these users are displayed as options during the `tie_breaker` status.
- **`tie_break_votes`** *(array of objects)*: Stores votes cast during the tie-breaker phase. Structure is same as `votes`: `[{ "voterId": "...", "votedForId": "..." }]`.
- **`result`** *(object)*: Populated when status is `revealing` or `completed`. Contains:
    - `winnerId`: ID of the winning participant.
    - `stats`: Object mapping participant IDs to their vote count (e.g., `{"id1": 5, "id2": 3}`).

## Archives (`src/api/archives/`)

When an event finishes, it is saved to `src/api/archives/<date>_<event-name>/`:

- `results.json`: the event's database (`service`, `participants`, `categories`, `rounds`) plus `id`, `archived_at` and `event_date`. Participants' `ip` and `token` are removed. Each `photo` is a path inside the archive (`photos/user-….jpeg`), or `null` when the photo file wasn't found.
- `photos/`: copies of the participants' photos, so the archive keeps working after `uploads/` is cleared.

If the host goes back a category and finishes again, the same archive is updated. `npm run import-db -- <file.json>` turns an older database into an archive. The retrospective (`/retrospective`) lists archives and can also open any database file directly.

## Writing the database

`settings.json` is written by saving to a temporary file and renaming it, so a crash mid-write can't corrupt it. A missing `settings.json` is treated as an empty event, and fields missing from an older file are filled in with defaults. `archives/`, `backups/` and `uploads/` are not tracked by git.
