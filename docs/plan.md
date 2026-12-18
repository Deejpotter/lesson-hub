# lesson-hub: project plan

Status: second draft, approved by Daniel on 18 December 2026. Nothing is built yet. All decisions in section 14 are made; building can start. Section 13 lists what changed from the first draft and why.

## 1. Goal

A self-hosted course site in the style of LinkedIn Learning or Pluralsight. You run it on your own server, upload your own video and audio lessons, watch them, track progress and take quizzes.

- **Repo:** `Deejpotter/lesson-hub` on GitHub, **public**. Code only: no courses, media or personal data are ever committed.
- **Who it's for:** mostly Daniel, but the repo is public so anyone can run their own copy. So it must be safe to run on any network, by people who don't have Cloudflare Zero Trust or Tailscale in front of it. That is why it has its own sign-in.
- **Size:** one person or a small group (tens of users, not thousands).
- **Definition of done for v1:** every "Must" row in `docs/requirements.md` is met, the security checklist in section 9 passes, a security review finds nothing open, and a fresh install works from the README with one `docker compose up`.

## 2. Principles (how every decision below was made)

1. **Keep it simple.** Every line of code and every package is something that can break or be attacked. A feature earns its place only if v1 needs it.
2. **Don't make it less friendly.** When a cut would make the app harder to use, find a simpler way to keep the feature instead of dropping it (section 13 shows where this changed a decision).
3. **Use the platform.** The browser already plays media, shows captions and reads video length; Better Auth already does passwords, sessions and 2FA. Use those instead of writing our own.
4. **Official methods first.** Use documented options and APIs, not internal functions or workarounds.
5. **Deny by default.** Every page, action and route checks who you are first. Anything not allowed gets a 404.

### In v1
- Course catalogue, course pages with sections and lessons, and a lesson player for video and audio.
- A lesson can hold a video or audio file, a written part (Markdown) and quiz questions, in any mix.
- Player: speed control, resume where you left off, captions from WebVTT files, and a transcript beside the player that highlights the current line and jumps when clicked.
- Quizzes: questions with one or more correct answers, a pass mark, an explanation per question, attempts saved.
- Progress: lessons done, "continue learning", percent per course.
- Admin: create and order courses, sections and lessons; upload media with a preview thumbnail; draft or published; quiz builder; invite and manage users.
- Sign-in with email and password; authenticator-app 2FA, required for admins.
- One Docker image, one data volume.

### Not in v1 (later, in order)
1. Optional email (SMTP) so invites and "forgot password" can be emailed.
2. Passkeys (Better Auth plugin) as a password-free sign-in.
3. Converting uploads to adaptive streaming (HLS), as a separate background job.
4. Automatic captions (speech to text, run locally).
5. Notes, certificates, learning paths.
6. Sign-in with Google, Microsoft or GitHub.

## 3. Build or adopt?

Open-source platforms already exist. Frappe Learning has quizzes, video lessons and certificates and can be self-hosted [(Frappe, n.d.)](https://frappe.io/learning). Moodle has every LMS feature but a dated, heavy interface [(LearnHouse, n.d.)](https://www.learnhouse.app/blog/best-open-source-lms).

We're building because the project itself is the goal: a small, modern, self-hosted app Daniel understands end to end. If the aim were only to host lessons quickly, Frappe Learning would be faster.

## 4. How it fits together

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| RP[Reverse proxy<br/>Caddy, Traefik or nginx]
  RP -->|HTTP, private network| APP[lesson-hub container<br/>Next.js server, Node 24]
  APP --> DB[(SQLite database<br/>/data/app.db)]
  APP --> MEDIA[(Media files<br/>/data/media)]
  APP -.->|optional: STORAGE=r2| R2[(Cloudflare R2 bucket<br/>video and audio only)]
  B -.->|plays video from a short-lived link| R2
```

There is no ffmpeg on the server: the browser does the video work at upload time (see below).

**Stack**

| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router, server actions), React 19, TypeScript | One codebase for pages and server logic; Daniel knows it |
| Database | SQLite (WAL mode) through Drizzle ORM and better-sqlite3 | One file, no database server to run; plenty for a small group |
| Sign-in | Better Auth: email and password, admin plugin, two-factor plugin, built-in rate limiting (section 5) | A maintained library does the risky parts (hashing, sessions, 2FA) |
| Validation | Zod on every form, server action and route input | One schema per input, checked on the server |
| Markdown | `react-markdown` | Safe by default: it never renders raw HTML and strips `javascript:` links [(remarkjs, n.d.)](https://github.com/remarkjs/react-markdown). One package replaces `marked` + `sanitize-html` |
| Upload type check | `file-type` (reads the first bytes of the file) | Checks what a file really is, not what its name says |
| Video storage | Local disk by default; Cloudflare R2 as a setting, through the official AWS SDK for JavaScript (`@aws-sdk/client-s3`, `@aws-sdk/lib-storage`, `@aws-sdk/s3-request-presigner`), which Cloudflare documents for R2 [(Cloudflare, n.d., Presigned URLs)](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) | Lets a site behind Cloudflare serve video the way Cloudflare's terms allow (section 11) |
| Tests | Vitest, Playwright | Standard and fast |
| Hosting | Next.js standalone server in Docker behind a reverse proxy [(Vercel, 2026)](https://nextjs.org/docs/app/guides/self-hosting) | Runs anywhere Docker runs |

Package versions are pinned exactly and must be at least two weeks old when added; re-check the latest safe versions during project setup. Draft pins (17 Dec 2026): `next` 16.5.0, `react` 19.3.1, `better-auth` 1.7.29, `drizzle-orm` 0.45.4, `better-sqlite3` 13.2.0, `zod` 4.6.7, `file-type` 22.3.0, `react-markdown` (pick during project setup), `vitest` 5.1.2, `@playwright/test` 1.65.2, `typescript` 6.0.3.

### Uploading a video

The admin's browser does the media work before anything is sent, so the server never has to decode video:

1. The admin picks a file. The browser opens it locally in a hidden `<video>` (or `<audio>`) element.
2. **Length:** the browser reads the duration.
3. **Thumbnail:** the browser jumps to about 10% in, draws that frame onto a canvas and makes a JPEG. The admin sees it and can pick another moment.
4. **Format check:** if the browser can't play the file, the admin sees "This video may not play for some learners. MP4 (H.264) works everywhere." before waiting for the upload. They can still go ahead.
5. **Upload in 50 MB pieces.** Most reverse proxies and tunnels limit request size (Cloudflare's Free plan rejects requests over 100 MB [(Cloudflare, n.d., Error 413)](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/4xx-client-error/error-413/); nginx's default is 1 MB). Pieces work behind any of them, give a real progress bar, and let a dropped upload resume.

```mermaid
sequenceDiagram
  participant A as Admin browser
  participant S as lesson-hub
  participant D as Disk (/data)
  A->>S: Start upload (name, size, type) - server action
  S->>S: Admin with 2FA? Size under the limit? Type on the allowlist?
  S-->>A: upload id
  loop each 50 MB piece
    A->>S: PUT /api/uploads/<id>, header Upload-Offset: n
    S->>S: Same-origin request? Offset equals bytes received so far?
    alt offset wrong or over the declared size
      S-->>A: 409 with the correct offset (browser resumes from there)
    end
    S->>D: Append to /data/tmp/<id>.part (streamed, never held in memory)
  end
  S->>S: Last piece: read the first bytes (file-type), must match the allowlist
  alt not a real video, audio, caption or image file
    S->>D: Delete the temp file
    S-->>A: 415 "This file isn't a supported video or audio file"
  end
  S->>D: Move to /data/media/<id>.<ext>
  S-->>A: Done; thumbnail is uploaded the same way as a small image
```

The `Upload-Offset` rule (the server only accepts a piece that starts exactly where the file currently ends) is the core idea of the tus resumable-upload protocol, done in a few lines instead of adding two packages. Unfinished uploads older than 24 hours are deleted at start-up.

**Where the finished file goes.** One upload path for every install; only the last step differs:

- `STORAGE=local` (default): the checked file moves to `/data/media/<id>.<ext>`.
- `STORAGE=r2`: video and audio files are copied from `/data/tmp` to the R2 bucket under `<id>.<ext>`, then the local copy is deleted. Images and captions always stay on local disk: they're small and need no special handling.

Uploads always go through the app, never straight from the browser to R2. That keeps the R2 keys on the server, needs no CORS rules on the bucket, and the file is checked before it reaches R2. The browser never talks to R2 except to play a video.

### Watching a lesson

```mermaid
sequenceDiagram
  participant L as Learner browser
  participant S as lesson-hub
  L->>S: GET /lessons/<id> (session cookie)
  S->>S: Signed in? Course published (or admin)? Deny by default
  S-->>L: Page with player, transcript, course contents
  L->>S: GET /api/media/<media id>, Range: bytes=...
  S->>S: Same checks; look the file up by id, never by path
  alt not allowed or not found
    S-->>L: 404 (doesn't reveal whether it exists)
  end
  S-->>L: 206 Partial Content (one range only)
  loop every 15 seconds, on pause and at the end
    L->>S: Save position (server action)
  end
```

With `STORAGE=r2`, the last step changes: after the same checks, `/api/media/<id>` answers with a redirect to a presigned R2 link for that one file, valid for 3 hours. R2 handles seeking. The bucket stays private: there's no public URL, and a link works only for that file until it expires. If a link expires mid-lesson, the player asks the app for a fresh one and carries on from the same spot.

Captions use the browser's own `<track>` support. The transcript is built from the same captions in the browser (`TextTrack.cues`): no caption parser on the server.

### Data model

```mermaid
classDiagram
  class User { Better Auth user: id; name; email; role (admin|user); banned; twoFactorEnabled; playbackRate; autoplayNext }
  class Invite { id; email; role; tokenHash; expiresAt; usedAt; createdBy }
  class Course { id; slug; title; summary; coverMediaId; status (draft|published); position }
  class Section { id; courseId; title; position }
  class Lesson { id; sectionId; title; summary; position; mediaId; captionsMediaId; body; passMark }
  class Media { id; kind (video|audio|image|captions); ext; mimeType; sizeBytes; receivedBytes; status (uploading|ready); durationSec; posterMediaId; createdBy }
  class Question { id; lessonId; prompt; explanation; position }
  class Choice { id; questionId; text; correct; position }
  class Attempt { id; userId; lessonId; score; passed; answers (json); createdAt }
  class Progress { userId; lessonId; positionSec; completedAt; updatedAt }
  Course "1" --> "*" Section
  Section "1" --> "*" Lesson
  Lesson "1" --> "0..1" Media
  Lesson "1" --> "*" Question
  Question "1" --> "*" Choice
  User "1" --> "*" Attempt
  User "1" --> "*" Progress
```

Better Auth adds its own tables (session, account, verification, twoFactor, rateLimit). IDs are random, so one id can't be used to guess another.

**Rules that keep the model small:**
- **No lesson type.** What a lesson shows depends on what it has: media, a body, questions, or any mix.
- **No question type.** A question with one correct choice shows round buttons; with several, tick boxes. True/false is a two-choice question (the builder has a "True/False" shortcut that adds both).
- **When a lesson counts as done:** if it has questions, passing the quiz; otherwise, if it has media, reaching 90% or the end; otherwise, the learner presses **Mark complete**.
- **Drafts live on courses only.** A draft course is invisible to learners on the server, not just hidden in the menu.

## 5. Sign-in (Better Auth)

| Need | How | Source |
|---|---|---|
| No open sign-up | `emailAndPassword.disableSignUp: true`. People join only by invite | [(Better Auth, n.d., Options)](https://better-auth.com/docs/reference/options) |
| Invites | Admin enters a name, email and role; the app shows a single-use link (random 32-byte token, stored as a SHA-256 hash, expires in 7 days). The invitee chooses a password; the server creates the account with the admin plugin's `createUser` | [(Better Auth, n.d., Admin)](https://better-auth.com/docs/plugins/admin) |
| First admin | On start-up, if no admin exists, the app writes a one-time admin invite link (expires in 24 hours) to its log. No `/setup` page and no setup token to configure. If it expires, restarting prints a new one, but only while no admin exists | |
| Locked-out sole admin | Restart with `ADMIN_RECOVERY=true`: the app logs a new admin invite link. Only someone who controls the server can do this | |
| Forgotten password (learner) | Admin uses **Set new password** (admin plugin `setUserPassword`) and passes it on; the learner changes it in Settings. Self-service reset arrives with optional email later | [(Better Auth, n.d., Admin)](https://better-auth.com/docs/plugins/admin) |
| Password rules | At least 15 characters, no forced symbols, max 128. The form suggests "three or four random words". NIST requires 15 for passwords used alone [(NIST, 2025)](https://pages.nist.gov/800-63-4/sp800-63b.html) | |
| 2FA | Two-factor plugin (authenticator app plus backup codes). `requireAdmin()` sends an admin without 2FA to set it up before any admin page works. Optional for learners | [(Better Auth, n.d., Two-factor)](https://www.better-auth.com/docs/plugins/2fa) |
| Rate limiting | Built in, with stricter defaults on sign-in and 2FA. Storage set to `database` so a restart doesn't reset counters | [(Better Auth, n.d., Rate limit)](https://better-auth.com/docs/concepts/rate-limit) |
| Real client IP | `advanced.ipAddress.ipAddressHeaders` is set from `CLIENT_IP_HEADER` (the one header your proxy sets, such as `x-real-ip`). If unset, it's `[]`: everyone shares one counter, which is safe but can lock out everyone during an attack. Never trust a header clients can set | [(Better Auth, n.d., Rate limit)](https://better-auth.com/docs/concepts/rate-limit) |
| Sessions | Better Auth defaults: database sessions, httpOnly, SameSite=Lax, Secure cookies over HTTPS; 7-day sliding expiry. Changing password or 2FA asks for the current password | |
| Banning and removing | Admin plugin `banUser`; deleting a user deletes their progress and attempts | |

Email addresses are only a sign-in name: v1 never sends email. No breached-password check, because it would call an outside service.

**Access checks:** every page, server action and route handler starts with `requireUser()` or `requireAdmin()`. These are never done only in `proxy.ts` (Next.js middleware): a 2025 Next.js bug let attackers skip middleware completely (CVE-2025-29927). The check must live where the data is read. A test scans every page, action and route file and fails if one doesn't call a check.

## 6. Pages

| Page | Who | What it shows |
|---|---|---|
| `/` | Signed in | Continue learning, all courses with progress |
| `/courses/[slug]` | Signed in | Summary, sections and lessons with ticks, Start or Continue |
| `/lessons/[id]` | Signed in | Player, transcript, written part, quiz, course contents, Next lesson |
| `/settings` | Signed in | Name, password, 2FA, playback speed, autoplay next |
| `/admin` | Admin | Courses, media, users and invites |
| `/sign-in`, `/invite/[token]` | Public | Sign-in, accept an invite |

No separate help pages in v1. Each empty screen explains the next step ("No courses yet. Select **New course** to make one."), and the README has a "Using lesson-hub" section. Every other address returns 404 to anyone not signed in.

## 7. Settings

| Setting | Where | Default |
|---|---|---|
| Playback speed, autoplay next | Each user's Settings (saved on the server, so they follow you between devices) | 1x, off |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Environment | Required: the app refuses to start without them |
| `SITE_NAME`, `MAX_UPLOAD_GB`, `CLIENT_IP_HEADER`, `ADMIN_RECOVERY`, `DATA_DIR` | Environment | "lesson-hub", 4, unset, false, `/data` |
| `STORAGE`, and with `r2`: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` (same names as Daniel's my-reader) | Environment | `local`. With `r2` the app checks the bucket at start-up and refuses to start if a setting is missing or the bucket can't be reached |

Site-wide settings live in the environment, not in a database table with an admin screen: fewer pages, and they change rarely.

## 8. Threat model

| Threat | Example | Main controls |
|---|---|---|
| Password guessing | Bots try leaked passwords | Rate limiting, 15-character minimum, 2FA, same message for "no such user" and "wrong password" |
| Stolen session | Cookie read by a script | httpOnly cookies, strict CSP, no outside scripts |
| A learner reaching admin features | Calling an admin action directly | `requireAdmin()` inside every admin action and route, tested |
| Seeing content you shouldn't | Guessing a media URL | Media only through the app, by random id, after the same checks; 404 otherwise; drafts filtered on the server. With R2: private bucket, links only after the checks, one file each, 3-hour expiry |
| Malicious upload | A script renamed `.mp4`, or a huge file | Admin-only, size limit, first-bytes allowlist, random names outside the web root, `nosniff`, no SVG, no server-side decoding |
| Stored XSS | Script in a lesson or quiz | React escaping, `react-markdown` (no raw HTML), strict CSP |
| CSRF | Another site posting to the app | Better Auth's origin check; Next.js server actions' Origin check [(Vercel, n.d., serverActions)](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions); upload route rejects non-GET requests unless `Sec-Fetch-Site: same-origin`, falling back to the Origin header [(OWASP, n.d., CSRF)](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |
| Taking over a fresh install | First visitor makes themselves admin | No setup page: the first admin link is only in the server log |
| Leaked secrets in a public repo | `.env` committed | `.gitignore`, `.env.example` only, GitHub secret scanning, no secrets in logs |
| Leaked R2 key | Key copied from a server | Token limited to Object Read & Write on one bucket; a separate bucket and token per environment; rotate on any leak |
| Vulnerable dependency | A package with a known hole | Few packages, pinned versions, lockfile, `npm audit` in CI, Dependabot alerts |
| Data loss | Disk dies | Documented backup and restore, tested |

## 9. Security checklist (must all pass before v1)

Based on the OWASP authentication, file upload and CSRF cheat sheets [(OWASP, n.d.)](https://cheatsheetseries.owasp.org/).

**Sign-in**
- [ ] Public sign-up off; joining only by a single-use, hashed, expiring invite.
- [ ] First-admin link only in the log, only while no admin exists.
- [ ] Passwords at least 15 characters; same error for unknown user and wrong password.
- [ ] Rate limiting on, stored in the database, client IP from one trusted header only.
- [ ] 2FA enforced for admins in `requireAdmin()`.
- [ ] Cookies httpOnly, Secure, SameSite=Lax (checked in a test against a running build).

**Access**
- [ ] Every page, action and route calls `requireUser()` or `requireAdmin()`; the scanning test passes.
- [ ] Draft courses never reach learners (server-side test).
- [ ] Media only by id, single range, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Resource-Policy: same-origin`.
- [ ] With R2: bucket private (no public access, no custom domain), presigned links issued only after the access checks, GET only, 3-hour expiry; R2 keys never sent to the browser or logged.

**Input and output**
- [ ] Zod on every input, on the server.
- [ ] Markdown through `react-markdown` with no raw-HTML plugin and the default link filter.
- [ ] Uploads: allowlist (MP4, WebM, MP3, M4A, OGG, VTT, PNG, JPEG, WebP), checked by first bytes; offset rule enforced; total capped at the declared size and `MAX_UPLOAD_GB`; streamed to disk; random names; no SVG.
- [ ] Upload route checks `Sec-Fetch-Site` with Origin fallback.

**Headers**
- [ ] CSP with nonces set in `proxy.ts` as the Next.js guide shows [(Vercel, n.d., CSP)](https://nextjs.org/docs/app/guides/content-security-policy); `frame-ancestors 'none'`, `object-src 'none'`; HSTS; `Referrer-Policy: same-origin`; `Permissions-Policy` off for camera, microphone and location. With R2, `media-src` adds only the exact R2 host built from the settings.
- [ ] No outside scripts, fonts or trackers. Robots `noindex`.

**Running it**
- [ ] Container runs as non-root, read-only except `/data`, `/tmp` and the Next.js cache folder; memory limit; health endpoint that reveals nothing.
- [ ] Security events (sign-ins, invites, role changes, uploads, deletes) logged to stdout as JSON. Never passwords, tokens or secrets.
- [ ] Backup and restore steps in the README, tested.
- [ ] GitHub secret scanning and Dependabot on; CI runs lint, typecheck, tests, build and `npm audit --audit-level=high`.
- [ ] `/security-review` of the whole codebase before the v1 tag.

**Privacy**
- [ ] Stores only name, email, progress and quiz answers. Deleting a user deletes all of theirs.
- [ ] No analytics. The only outside service is R2, and only when `STORAGE=r2` is set.

## 10. Testing

- **Unit:** access helpers, quiz scoring, completion rule, upload offset and type checks (real and fake files), invite tokens.
- **Integration:** every route and server action against a test database: allowed as admin, refused as learner, refused signed out.
- **Access scan:** the test that fails if a page, action or route has no access check.
- **End-to-end (Playwright):** accept the first-admin link, set up 2FA, invite a learner, upload a video in pieces, publish, watch with seeking, pass a quiz.
- **Manual:** keyboard-only and screen-reader pass on the player and quiz; phone layout.

## 11. Deployment

- `Dockerfile`: multi-stage, `node:24` slim runtime, Next.js standalone output, non-root user. No ffmpeg.
- `compose.yaml`: one service, one named volume for `/data`, `mem_limit`, health check, `read_only` with writable `/data`, `/tmp` and cache.
- Put a reverse proxy with HTTPS in front (README examples: Caddy, and Coolify/Traefik).
- **Backup:** `docker compose stop`, copy the `/data` volume, `docker compose start`. Stopping first means SQLite's files are consistent. Restore is the reverse.
- **Cloudflare warning for the README:** on Free, Pro and Business plans, Cloudflare's terms don't allow serving video through its CDN without its paid video products, and it may redirect or limit sites that do [(Cloudflare, 2026)](https://www.cloudflare.com/service-specific-terms-application-services/#content-delivery-network-free-pro-or-business). Don't put lesson-hub behind an orange-clouded (proxied) hostname or a public Cloudflare Tunnel hostname. Use `STORAGE=r2` (video then comes from R2, which the terms allow as part of Cloudflare's Developer Platform), a DNS-only hostname with your own HTTPS, or a private network (LAN, Tailscale). Cloudflare Access can still be added in front as an extra layer; if you do, turn on the tunnel's **Protect with Access** so the token is checked [(Cloudflare, n.d., Origin parameters)](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/#access).
- Releases: GitHub tags with a changelog; image built in CI.
- **Daniel's own copy:** Coolify on the NUC, a Dockerfile app per environment with a health check and a persistent volume on `/data`, auto-deployed from `dev` (staging) and `main` (live) through the Coolify GitHub App. Port 8310. Live: https://learn.deejpotter.com (`main`); staging: https://learn-staging.deejpotter.com (`dev`); Coolify project `lesson-hub` (details in `AGENTS.md`). Reached through the Cloudflare Tunnel like the other apps, with `STORAGE=r2` so video comes from R2, not through the tunnel.
- **R2 for Daniel's copy:** in Daniel's **personal deejpotter Cloudflare account** (never a Maker Store account). Two private buckets, `lesson-hub` (live) and `lesson-hub-staging`, each with its own API token limited to Object Read & Write on that bucket. Keys live in each Coolify app's environment and in the secrets store, never in the repo. Cost: free up to 10 GB, then US$0.0185 per GB-month from 1 Jan 2027, about A$0.028 (1 USD = 1.5389 AUD, XE mid-market, 18 Dec 2026); downloads are free [(Cloudflare, n.d., R2 pricing)](https://developers.cloudflare.com/r2/pricing/). 50 GB of video is about A$1.14 a month.
- **Backup with R2:** the `/data` backup covers the database, images and captions. Video lives in R2, which keeps its own copies; keep the original video files as the backup of last resort.

## 12. Repo and docs

- `README.md`: what it is, screenshots, quick start, first admin, using it, backup and restore, upgrading, the Cloudflare warning.
- `docs/plan.md` (this file), `docs/requirements.md`, `docs/running-log.md`, `docs/security.md` (sections 8 and 9, kept current), `SECURITY.md` (how to report a problem).
- Every source file starts with a short header comment (what it does and why).
- Branches: `dev` (staging) and `main` (live), as in Daniel's other apps. Feature branches merge into `dev`; `dev` merges into `main` by pull request once CI is green and the change works on staging.

## 13. What changed from the first draft, and why

| First draft | Now | Why |
|---|---|---|
| ffmpeg in the image for checks and posters | Browser reads length, makes the thumbnail and checks playability before upload | Keeps every friendly feature, removes the biggest attack surface (a complex decoder reading untrusted files) and ~100 MB from the image |
| One upload request | 50 MB pieces with an offset rule | Works behind proxies with size limits (Cloudflare Free: 100 MB), resumes, real progress bar |
| `/setup` page with `SETUP_TOKEN` | First-admin invite link printed in the log | No public setup page to attack, nothing extra to configure |
| Invites only | Invites, plus admin "Set new password" and an `ADMIN_RECOVERY` restart | Fills the gap: the first draft had no way to recover a forgotten password |
| 12-character minimum | 15 characters, passphrase hint | Current NIST guidance for passwords without 2FA |
| Three lesson types, three question types | Lessons and questions shaped by their content | Fewer fields and branches; the builder's True/False shortcut keeps it friendly |
| Section table | Kept | Renaming and moving whole sections is friendlier, and a label-based shortcut would need more code |
| Draft status on courses and lessons | Courses only | One visibility rule to enforce on the server |
| `marked` + `sanitize-html` | `react-markdown` | One package, safe by default |
| Settings table and admin settings page | Environment variables; playback settings on the user | Fewer pages and tables |
| Audit log table and screen | JSON security events to stdout | Same record, no table or screen; Docker already keeps logs |
| In-app Help pages | Helpful empty states plus README | Fewer pages, help where you need it |
| Notes on lessons | Later | Not asked for |
| Transcript | Kept, built in the browser from the caption track | Friendly, and needs no server code |
| `npm run backup` script | Documented stop, copy, start | No code for a one-volume app |
| `main` and `dev` branches | Kept: `dev` deploys to staging, `main` to live | Same as Daniel's other apps (his call, 18 Dec 2026); the second draft had dropped `dev` |
| Media on local disk only | Local disk, or Cloudflare R2 as a setting | Cloudflare's terms don't allow video through the tunnel on the Free plan (18 Dec 2026) |
| 33 hours | About 27 hours | 24 in the second draft, plus 1 for the staging and live setup and 2 for R2 |

Also considered and rejected: **no accounts at all, relying on Cloudflare Zero Trust in front.** It's the simplest option for Daniel alone, but the repo is public and other people won't all have Zero Trust; and Cloudflare's terms rule out serving video through its CDN on the Free plan anyway.

## 14. Decisions (made with Daniel)

1. **Licence:** decided 18 Dec 2026: **MIT** (in `LICENSE`). Anyone can use, change or sell it as long as they keep the copyright notice. Chosen as the simplest and most common licence for self-hosted tools; AGPL-3.0 was the alternative, worth it only to stop a closed hosted fork.
2. **Where to host:** decided 18 Dec 2026: **on the NUC from the start, set up the same way as Daniel's other apps** (Day Planner, groceries, my-reader). Two Coolify apps from this repo: `dev` auto-deploys to staging and `main` auto-deploys to the live site, through the Coolify GitHub App. Changes reach `main` only by a pull request from `dev`, after checking them on staging. Each app gets its own `BETTER_AUTH_SECRET` and its own persistent volume on `/data`, so staging never touches live data.
3. **How video reaches the browser:** decided 18 Dec 2026: **video and audio files on Cloudflare R2**, in Daniel's personal deejpotter account. Pages still go through the Cloudflare Tunnel like the other apps; video comes from R2, which Cloudflare's terms allow. Rejected: everything through the tunnel (breaks the terms, and Cloudflare could limit every site on the domain) and Tailscale only (other people couldn't use it). R2 is a setting (`STORAGE=r2`); other self-hosters keep local disk by default.

## 15. Milestones

| Stage | Done when | Hours |
|---|---|---|
| 1. Project setup | Repo, CI, lint, Dockerfile; empty app runs in Docker and auto-deploys to staging (`dev`) and live (`main`) on the NUC | 3 |
| 2. Sign-in | Better Auth, first-admin link, invites, 2FA for admins, roles, access helpers and scanning test | 5 |
| 3. Courses and lessons | Admin builds courses, sections, lessons with Markdown; publishing; learners see published ones | 4 |
| 4. Media upload and playback | Browser-side thumbnail and checks, piece-by-piece upload, streaming with seek, captions; R2 storage setting with presigned playback links | 7 |
| 5. Player and progress | Transcript, resume, completion rule, continue learning, percentages | 3 |
| 6. Quizzes | Builder, taking, scoring, attempts, explanations | 3 |
| 7. Security check and release | Security checklist, review, backup and restore test, README, v1 tag | 2 |
| **Total** | | **27** |

Each milestone is a Day Planner task in the `lesson-hub` project, done in order.

## 16. Risks

| Risk | What we'd do |
|---|---|
| Some browsers can't play an uploaded format | Upload page warns before uploading; HLS conversion later |
| A Better Auth option behaves differently than documented | Each sign-in rule in section 5 has a test in the sign-in stage |
| SQLite busy under many writers | WAL mode and short transactions; fine at this size |
| A Better Auth or Next.js security fix | Dependabot alert, patch release within a week |
| A presigned link is shared | It works for one file for at most 3 hours; shorten the expiry if that ever matters |
| R2 is down or its key is wrong | Start-up check refuses to run with a bad setting; playback shows a clear error; pages and progress keep working |

## References

- Better Auth. (n.d.-a). *Admin*. https://better-auth.com/docs/plugins/admin
- Better Auth. (n.d.-b). *Options*. https://better-auth.com/docs/reference/options
- Better Auth. (n.d.-c). *Rate limit*. https://better-auth.com/docs/concepts/rate-limit
- Better Auth. (n.d.-d). *Two-factor authentication (2FA)*. https://www.better-auth.com/docs/plugins/2fa
- Cloudflare. (n.d.-a). *Error 413*. https://developers.cloudflare.com/support/troubleshooting/http-status-codes/4xx-client-error/error-413/
- Cloudflare. (n.d.-b). *Origin parameters*. https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/
- Cloudflare. (n.d.-c). *Presigned URLs*. https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- Cloudflare. (n.d.-d). *R2 pricing*. https://developers.cloudflare.com/r2/pricing/
- Cloudflare. (2026, December 14). *Service-specific terms*. https://www.cloudflare.com/service-specific-terms-application-services/
- Frappe. (n.d.). *Best open source learning management system*. https://frappe.io/learning
- LearnHouse. (n.d.). *Best open source LMS in 2026*. https://www.learnhouse.app/blog/best-open-source-lms
- MDN. (n.d.). *HTTP range requests*. https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests
- NIST. (2025). *SP 800-63B-4: Authentication and authenticator management*. https://pages.nist.gov/800-63-4/sp800-63b.html
- OWASP. (n.d.). *Cross-site request forgery prevention cheat sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP. (n.d.). *Authentication cheat sheet* and *File upload cheat sheet*. https://cheatsheetseries.owasp.org/
- remarkjs. (n.d.). *react-markdown*. https://github.com/remarkjs/react-markdown
- Vercel. (n.d.-a). *Content Security Policy*. https://nextjs.org/docs/app/guides/content-security-policy
- Vercel. (n.d.-b). *serverActions*. https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions
- Vercel. (2026, December 3). *How to self-host your Next.js application*. https://nextjs.org/docs/app/guides/self-hosting
