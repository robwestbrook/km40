# Handoff — KM40 weather dashboard

- **Written:** 2026-12-10 18:57 CST (2026-12-11 00:57 UTC); the previous handoff is archived as `handoffs/HANDOFF-2026-11-25-1430.md` (older ones in `handoffs/`).
- **Session scope:** Act on the open items from the last handoff (min/max chart band, drop precipitation, pressure axis and label, disk tidy) plus a new request: home cards show today's low/high. Commit, push, deploy.
- **Branch / last commit:** `main`; the newest commit is this handoff (see `git log`). The last *code* commit is `f0f7482` "Add min/max chart band, today's low/high, drop precipitation", **pushed** (`334ab74..f0f7482`) and **deployed** as `release-20261210-185136-f0f7482`.
- **Working tree:** clean after the handoff commit
- **Handoff status:** complete. Nothing is mid-flight.

## Read this first

KM40 is a single Go binary serving an embedded SvelteKit dashboard for METAR KM40 (Aberdeen / Monroe County Airport, MS) with
SQLite history from 2012. It is **live at https://weather.mylifeapp.website** on the shared Linode (`bps`, 173.255.193.174),
behind Caddy, as systemd service `km40` on `127.0.0.1:8082`, and is installed on the user's iPhone as a home-screen web app.
Production is the source of truth for data (the local `km40.db` is a stale seed). This session shipped five changes (below);
the user checked them and said **"Everything looks correct."** No product work is pending. **Do not do any database work**
(standing rule), do not push or deploy again, and do not touch the other apps on the server, unless asked.

## Standing rules from the user

Carried over (still in force):

- **Stack is fixed:** Go standard library for HTTP, one third-party Go dependency (`modernc.org/sqlite`, non-CGO), SvelteKit 2,
  Tailwind 4, Chart.js. [project doc: docs/superpowers/specs/2026-11-14-km40-dashboard-design.md]
  (The design says "Go 1.22+"; `go.mod` is `go 1.26.4` and the code uses `new(expr)`. A floor, not a conflict.)
- **Store UTC and canonical units; display America/Chicago, °F, mph.** Raw METAR text is always stored. [project doc: design]
- **Records are station records since 2012**, per calendar day, excluding the displayed window. [project doc: design]
- **Non-goals, not to be added unasked:** forecasts, radar, satellite, alerts, webcams, multi-station, accounts, sharing,
  native mobile apps, official climate products. [project doc: design]
- **"Do not do any databse related work. We do not need it for building or tests."** [said in an earlier session; never lifted]
  Kept this session: no database opened or copied; tests use temp databases; the visual check used a stub API. The only
  exceptions were explicitly approved: deleting `km40.pre-review-fixes.db` (disk tidy) and the deploy script's own on-server backup.
  Ask first if a task seems to need data.
- **`km40.db` and the built binary stay untracked.** [my inference from `.gitignore`]
- **Compass dial is done:** "Compass is reviewed and approved." [said this session] Its leftovers (aria-label rounding
  359.6° to "360 degrees", no independent review) are closed; do not reopen unasked.

**Changed this session (supersedes the old rule "Keep the precipitation element"):**

- **"Drop the percipitation chart and records all together. That data is not reported from the weather station. Use any
  precipitation data wording in our top weather summary."** [said this session] Done: `precip` is no longer an element
  (no card, chart, detail page or records). The parser and the `precip_in` column still exist (raw storage; no database work).
  The headline sentence words present-weather codes (already did) and, new, a reported hourly amount (METAR `P####`):
  "0.04 in of precipitation in the past hour", or "trace of…" for `P0000`. Also recorded in auto-memory.

**Git approvals** (each covers only what it names):

- Earlier sessions: see `handoffs/HANDOFF-2026-11-25-1430.md`.
- **This session:** after looking at the preview, "**I approve. Commit to main, push, and deploy.**" Done once: commit `f0f7482`,
  one push, one plain `deploy/deploy.sh`. Then "**Everything looks correct. Update HANDOFF.md, commit and push it.**" covers
  this handoff's one commit and one push.
- Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (the model changed from Sonnet 5.5 this session)
  and a `Claude-Session:` line. Copy both from the harness attribution reminder of the *current* session; do not type them from
  memory. This session's was `https://claude.ai/code/session_019zCdTnaGWSpuQBgcKRXgkU`. [harness attribution reminder]

Other words of the user this session: the request list (items 1–5 plus "For every data card, change the Low reading to today's
low, and change High to today's high. A day runs from 00:00:00 to 23:59:00."), "I OK the disk tidy.", "Shutdown the stub server."

**Not granted:** pushes or deploys beyond those named; changing the other apps (`bps`, `lifeapp`, Forward Church) or their repos;
server changes beyond the km40 user and directories, the `km40` service and the one Caddy block; database work.

## Exact stopping point

Last user message: "Everything looks correct. Update HANDOFF.md, commit and push it." Done: archived the old handoff, wrote this
file. Next, in the same turn: commit `HANDOFF.md` and `handoffs/HANDOFF-2026-11-25-1430.md`, then push (approved).

## Decisions awaiting the user

None block anything.

1. **Detail pages' "Window low/high"** were left as the selected window's extremes (they go with that page's chart); only the
   home cards switched to today. I told the user; they said "Everything looks correct." Change only if asked.
2. **Label case:** I wrote "Barometric pressure" (sentence case, like "Dew point"); the user typed "Barometric Pressure". The
   user did not object. Change only if asked.
3. ~~Save the stub API into `tools/`?~~ The user said "yes"; saved as `tools/stub-api.mjs`.

## Next steps

**Approved and ready:** none. All work asked for is done.

**Proposed, needs the user's go-ahead:**

1. Older review leftovers, deliberately not done: `store.elements` duplicated in `web/src/lib/units.js` `ELEMENTS`; `Station`
   lat/lon/elevation served but unused.
2. Known visual flaw that pre-dates this work: duplicate x-axis date labels in the 7-day view.
3. Future updates ship with `deploy/deploy.sh` from a clean tree (and, only if the user asks, `git push`).

## What happened this session

1. Resumed from the handoff and summarised it; the user then gave the list of changes.
2. Replaced the auto-memory "keep precipitation" with "precipitation dropped" (`drop-precipitation-element.md`).
3. Disk tidy: deleted `km40.pre-review-fixes.db` (56 MB). Old scratchpad copies and test binaries were already gone (none found under `/tmp/claude-1000/s`).
4. Store (`internal/store/store.go`): removed `precip` element; altimeter label → "Barometric pressure"; `Point` gained `lo`/`hi`
   (raw MIN/MAX per bucket, omitted for wind direction); new `Extremes` type and `Series.today` (station-local midnight to next
   midnight, from raw reports; nil before the day's first report and for wind direction); `rawExtremes` helper replaces the inline
   window MIN/MAX loop; `Store.now` clock for tests. Removed the `sum` aggregate (only precip used it).
5. Web: `units.js` drops precip, renames the label, adds `tickText` (axis labels at element precision) and `precipText`
   (headline wording); `Chart.svelte` draws the band (fill between hi and lo datasets, only when some bucket spreads), tooltip shows
   the bucket value plus "range X–Y"; home `+page.svelte` shows "Today's low"/"Today's high" from `el.today` with the time on hover.
6. Tests: two new Go tests (band, today incl. 00:00 and 23:59 edges and the empty-day case), element count 11 → 10 in `api_test.go`;
   three new web tests (axis rounding, label/no precip, precipitation wording).
7. Visual check: rebuilt a stub API in the scratchpad plus `vite preview` at 127.0.0.1:4173; the user looked, approved, and asked
   to shut it down (both stopped).
8. Committed `f0f7482`, pushed, deployed; checked the live API.

## Current state of the work

**Done and verified**

- Before the commit: `go vet ./...` clean; `go test -count=1 ./...` 4 packages ok; `npm --prefix web test` 21/21; `npm --prefix web run build` ok.
- Deploy: `deploy.sh` finished "Deployed release-20261210-185136-f0f7482"; its DB backup, `/api/status` and Caddy checks passed.
- Live `/api/summary` (fetched from this machine after the deploy): 200, 10 elements (no precip), points carry `lo`/`hi`,
  temp `today` = low 4 °C at 11:35Z, high 12 °C at 19:55Z (inside the local day Dec 10).
- The user checked the result: "Everything looks correct."

**Done but not verified**

- The band and today's values were seen in a browser only with stub data; the live site was checked through the API, not visually by me.
- The headline precipitation wording has not been seen with a real report (KM40 has sent no `P` group since 2016).
- The `deploy.sh` rollback branch has still never run.

**Not started:** monitoring or alerting.

## File map

```
main.go                  flags (-addr -db -no-ingest -reparse), wiring, graceful shutdown, ingest health
internal/metar/          METAR parser (still parses P#### into PrecipIn), SkyCoverPercent/SkyCoverSQL, tests
internal/store/          SQLite; store.go: elements (10), Series (+points lo/hi, today), rawExtremes, today(), records;
                         localday.go (station-local days), circular.go (wind direction)
internal/ingest/         IEM backfill, AWC live poller, health.go (status for /api/status)
internal/api/            /api/summary /series /latest /status (Current still has precipIn for the headline), static + SPA
web/src/lib/units.js     ELEMENTS (10), fmt, tickText, sentence + precipText, weather-code wording, compass helpers; node --test
web/src/lib/Chart.svelte line + min/max band, rounded axis labels
web/src/lib/Compass.svelte  wind dial (approved, closed)
web/src/routes/+page.svelte home page; cards show Today's low/high and records
web/src/routes/element/[key]/+page.svelte  detail page; Window low/high and records
web/build/               gitignored but REQUIRED for go:embed
deploy/                  deploy.sh, setup-server.sh, km40.service, Caddyfile (block only), README.md
tools/                   make-icons.py, cdp*.mjs, custom-range.mjs, month-end-gaps.sql, stub-api.mjs (DB-free preview API)
docs/superpowers/        designs and plans (historical; the 2026-11-14 design still lists precipitation)
.superpowers/brainstorm/ compass mockups (content/ only)
handoffs/                archived previous handoffs
km40.db                  LOCAL database, stale seed of production, gitignored (no database work)
km40                     local built binary, gitignored
```

Server layout: binary `/opt/km40/releases/<release>/km40` (live via `/opt/km40/current`); database `/var/lib/km40/km40.db`
owned by `km40`; backups `/var/lib/km40/backups` (newest 5); unit `/etc/systemd/system/km40.service`; Caddy block in
`/etc/caddy/Caddyfile`; logs `journalctl -u km40`.

## Gotchas and known problems

- **The stub API is `tools/stub-api.mjs`** (saved at the user's "yes"). It is a Node `http` server on `127.0.0.1:8080` with synthetic data for all 10 elements, including `lo`/`hi`, `today`, and a `-RA` report with
  `precipIn: 0.04`. `vite preview` proxies `/api` to it (via `server.proxy` in `web/vite.config.js`). Keep it in step with the API
  shapes (`internal/store/store.go` `Series`/`Point`/`Extremes`, `internal/api/api.go` `Current`/`Observation`) when they change.
- **Browser screenshots do not work on this machine** (chrome-devtools MCP wants `/opt/google/chrome/chrome`; headless Brave hangs).
  Serve with `vite preview` and let the user look. `vite preview` needs a few seconds before it answers, and crashes if you rebuild while it runs.
- **The cached records snapshot** in production (`cache` table, key `records`) still holds a `precip` entry from before; it is ignored
  (lookups are by element key) and disappears at the next `RefreshRecords`. Harmless; no action.
- **Hooks and the classifier:** local `curl` is redirected by a hook (use `node -e fetch`). A read-only `ssh` was once refused by the
  auto-mode classifier before a deploy was authorised; `deploy.sh`'s own ssh works once the user says to deploy.
- **Review agent model:** an `Agent` call with `model: "fable"` failed last session ("requires usage credits").
- **Worktree sessions:** the harness refuses compound shell commands and git against the main checkout from inside a worktree.
  A new worktree needs `npm --prefix web ci` and `npm --prefix web run build` before `go build` or `go test`.
- **First `go build` in a fresh shell may download modules and exceed 120 s**; give it a longer timeout.
- **iPhone:** after a deploy, the installed web app may need a full close and reopen.
- **`.webmanifest` MIME type** is registered in `staticHandler`; do not rename the file without checking.
- **DNS is at Namecheap**; the Linode DNS zone is unused and stale.
- **The server's Caddyfile is shared by four sites.** Never replace it; append, validate a copy, reload. Use `mktemp`, not `/tmp/Caddyfile.new`.
- **`deploy.sh --seed-db` is first-deploy only.** A plain deploy backs up the DB, restarts, health-checks; rollback does not reverse migrations.
- **`linode-cli`** is at `~/.venvs/linode-cli/bin/linode-cli`; its token is in `~/.config/linode-cli`; never print it.
- **Kill test servers by exact name/id** (`pgrep -x km40`, task ids), never `pkill -f`.
- **Svelte 5 legacy-mode trap:** component-local `$:` values can be stale right after assignment; read inputs directly.
- **Not gofmt-clean, left alone:** `internal/store/store_test.go` (one comment alignment line, pre-existing).
- **IEM archive gaps are real** (2015-04..06, 2016-11..2017-09, 14 empty month-ends). Do not interpolate.

## How to confirm state on resume

```sh
cd /mnt/ydrive/km40
git status --short                 # expect clean
git log --oneline -4               # expect the stub-api commit, the handoff 0ab8c60, then f0f7482, 334ab74
git worktree list                  # expect only /mnt/ydrive/km40 [main]
git fetch origin && git rev-list --count origin/main..main   # expect 0
go vet ./... && go test -count=1 ./...   # expect 4 ok packages (needs web/build)
npm --prefix web test              # expect 21 pass
pgrep -x km40 || echo none         # expect none locally
ssh robw@173.255.193.174 'systemctl is-active km40; readlink /opt/km40/current'
# expect: active, release-20261210-185136-f0f7482 (or newer)
```

## Context the next session cannot get elsewhere

- Owner: Rob Westbrook; personal dashboard; US units on screen, metric storage. Other apps on the same Linode: the sermon site
  (`/mnt/ydrive/bps`, :8080), LifeApp (`/mnt/ydrive/lifeapp2`, :8081), Forward Church (`/mnt/ydrive/forward-church`, :8090).
- Server access: key-based SSH as `robw` (passwordless sudo) to `173.255.193.174`; no secrets in this repo.
- Station: KM40, 33.8738 N, 88.4897 W, 68 ft, America/Chicago; IEM id `M40`; archive starts 2012-01-11.
- KM40 METARs carried the hourly `P####` group only 2012-01-16 to 2016-09-17; that is why precipitation was dropped.
- "Today" means the station-local calendar day under way (America/Chicago midnight to midnight; the user said "00:00:00 to 23:59:00").
- Sky cover percentages: CLR 0, FEW 19, SCT 44, BKN 75, OVC/VV 100; wind direction has no min/max/average/records/today by design.
- The user likes to look before approving (they approved this session's work after the stub preview) and gives short, numbered
  instructions. Keep changes scoped to what is asked and state any choice of mine in one line.
