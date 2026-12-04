# photo2pgn: Photo to PGN

Turn a photo of a handwritten chess tournament scoresheet into a PGN file, at **https://photo2pgn.hintwise.org**.

For players, coaches, arbiters and club volunteers who have a pile of paper scoresheets and want the games in a database, an engine or an online analysis board.

1. Take a photo of the sheet with your phone (one or two pages), or upload one. Turn and crop it to the move table if needed.
2. Claude reads every move, the players, event, date, round, ratings and the result.
3. A chess engine replays the game, checks every move is legal, and repairs misreadings, even on sheets in awful handwriting (below).
4. You review on an analysis board: the board on the left, the moves on the right, and buttons (or the arrow keys, Home and End) to go to the start, back, forward and to the end. Corrected moves are amber, unclear ones blue, best guesses the later moves do not confirm red. To change a move, tap a piece of the side that moved: it goes back to where it was and you put it on another square. Or click the move again in the list for the other moves, most likely first. Under the buttons, the selected move shows what is on the sheet and its likeliest alternatives; "More" types a move, adds a move the player forgot, or leaves an entry out.
5. Download the `.pgn` file, copy it, email or share it, or open it in Lichess (one click) or Chess.com.
6. Every game is kept in **My games**, on this device, and in your HintWise account when you are signed in, so a sheet photographed on a phone can be finished on a computer.

**Several games at once:** choose up to 10 photos together and each is read as its own game, two at a time, while the page stays usable; each game is saved in My games as it arrives, with an Open button. A game on two pages: "Add page 2" on its sheet, or "Same game as sheet N" to join a photo to the one above. Each sheet costs one credit; running out, or a rejected key, stops the sheets not yet started. A Chess TD hand-off still reads one game.

The demo button runs the whole review on a sample game with no account and no key.

**On a phone** it works like a native mobile app: add it to the home screen (the "install Photo to PGN" tip on Android, Share > Add to Home Screen on iPhone). On Android, photos in the gallery can be shared straight into it (up to 10, each as its own sheet). The link to send people is **photo2pgn.hintwise.org/install**: one Install button where the browser offers it (Android Chrome, desktop Chrome and Edge), otherwise the steps for that browser (iPhone: Share > Add to Home Screen; no web page can install itself there).

## Sign in, or use your own key

The page offers two ways in, and the photo step opens once one is set up:

- **Sign in** (Google, or a 6-digit code by email). While the HintWise reader is running (owner, 13 Nov: it reads everyone's sheets for now), the photos go to it and the page does not wait: it says to check back in 1–3 minutes, and the game appears in My games on whichever device the person signs in on. Otherwise Claude reads with HintWise's key through the HintWise gateway, within the person's credits: 3 free readings a UTC day and 9 an ISO week, then any credits they have been given or have bought (one credit, one game). The page shows "Use my N credits" and when new free ones come, from the gateway's check. When they run out, the page says until when and offers only the next option.
- **Your own Anthropic API key.** No account. The key goes only from your browser to Anthropic; HintWise never sees it. Tick "Remember on this device" to keep it in this browser.

**Admins** (people the owner adds with the platform's admin workflow) see an "Admin: add credits" panel on the start page: an email address and a whole number of credits (negative takes them back, never below zero), through the platform's `credits-grant` function (`src/lib/grant.ts`). "List users" shows everyone who has used photo2pgn, most recent first, with their free readings left, credits and readings, a Grant button per person and "Copy emails" (people are noted on every check and reading; before 13 Nov only those who read or saved a game are known). **Buying credits** (`src/lib/checkout.ts`, `src/components/BuyCredits.tsx`): 20 credits for US$5 and 50 for US$10 (`src/lib/credits.ts`, with the free amounts), through Paddle's checkout over the page; HintWise is the seller, Paddle the Merchant of Record. "Buy more credits" under "Use my N credits", "Buy credits" in the out-of-credits notice, and `photo2pgn.hintwise.org/pricing` open the packs. Nothing is for sale until the build has `VITE_PADDLE_CLIENT_TOKEN` and a `pri_…` price id per pack (`VITE_PADDLE_PRICE_PACK_20`, `VITE_PADDLE_PRICE_PACK_50`). The token's prefix picks the account (`live_…` live, `test_…` sandbox); `VITE_PADDLE_ENV` is optional, and if it disagrees with the token (or a price is not a `pri_` id) nothing is for sale and admins see which setting is wrong (owner, 15 Nov). With all of them set, only admins can buy until `VITE_PADDLE_OPEN=yes` (15 Nov, Paddle's advice: no live sales before verification and the live test); everyone else still sees "Coming soon". Until then the packs are public at `/pricing` (and the footer's Pricing link) with "Coming soon" buttons, and admins also see why (owner, 15 Nov). Credits for a sale are still added by an admin, now from the admin panel (28 Nov, `src/components/AdminPayments.tsx`): **"Payments to grant"**, under "Admin: add credits", lists the Paddle payments not yet marked done, newest first, with when, the pack and credits, the account the checkout named (the account's email from the transaction's `custom_data.email`, and its `user_id`), what was paid (Paddle's total and currency; "Amount not recorded" when the record lacks it) and the Paddle transaction and customer ids. A payment under the pack's list price is flagged "Paid less than the list price": a total of 0, any discount, or a price before tax under the list price (the webhook keeps Paddle's `subtotal` and `discount` beside the total since review r2; the total includes the tax added at checkout, so it is never compared with the list price). "Grant and mark done" adds the pack's credits to that email through `credits-grant` and then marks the payment done; for a payment under the list price, or one whose amount is not recorded, in another currency or recorded before the pre-tax amounts were kept, it first asks, naming the amount paid. If `credits-grant` refused the grant, the payment stays open and the panel says why. If it is not known whether the credits went in (a dropped connection, a server error, an answer without a balance), the panel says so and offers only "Mark done", and names the time to wait until (the claim plus two minutes, when the grant has certainly landed) before checking the balance or adding credits by hand; with no answer at all it says to refresh in two minutes and follow what the row then says. It never says the credits were not added when it cannot know. Every time in the panel, the browser's own messages and the server's, is in the admin's time zone with the zone named (the panel sends its zone in `x-time-zone`). "Mark done" (after a confirmation) is for a sale with no pack, no account email, or one handled another way, after adding any credits by hand above. The email a buyer types in Paddle's own form is not in the record (the webhook would need Paddle's API for it); look it up in Paddle by the transaction id. The terms, refund and privacy pages are published (15 Nov) from `public/` at `/terms`, `/refunds`, `/privacy`, linked from the page footer (with a Contact link, `builder@hintwise.org`) and the packs. Still to do when the Paddle account exists: those settings, and raising the app's spending caps on the gateway.

## What is stored, and where

- **Your photos** go from your browser to Claude to be read and are not kept, with one exception: when you are signed in and the HintWise reader (below) is running, your photos wait on HintWise's server (Netlify Blobs) until Claude Code on the HintWise owner's computer reads them. They are deleted once read, and at the latest after a day. The reading waits there too until your browser collects it into My games (at most a day). With your own API key, photos never go to HintWise's server.
- **Your games** (what was read, your corrections and notes, and the PGN, never the photos) are kept in this browser. When you are signed in they are also kept in your HintWise account, in Supabase (US East), where only you can see them. Delete a game from My games.
- **Your account**, if you sign in: your email address, kept by HintWise sign-in in Supabase (US East). It is one account for every HintWise app.
- **Lichess:** "Open in Lichess" imports the game there, and imported games are public on Lichess. Nothing is sent to Lichess or Chess.com unless you press their button.
- **Delete my account:** sign in, choose your email address at the top right (on a phone, the round badge with its initial) to open the account panel, and choose "Delete my account". It deletes your account and your data in every HintWise app, saved games included.

## An honest limitation

A sheet is only as good as its writing. The engine finds the legal game that fits what Claude read, but a wrong move is caught only when it makes a later move impossible. Two different moves can lead to the same position (6. Bc4 or 6. Qa3 then 7. Qb3, say), or a misread move can be legal and leave every later move legal too (6. Bc4 written so it reads "a5" may become 6. a3), and then only the photo can tell. Every move that was not played exactly as read is flagged for you. Very faint, torn or crossed-out pages, and games recorded in descriptive notation, read less well.

## How bad handwriting is handled

Claude transcribes what it sees, with `_` for characters it cannot make out and up to five alternative readings for unclear moves. `src/lib/repair.ts` then searches for the cheapest legal game that fits the readings:

- **Readings, cheapest first:** the primary reading, one of Claude's alternatives, or the move as written in the sheet's language (piece letters in 15 languages).
- **Near misses:** a legal move one or two misread characters away (5/6, 3/8, c/e, a/d and so on count as easy confusions).
- **Guesses:** any legal move, priced by distance from what was read. A small bias favours natural moves (recaptures, captures, checks), which settles blank cells, even three in a row.
- **Backtracking:** when a move cannot be fitted cheaply, the engine reconsiders earlier moves that could be to blame: the same side's moves with that piece, and the last four plies. It tries every legal move there, even for a clearly written move, and replays the game after it.
- **Skipped or repeated moves:** when a player forgot to write a move, or wrote one twice, every later move sits in the other column. The engine also tries leaving a cell out, or inserting a missing move before it; the moves after it decide. You can do the same: type `e5 Nf6` to insert e5 before Nf6, or `-` to leave a cell out.
- **Wrong moves:** a player can write a legal move that was not the one played, or Claude can misread one into another legal move. The engine takes it as read until a later move becomes impossible, then backtracks to the moves that could be to blame and tries every legal move there; the change is flagged ("legal, but the moves after it only fit Bg4").
- **It never stops at a misreading:** it plays the best guess and goes on. Fixes that come in clusters, and fixes to clearly written moves, cost extra, so the explanation with the fewest scattered fixes wins. The only legal move is taken whatever the sheet says.
- **Confirmed or not:** a fix is "corrected" (amber) when at least the next two moves then fit as read, or it is the only legal move. Otherwise it is a "best guess" (red, dashed) for you to check, with the best guesses listed first: the moves the cheapest complete games play there, then the closest legal moves to what was read.
- **The only stops:** moves written after checkmate or stalemate, and a move you type that is not legal (your entry is final, so the game waits for you there).

The analysis runs in a Web Worker: well under a second on a clean sheet, about a second and a half on a hard one, and up to three seconds when the sheet stops making sense.

## For developers

### How a reading runs

```
own key:  browser ──────────────────────────────▶ api.anthropic.com
free:     browser ── session token ─▶ HintWise gateway (owner's key, caps) ─▶ Anthropic
reader:   browser ── session token ─▶ /api/convert ─▶ queue (Netlify Blobs)
                                                        ▲ list, claim │ photos, prompt, schema
          cli/pgn-worker.mjs (owner's machine) ─────────┘             ▼
             └─ claude -p (subscription) ─▶ reading ─▶ POST result ─▶ checked against the schema
          browser ── session token ─▶ GET /api/my-jobs ─▶ the reading ─▶ My games ─▶ DELETE /api/my-jobs/:id
```

The gateway passes only `model`, `max_tokens`, `system`, `messages` and `tools`, so Claude answers by calling one tool, `record_scoresheet`, whose input is checked against `src/lib/schema.ts`. Photos are shrunk in the browser to 1568 px and the request to under 1,000,000 bytes. The sign-in, gateway and account code in `src/lib/{supabase,auth,account,llm,signin-styles}.ts` is the HintWise platform template, unchanged apart from the app name.

The server side (Netlify Functions) is only the queue for the HintWise reader. It holds no Anthropic key. It needs a signed-in visitor (it asks Supabase Auth whose session token it was sent) and counts readings per person.

### The HintWise reader (your own machine)

Readings for signed-in people can be done by Claude Code on the owner's computer, on the Claude subscription. Set on Netlify `PGN_WORKER_TOKEN` (a long random value) and in `netlify.toml` `VITE_FREE_READER = "local-then-gateway"` (or `"local"`). Then, logged in to Claude Code with the subscription:

```sh
export PGN_WORKER_TOKEN=...            # same value as on Netlify
node cli/pgn-worker.mjs --site https://photo2pgn.hintwise.org --list    # what is waiting
node cli/pgn-worker.mjs --site https://photo2pgn.hintwise.org --once    # read it all, then exit
node cli/pgn-worker.mjs --site https://photo2pgn.hintwise.org           # keep watching (every 20 s)
```

- The CLI claims a job before reading it, for 15 minutes (`PGN_LEASE_MINUTES`); if it dies, the job goes back in the queue. Two machines can run it at once.
- `claude` runs with no tools at all and no hooks, plugins, MCP servers or CLAUDE.md (`--safe-mode`); the photos go in as image blocks, so text in a photo cannot make it run anything. It gets the site's own instructions and answer schema.
- It never bills per token: `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN` are removed from claude's environment, and the CLI stops if claude reports any API key in use (`--allow-api-key` overrides).
- A failed reading goes back in the queue up to 3 times, then the visitor sees an error and the reading is not counted.
- The CLI checks in each time it asks for work. A reader counts as running when it checked in within `PGN_READER_IDLE_SECONDS` (default 60; keep it above the CLI's `--interval`), or is reading a job whose lease has not ended.
- The page does not wait for a queued reading. It says to check back in 1–3 minutes, and asks for the person's readings (`GET /api/my-jobs`) on each visit and every 20 s while one is waiting (`src/lib/collect.ts`, `src/components/Readings.tsx`). A finished one is saved in My games under the job's id, so two devices collecting it at once save one game, and then forgotten on the server (`DELETE /api/my-jobs/:id`, which also cancels one still waiting). A failed one is shown until dismissed. A sheet sent from a Chess TD hand-off opens by itself when it is read, so it can be sent back.
- With `local-then-gateway`, a reading goes to the queue only while a reader is running; otherwise, when the queue is off or unreachable, or when the reader's own ceiling (`PGN_READER_*`) is reached, it goes through the gateway at once, and the gateway's count of the person's credits decides. With `local`, a job waits for a reader. Either way a job no reader picks up fails after `PGN_LOCAL_TIMEOUT_MINUTES` (default 30) and is not counted.
- Credits: a sheet costs one credit whichever way it is read (owner, 13 Nov). The platform counts a credit per gateway call and has no other way to take one (Plabs will not add one), so photo2pgn's server, with the person's own sign-in token, makes the smallest call the gateway counts (one output token, `PGN_CHARGE_MODEL`) when a read sheet is first delivered to them (`netlify/lib/gateway.ts`, `settle` in `handlers.ts`). It is taken once per sheet (the job's etag decides between two devices), a failed reading costs nothing, and a sheet is queued only while the person has a credit beyond the sheets of theirs already waiting (the gateway's free check mode); otherwise the page says the credits are spoken for and does not read it through the gateway instead. A person who ran out meanwhile still gets the game (logged), and a charge the gateway keeps refusing for another reason lets the game go after `PGN_CHARGE_GRACE_MINUTES`. `PGN_CHARGE_CREDITS=0` stops the charge.
- Open question for the owner: whether serving public visitors through a personal Claude subscription fits that subscription's terms. Check them before relying on this path for public traffic.
- To keep it running on a Mac, start it from a launchd agent or a `tmux` session. It keeps going through network blips and stops on setup problems (wrong token, missing `claude`).

### Chess TD hand-off

Chess TD (https://chesstd.hintwise.org) opens photo2pgn in a new tab to read one game:
`/?from=chesstd&v=1&ref=<16-32 chars>&return=<Chess TD URL>&event=&round=&board=&white=&black=&date=YYYY-MM-DD`.
A banner says whom the reading is for, Chess TD's pairing fills the game details, and once the game is checked
"Send to Chess TD" returns `{type: "photo2pgn/result", v: 1, ref, pgn, white, black, result, warnings: [{ply, kind, text}]}`
(`kind` is `filled`, `unsure`, `illegal` or `skipped`; `ply` counts half-moves of the PGN from 1):

- by `postMessage` to the tab that opened it, to the return URL's origin only, waiting 3 s for `{type: "photo2pgn/received", ref}` from that origin;
- otherwise by going to the return URL with `photo2pgn=<base64url(JSON)>` in its hash (never sent to a server), up to 16 KB.

The return URL counts only on an allowed origin (`RETURN_ORIGINS` in `src/lib/handoff.ts`: Chess TD, and localhost 5173 and 4173 for development). The hand-off is kept in this browser for a day, so it survives signing in. Cancel sends `{type: "photo2pgn/cancel", ref}`. The site sends no `Cross-Origin-Opener-Policy`, which would cut `window.opener`.

### Settings

Build (`netlify.toml`, all public):

| Variable | Default | Meaning |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | HintWise's | Sign-in and the gateway (public by design) |
| `VITE_FREE_READER` | `local-then-gateway` (owner, 13 Nov: the HintWise reader reads everyone's sheets for now) | `gateway`, `local` or `local-then-gateway` |

Netlify Functions (only needed for the HintWise reader; every name starts with `PGN_`, so nothing meant for other tools is picked up):

| Variable | Default | Meaning |
|---|---|---|
| `PGN_WORKER_TOKEN` | unset | Bearer token for the CLI endpoints. Unset: the queue is off |
| `PGN_READER_PER_DAY` / `_PER_WEEK` / `_GLOBAL_PER_DAY` | 3 / 10 / 100 | Readings by the HintWise reader per person per UTC day and ISO week, and for everyone per day |
| `PGN_LOCAL_TIMEOUT_MINUTES` | `30` | A job no reader picks up fails after this long, and is not counted |
| `PGN_LEASE_MINUTES` | `15` | How long a claimed job is reserved for one CLI reader |
| `PGN_READER_IDLE_SECONDS` | `60` | No check-in from a CLI reader for this long: it counts as not running |
| `PGN_CHARGE_CREDITS` | on | `0` stops taking a credit for sheets the HintWise reader read |
| `PGN_CHARGE_MODEL` | `claude-opus-5-5` | The model of the one-token gateway call that takes the credit |
| `PGN_CHARGE_GRACE_MINUTES` | `10` | A charge the gateway keeps refusing (not "out of credits") stops holding the game back after this long |
| `PGN_MAX_IMAGES`, `PGN_MAX_IMAGE_BYTES` | `2`, `2000000` | Pages per game, and the largest photo |

The gateway's caps (each person's credits) with the owner's key are set by the owner in the platform, not here.

### Develop

```sh
npm install
npm run dev        # the app; /api/* is served in memory (PGN_DEV_USER=me accepts the token "dev")
npm run check      # lint, typecheck, tests with coverage (85% minimum), build
npm run e2e        # Playwright walkthrough against vite preview, Anthropic faked in the page
```

Tests never touch the network: the template modules take fakes, the CLI tests use `dev/fake-claude.mjs`, and the walkthrough fakes api.anthropic.com in the browser. Sign-in only works on https://photo2pgn.hintwise.org.

### Layout

| Path | What |
|---|---|
| `src/lib/schema.ts`, `prompt.ts` | What Claude returns, and how it is asked (shared by the browser and the CLI reader) |
| `src/lib/read.ts`, `reading.ts`, `access.ts` | The reading: own key, gateway, or the queue with fallback; error messages; which ways in to offer, and out of credits |
| `src/lib/notation.ts`, `repair.ts` | Cleaning handwritten moves; the search that repairs misreadings |
| `src/lib/pgn.ts`, `export.ts` | PGN export; Lichess import, email, share sheet |
| `src/lib/batch.ts` | Several sheets at once: one game each, two at a time, saved in My games |
| `src/lib/library.ts` | My games: this device, plus the HintWise account when signed in |
| `src/assets/logo.svg`, `public/icons/` | The logo (favicon inlined in `index.html` and the terms, refund and privacy pages, header, install page) and the app icons made from it |
| `src/lib/image.ts`, `shared.ts`, `install.ts` | Photo shrinking, turning and cropping; photos shared in from the gallery; installing the app |
| `public/hw-events.js`, `src/lib/analytics.ts` | HintWise first-party analytics: the platform's script copied byte for byte (tag in `index.html` and the terms, refund and privacy pages), and the app's three events (`read_started`, `pgn_exported`, `demo_opened`; counts and kinds only) |
| `public/sw.js`, `public/manifest.webmanifest` | Installable app: offline shell and the Android share target |
| `src/lib/{supabase,auth,account,llm,signin-styles}.ts` | HintWise platform template: sign-in, account deletion, model calls |
| `src/components/` | Upload, sign-in, review, board |
| `netlify/lib/`, `netlify/functions/` | The HintWise reader queue; the Paddle webhook and the admin panel's payments (`admin-payments.ts`) |
| `cli/pgn-worker.mjs` | The CLI reader |
| `supabase/migrations/` | 0001 registers the app with the gateway; 0002 adds `app_photo2pgn.games` (own rows only) |
| `dev/`, `e2e/`, `tests/` | Dev API, fake `claude`; Playwright; vitest |

The chess pieces are Cburnett's from Wikimedia Commons, used under the 3-clause BSD licence (`src/assets/pieces/LICENSE.txt`, served as `/piece-images-license.txt`). The board colours are chess-analyzer's "Walnut wood".

## Paddle purchases

`POST /api/paddle-webhook` records each `transaction.completed` (one record per transaction id, in the `payments` blob store), except another app's sale, which is answered 200 and not kept: one whose `custom_data.app` is a non-empty string other than `photo2pgn` (`PADDLE_APP_TAG` in `src/lib/credits.ts`, which the checkout sends; mychessmaster.net, on the same Paddle account, tags its own), or an untagged one that carries a `subscription_id` (photo2pgn sells only one-time packs). A `photo2pgn` tag always keeps the sale, and an untagged one-time sale is kept. The webhook never grants credits. Set on Netlify `PGN_PADDLE_WEBHOOK_SECRET` (the notification destination's secret, not the API key) and a price id per pack, `PGN_PADDLE_PRICE_PACK_20` and `PGN_PADDLE_PRICE_PACK_50`. Only Paddle's servers get in: their addresses come from `https://api.paddle.com/ips` (`data.ipv4_cidrs`, never hard-coded, kept an hour); any other sender gets a 403, and a 503 if the list cannot be fetched, so Paddle retries. The signature is checked on the raw body; a bad one gets a 401 so Paddle retries. Admins add the credits from the admin panel's "Payments to grant" (above), through photo2pgn's own routes (`netlify/lib/admin-payments.ts`): `GET /api/admin/payments` lists what is still owed, newest first; `POST /api/admin/payments/:id/grant` adds the pack's credits through `credits-grant` and then marks the payment granted; `POST /api/admin/payments/:id/granted` only marks it (a second mark changes nothing). Each takes the admin's own sign-in token (`Authorization: Bearer`), which the function sends to the gateway's check mode (`{ app, check: true }`): only an answer with `admin: true` gets in (no token or an expired one 401, anyone else 403, the gateway unreachable 503), and `credits-grant`, called with the same token, checks the admin again and logs them as the actor. No service key and no Anthropic key are involved. Grant first, then mark. While a grant runs the payment carries a claim (`grantStartedAt`, taken with the record's etag, which stops two clicks or two admins granting it twice; a record with no etag is never claimed, and the grant answers 503 `unguarded`). `credits-grant` adds the credits every time it is called, so the claim is given back only when it certainly wrote nothing: an answer with status 400, 401, 403 or 404. A thrown fetch, a 500 (also `database`, which is what supabase-js reports when the answer from a committed call is lost), any other 5xx or a 2xx without a balance keeps the claim, and the payment is offered only for "Mark done", after checking the balance; so is one whose mark failed after the credits went in. "Mark done" waits while a claim is younger than two minutes (409 `grant_running`), and a grant that finds the payment marked meanwhile (by the worker route) says so (`markedMeanwhile`). The list reads the records a few at a time; one that cannot be read is left out and counted (`unreadable`), and a store error is a JSON 503. The owner's worker-token routes are unchanged: `GET /api/worker/payments` (Bearer `PGN_WORKER_TOKEN`) lists what is still owed, oldest first, and `POST /api/worker/payments/:id/granted` marks one done.
