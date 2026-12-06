# DevFest Kochi 2026

Website for DevFest Kochi 2026, run by GDG Cochin. It has the event details, speakers, agenda, tracks, a look back at past editions, an attendee badge maker, the FAQ and the talk draw for the stage screen.

Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. Motion and Lenis handle animation and smooth scrolling, and the stickers in the hero use React Three Fiber. The pages are prerendered; the only server code is the game leaderboard's API routes, which store scores in Upstash Redis.

## Running it locally

You need Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Then open http://localhost:3000.

Other commands:

- `npm run lint` checks the code with ESLint.
- `npm test` checks that recorded game runs replay exactly, and that edited ones don't (Node.js 22 or later).
- `npm run build` builds the site. The build downloads the Malayalam font from Google Fonts, so it needs internet access.
- `npm run start` serves that build locally so you can check it before deploying.

## Where things are

- `src/app/` has the layout, 404 page, fonts, global styles and the link preview image. The public pages live in `src/app/(site)/`: the home page, `/speakers`, `/team`, `/badge` and `/faq`, which share the nav and footer. Each page sets its own title, description and canonical URL with `pageMeta` (`src/app/page-meta.ts`). A new page also goes in `src/components/site-pages.ts`, which feeds the nav, the "Keep exploring" cards and the sitemap.
- `src/components/` has each section and the interactive bits.
- `src/content/` holds the text and data shown on the site as JSON.
- `public/` has the images: Kochi illustrations, culture stickers, past event photos and speaker photos.

## Updating content

Most of the site is edited without touching code. The event details, speakers, agenda, tracks, past editions timeline, film roll photos and FAQ all come from JSON files in `src/content/`.

The easiest way to edit them is [Pages CMS](https://app.pagescms.org). Sign in with GitHub, open this repository and edit the forms. Saving commits straight to `main`. Speaker photos you upload there go into `public/speakers/`. The form fields are defined in `.pages.yml`.

The Team section has two lists: **Organizers** (`organizers.json`) is always shown, and **Volunteers** (`team.json`, photos in `public/team/`, about 600px square) shows the first 12 (the home page shows 2 and a "+N" link) with a "Show all" button for the rest, in the order of the list.

You can also edit the JSON by hand and open a pull request.

Please confirm dates, ticket links, the agenda and speaker details with the organising team before publishing them.

## Glitch in Kochi

The 404 ferry is drawn in `src/components/FerryArt.tsx`, apart from the site's `ferry.svg`. On the 404 page, tapping the ferry (or the sign that says the page missed it) opens Glitch in Kochi, a pixel platformer. As the hint, the ferry flies about (it holds still under the pointer) and the word "ferry" on the sign glitches every few seconds. The 404 page frames the original `/game` (Chaya and Monsoon, optional sign-in), so the easter egg plays as it always did. The game also has its own public page, `/glitch`, served at `glitch.devfestkochi.in` (and the `glitch.devfest.kochi.in` alias). There players must **sign in with Google** before playing and only **Monsoon** is offered, so every run can be ranked. `/game` is also used by organiser replays. The code is in `src/game/`: `engine.js` is the game itself (canvas drawing, physics, levels, saves, replays), `GameScreen.tsx` mounts it, and `game.css` styles its menus. React only renders the game's elements once; the engine runs everything after that. `src/app/glitch/page.tsx` chooses the standalone rules, and `src/proxy.ts` maps the subdomain's root to it.

- Only finished **Monsoon** (hard) runs score points. Chaya mode has checkpoints and is unranked.
- In Monsoon, dying restarts the stop: its monsters come back, and whatever you picked up there (including its Launch Key) is lost. Quitting and continuing restarts the stop too, and counts as a death.
- A finished run is posted by **Sign in with Google**, with no other step: it appears under the account's first name (a name box only shows if that name can't be used). Each account has one entry, its best run. What's stored is described on `/privacy`; keep that page in step with the code.
- The board closes **6 December 2026, 4:30 PM IST** unless organisers change it. That is the default in `src/lib/leaderboard.ts` and `.env.example`; a closing time already saved on `/organisers` wins, so change it there if the board was given an earlier one. There are surprise gifts at DevFest; who gets them isn't decided yet.
- The challenge poster ends in a white strip with the GDG Kochi and DevFest Kochi logos (`public/brand/`).
- The leaderboard screen lists the top 20. A device that has posted also sees its own place under the list: posting gives it a random code, which it sends to `POST /api/standing`. Posters of ranks past 20 say "beat my score" instead of the rank.
- The board is cached: 30 seconds at the edge (up to 90 while it refreshes) and 30 seconds in the game. The game also keeps the last board on the device and shows it at once while fetching a newer one. A player's own post and place show at once.
- The closing time isn't shown in the game for now; the board still closes then.
- The game's text uses the fan-made font "Pokemon Fire Red" by KaelinT (CC BY-SA 3.0, `src/app/fonts/pokemon-fire-red.LICENSE.txt`). Canvas labels are 16px so each font pixel lands on one game pixel.
- The score formula is in `src/game/score.mjs`, used by both the game and the server. If you change the levels, update the limits there too.
- Each Monsoon run gets a random seed from the server when it starts, and the game records the buttons pressed at each step of the game (120 a second), across saves and continues. The recording is posted with the score, and the server replays it through the game (`src/lib/replay.ts`) and ranks what the replay produces; the totals the browser sends aren't used. A run that can't be verified isn't posted, and the player is only told that. The server keeps the recording of each account's best run, and organisers can replay it too (below).
- The game plays out the same on every browser, so a recording always replays the same way. Anything that changes gameplay must stay that way: use `dsin`/`dcos` and `grand()` in `src/game/engine.js`, not `Math.sin`, `Math.cos`, `Math.hypot`, `Math.atan2` or `Math.random` (those are fine for looks, like particles). If you change the levels or physics, recordings made before the change stop matching; change `GAME` in the game too, so the organiser page says why.
- The server is `src/app/api/` and `src/lib/`.

### For organisers

Open `/organisers` and enter the organiser key. You can see the top 100 with their names and emails, change the closing time, and remove an entry (which also blocks that account).

**Before giving out gifts**, check the top 10. The server works out each score, accepts each run once and rejects impossible numbers, but the game runs in the player's browser, so the numbers it posts could be made up. To catch that:

- **Check top 10** (or **Check** on one entry) replays each run's recording in your browser, without drawing it, and compares the result with the posted time, deaths, chips, gems, stomps and score. It takes a second or two per run.
  - **✓ replay matches**: the posted score is what playing the game with those button presses produces.
  - **✗ replay doesn't match**: the list of differences says what's wrong. Edited totals, an edited save, an edited recording or a recording from a different run all end up here.
  - **✗ can't check**: no recording (someone playing an old copy of the game, or a run started before recordings were added), a damaged recording, or a run registered before seeds existed. That isn't proof of cheating, but nothing backs the score up either.
- **Watch** plays the run in the game, as it happened, at 1x, 4x or 8x, and shows the same verdict at the end.

Removing an entry is always your decision; nothing is removed automatically. What a match can't tell you: a recording made by a bot, or by someone playing in slow motion with a tool and stitching together the best attempts, replays just as well as a person's. Watch the top runs for play that looks inhumanly precise. The flags (very fast, perfect run, no recording) are also reasons to look twice, not proof. One person with several Google accounts can still enter more than once, so if in doubt, ask a winner to play a stop in front of you.

Names, emails and run recordings are deleted automatically 30 days after the board closes, along with the board itself. Copy anything you need from the page before then. IP addresses and device details are not stored (entries posted before this change had them; they are no longer shown, are dropped if that player posts again, and are deleted with the board in any case). Rate limits count requests per address using a hash of it, in keys that expire within a day.

## Pitch a talk

`/pitch` is the big screen for the talk draw, made to sit in the slides: the wheel with everyone in the draw and how many are in, and then the one person it picks, full screen with their pitch timer. Only one person speaks, so there is one spin. People enter at `/pitch/join` (put a QR code to it on a slide), where someone enters a name, a talk title and a short pitch. One device can enter once. None of these pages is linked from the site or indexed.

The big screen has no controls at all, so nobody types a key in front of the hall. An organiser runs it from `/pitch/admin` on a phone, after entering the organiser key (the same `ORGANISER_KEY` as `/organisers`, remembered on that phone until **Lock**). The screen follows within about two seconds.

On `/pitch/admin`:

- **Spin the wheel**: the server picks the speaker at random, and the big screen turns its wheel to them. Once someone is picked the wheel won't spin again, unless they are put back or skipped.
- With someone on stage, their pitch text is shown, then **Start the pitch** with 1, 2 or 3 minutes or **Custom** (15 seconds to 30 minutes; the phone remembers the last time used). The picked person pitches the talk themselves while the countdown runs on the big screen: **Pause** / **Resume**, **+30 s**, and **Done: end the talk** when they finish. The screen beeps for the last five seconds and sounds at the end; click anywhere on it once so the browser allows sound.
- **Not here? Pick someone else** (they leave the draw and the wheel spins again), **Put back in the draw**, **Close entries** / **Open entries**, **Show pitches**, **Remove** beside an entry and **Clear the draw**.

The talk screen shows the speaker over a photo: put one at `public/pitch/stage-bg.jpg` (or `.png` / `.webp`; landscape, about 1920×1080). A dark fade keeps the words readable over any photo. Without one it uses the site's look: paper, the track stickers and the `{ }` braces around the name.

The phone someone entered from keeps checking the draw while the page is open, and switches to "You're up!" with a buzz once the wheel lands on them, so they know to come up.

- Names and talk titles are public on that screen. Pitch texts are only ever sent behind the organiser key.
- Entries are kept in the same Upstash database as the leaderboard, under keys of their own, and are deleted 30 days after the last change. Preview and local runs get their own draw, like the leaderboard.
- It needs nothing beyond the leaderboard's database and `ORGANISER_KEY`. Without them the screen says the draw is offline.

## Deploying

Deploy on Vercel with the Next.js preset and its default build settings. If the project was set up with the output folder `out`, remove that override.

For the leaderboard:

1. **Database:** add **Upstash for Redis** from the project's Storage tab and connect it. That sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. **Google sign-in:** in the [Google Cloud console](https://console.cloud.google.com/auth/clients), set up the consent screen (external, then **publish** it, or only test users can sign in) and create an OAuth client of type *Web application*. Add every address the site runs on under *Authorised JavaScript origins*, such as `https://devfestkochi.in`, `https://glitch.devfestkochi.in` (and `https://glitch.devfest.kochi.in` if you use that alias), plus `http://localhost` and `http://localhost:3000` for local testing. Set the client id as `GOOGLE_CLIENT_ID`.
3. **Organisers:** set `ORGANISER_KEY` to a long random password.
4. Redeploy.
5. **Keep the database up:** in the Vercel firewall, rate limit `/api/` (300 requests a minute per IP is plenty). In Upstash, use pay-as-you-go with a budget limit rather than the free tier's monthly cap, and turn on usage alerts.

Without these the main site still works and `/game` stays playable, but the leaderboard shows as offline and the public `/glitch` page asks players to come back later. Preview deployments keep separate scores, and Google sign-in only works on them if their address is listed. Google blocks sign-in inside some apps' built-in browsers (Instagram, for one); players there need to open the site in Chrome or Safari.

### Glitch in Kochi subdomain

The public game is served at the root of `glitch.devfestkochi.in` by `src/proxy.ts`; the `glitch.devfest.kochi.in` spelling is accepted too. The main site keeps working at `/glitch` for the 404 page's frame and for local testing.

1. **Vercel:** open the project's **Settings → Domains**, add `glitch.devfestkochi.in` (and `glitch.devfest.kochi.in` if that is the address you want), and copy the DNS record Vercel shows.
2. **DNS:** in the zone for the domain, add the record Vercel asked for. For `devfestkochi.in` (Cloudflare) that is a `CNAME` named `glitch` pointing at the Vercel target, set to **DNS only** (grey cloud). For `devfest.kochi.in` the zone is at DomainEasy, so add the same `CNAME` there. Wait for Vercel to issue the certificate.
3. **Google client:** in [Google Cloud console → Credentials](https://console.cloud.google.com/apis/credentials), open the *Web application* OAuth client used by `GOOGLE_CLIENT_ID`, add `https://glitch.devfestkochi.in` (and `https://glitch.devfest.kochi.in` if used) under **Authorised JavaScript origins**, and save. Sign-in uses Google Identity Services, so there is no redirect URI to add.
4. **Check:** open the subdomain root. It should show the game's Google sign-in gate, and after signing in only Monsoon should be playable. The leaderboard API and `/privacy` stay on the same deployment.
5. If you choose another hostname, add it to `GLITCH_HOSTS` in `src/proxy.ts`; otherwise the root shows the main site.

The main site expects to live at the root of its domain.

## Credits

The Google Sans and Google Sans Code fonts, the GDG logo, and the DevFest 2026 shapes and colours come from Google's DevFest 2026 brand kit. They belong to Google and are used under the Google Developer Groups brand guidelines. Noto Sans Malayalam is loaded from Google Fonts.

Everything else, including the Kochi illustrations and the event photos, belongs to GDG Cochin.
