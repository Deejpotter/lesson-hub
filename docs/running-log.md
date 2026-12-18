# Running log

Append only. One dated, timed entry per piece of work: asked, did, found, decided and why, mistakes, and where it stands.

## 1. Project started and plan drafted (17 Dec 2026, evening)

**Asked:** Daniel: "make the project a generic lesson video style site, like linkedin learning or pluralsight where you can self host it and upload your own content to watch and do lessons and ask test questions etc." / "Make sure you plan it well and make it secure etc." / a public repo on his deejpotter GitHub, but "don't make the content public" (UR-1 to UR-8).

**Did:** Wrote `docs/plan.md` and `docs/requirements.md`. Read the sources the plan cites (OWASP authentication and file upload cheat sheets, Better Auth 2FA and rate limit docs, Next.js self-hosting guide, MDN range requests) and checked existing open-source platforms (Frappe Learning, Moodle, LearnHouse). Picked package versions at least two weeks old. Day Planner: project `lesson-hub` (Personal space), task f0df0057 "lesson-hub: write and review the project plan".

**Found:** Frappe Learning already covers most of v1; building is still chosen because the project itself is the goal (plan section 2).

**Decided and why:** Next.js 16 + Better Auth + SQLite/Drizzle + media on a volume, one Docker image (plan section 3): smallest stack that does sign-in, 2FA, uploads and streaming without outside services.

**Mistakes:** An earlier start built a static site with private lesson content baked in; it was deleted before anything was committed, because the repo will be public and the site needs uploads.

**Next (for the session that picks this up):**
1. Independent review of `docs/plan.md` by a subagent given only the plan; fix; second review; fix. Log what each changed here.
2. Ask Daniel the open decisions in plan section 12 (licence, where to host first, name).
3. After his approval: tick task f0df0057, create the public repo `Deejpotter/lesson-hub` with `gh`, then build milestone by milestone (one Day Planner task each). Commit and push only when Daniel says.

## 2. Repo created and pushed (17 Dec 2026, evening)

**Asked:** Daniel: "can you make the repo for me and push it so I can clone it here" (UR-7).

**Did:** Added `README.md` and `.gitignore` (blocks `.env`, `data/`, databases and media). Checked the docs hold nothing private. Created the public repo https://github.com/Deejpotter/lesson-hub and pushed `main` (commit 795ba07).

**Decided and why:** No licence file yet: it's still an open decision (plan section 12).

**Mistakes:** None.

**Meant:** Daniel can clone it on his home PC. The plan review is still next.

## 3. Plan simplified and second draft written (17 Dec 2026, evening)

**Asked:** Daniel: share an understanding of the project and a plan as a senior engineer, with "SIMPLICITY" first: "adding more lines adds more possible security holes". Then, discussing each cut: "I don't want to make it not user-friendly"; "Share your logic then you decide. Act as a teacher"; "use best practices around auth. Maybe use betterauth?"; "If this is going to be public for other people to use for themselves" (UR-9 to UR-12).

**Did:** Reviewed the first draft against simplicity and friendliness, went through the cuts with Daniel, checked each decision against official docs (Cloudflare limits, terms and tunnel Access settings; Better Auth options, admin plugin and rate limit; OWASP CSRF; Next.js CSP and server actions; NIST SP 800-63B-4; react-markdown). Rewrote `docs/plan.md` as a second draft and added UR-9 to UR-12.

**Found:**
- Cloudflare's Free plan rejects request bodies over 100 MB, so single-request video uploads fail through a tunnel.
- Cloudflare's CDN terms (Free, Pro, Business) don't allow serving video without its paid video products, so a public Cloudflare hostname is the wrong front door for this app.
- A Cloudflare Tunnel alone doesn't check Access tokens; the tunnel's "Protect with Access" setting does.
- NIST now requires 15-character minimum passwords when there's no second factor.
- Next.js server actions skip the Origin check when no Origin header is sent; browsers send one on POST, so CSRF is still covered for browsers.
- The first draft had no way to recover a forgotten password.

**Decided and why:** ffmpeg replaced by browser-side length, thumbnail and playability checks; uploads in 50 MB pieces with an offset rule; first admin by a logged invite link instead of `/setup`; Better Auth kept (Daniel's call, and needed because others will self-host); lesson and question types collapsed; sections kept; react-markdown replaces marked + sanitize-html; settings, audit log and help pages moved out of the database and UI. Considered and rejected no-auth behind Zero Trust (public repo, and Cloudflare's video terms). Full table in plan section 13. Estimate 33 h to 24 h.

**Mistakes:** I first suggested cutting invites and sections, and suggested Cloudflare Access as a front door before checking Cloudflare's video terms; both corrected after checking against friendliness and the docs.

**Next:** Daniel approves the second draft, then the open decisions (licence, first host) one at a time. Then milestone tasks in Day Planner and project setup. Nothing committed yet: commit and push only when Daniel says.

## 4. Plan approved (18 Dec 2026)

**Asked:** Daniel: "Approve it" (the second draft of `docs/plan.md`).

**Did:** Marked the plan approved, set UR-6 to "Partly (plan approved)", closed the plan task in Day Planner and created one task per stage (project setup through to release) in the `lesson-hub` project, each blocked by the one before.

**Next:** Open decisions one at a time: licence, then first host. Then project setup. Nothing committed yet: commit and push only when Daniel says.

## 5. Licence chosen: MIT (18 Dec 2026)

**Asked:** Daniel: "MIT".

**Did:** Added `LICENSE` (MIT, same text and holder name as Daniel's other repos), a Licence section in the README, and recorded the decision in plan section 14.

**Why:** MIT is the simplest and most common licence for self-hosted tools and lets anyone run their own copy (UR-12). AGPL-3.0 would only add value against a closed hosted fork, which isn't a real risk here.

**Next:** Open decision 2: where to host first. Nothing committed yet.

## 6. Hosting chosen: the NUC, same as the other apps (18 Dec 2026)

**Asked:** Daniel: "Straight on the NUC ... where dev is staging and then main is the live site, and they're pushed automatically from the logged in GitHub app", then "same as everything else".

**Did:** Read how Day Planner (`docs/DEPLOY-COOLIFY.md`), groceries and my-reader are deployed. Recorded the same setup in plan sections 11, 12 and 14: two Coolify apps, `dev` to staging and `main` to live, auto-deploy through the Coolify GitHub App, PR from `dev` to `main`. Project setup goes from 2 to 3 hours to cover it. Replaced the M0 to M6 codes with stage names everywhere at Daniel's request ("Use real names").

**Found:** The other apps are reached through the Cloudflare Tunnel. Cloudflare's CDN terms (re-checked 18 Dec 2026, last updated 14 Dec 2026) still say Free plans must use paid services such as the Developer Platform to serve video. R2 is part of the Developer Platform: free up to 10 GB, then US$0.0185 per GB-month from 1 Jan 2027, with no charge for downloads.

**Next:** Open decision 3: how video reaches the browser. Nothing committed yet.

## 7. Video storage chosen: Cloudflare R2 (18 Dec 2026)

**Asked:** Daniel: "Videos on R2", then "Make sure you're using my deejpotter account for this stuff, this is a personal project" (UR-14).

**Did:** Checked Cloudflare's R2 presigned URL docs and R2 pricing, and my-reader's R2 setting names. Wrote the design into plan sections 4, 7, 8, 9, 11, 13, 14, 15 and 16. Media stage goes from 5 to 7 hours; total 27.

**Found:**
- R2 presigned links support GET, HEAD, PUT and DELETE, expire after 1 second to 7 days, work only on the `r2.cloudflarestorage.com` host (not custom domains), and should be treated as bearer tokens.
- R2 Standard storage goes to US$0.0185 per GB-month on 1 Jan 2027; first 10 GB free; downloads free.

**Decided and why:**
- Uploads still go through the app in 50 MB pieces; the server copies the checked file to R2. Simpler than browser-to-R2 uploads: R2 keys stay on the server, no CORS rules, one upload path, and the file is checked before it reaches R2. Uploading through the tunnel isn't serving video, so the terms don't bar it (my reading of the terms).
- Playback: after the access checks, the app redirects to a presigned GET link valid for 3 hours; the bucket stays private.
- Only video and audio go to R2; images and captions stay on local disk.
- R2 is a setting (`STORAGE=r2`, `R2_*` names as in my-reader); other self-hosters keep local disk by default.
- Daniel's buckets: `lesson-hub` and `lesson-hub-staging` in his personal deejpotter Cloudflare account, one token per bucket with Object Read & Write only.

**Next:** All plan decisions are made. Next is project setup. Nothing committed yet: commit and push only when Daniel says.

## 8. Project setup: app scaffold, staging and live on the NUC (18 Dec 2026)

**Asked:** Daniel: "Make sure the app is fully set up and working". Taken as the project setup stage done end to end: a real app, checks, Docker, and staging and live running on the NUC.

**Did:**
- Created the app from the official Next.js 16.5.0 starter (`create-next-app`), trimmed it, and pinned every package to a version at least two weeks old (Next.js 16.5.0, React 19.3.1, TypeScript 6.0.3, ESLint 10.16.0, Vitest 5.1.2). `npm audit`: 0 vulnerabilities.
- Home page, `GET /api/health` (status and deployed commit), icon set, web manifest, Open Graph image, `noindex`, light and dark theme, basic security headers.
- Dockerfile (Node 24.24.0 slim, standalone output, non-root, app files read-only, writable `/data`, tini and curl for health checks, port 8310), `compose.yaml` for self-hosters, `.env.example`.
- CI on GitHub Actions (lint, typecheck, unit tests, build, audit, Docker build; actions pinned by commit) and Dependabot into `dev`. `SECURITY.md`, `AGENTS.md`, README run and develop sections.
- Created branch `dev`. In Coolify: project `lesson-hub` with `production` and `staging` environments; one Dockerfile app per environment through the `deejpotter-github` GitHub App, auto-deploy on, health check `/api/health`, 1 GB memory limit, persistent volume on `/data`, source commit passed to the build, its own `BETTER_AUTH_URL` and a freshly generated `BETTER_AUTH_SECRET` (stored only in Coolify).

**Checked:**
- Locally: lint, typecheck, tests (2), build all clean; the container ran healthy as user `nextjs`, could write `/data` but not its own code; every icon and manifest URL returned 200; page checked in the browser. Test container, volume and image removed afterwards.
- CI passed on `dev`.
- Staging (https://learn-staging.deejpotter.com): deploy finished; `/api/health` shows commit `b20bf1b`; security headers present; icons, manifest and Open Graph image return 200; page, tab title and icons checked in the browser with no console errors.

**Found:** `eslint-config-next` 16.5.0 pulls in ESLint plugins that still declare ESLint 9 as their peer; the official starter uses ESLint 10 anyway. npm only warns, and lint runs clean.

**Live (18 Dec 2026):** Daniel approved the merge ("Yes"). Merged PR #2 (`dev` → `main`, merge commit `d249995`); PR #1 closed itself as merged because its commit was included. Coolify auto-deployed `main` in about 6 minutes with no manual step. Checked https://learn.deejpotter.com: `/api/health` reports `d249995`; security headers present; page, icons, manifest and Open Graph image return 200; `noindex` set; page checked in the browser with no console errors.

**Next:** The sign-in stage (Better Auth).
