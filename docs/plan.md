# lesson-hub: project plan

Status: draft for review, 17 December 2026. Nothing is built yet. Building starts once Daniel approves this plan and answers the open decisions in section 12.

## 1. Goal

A self-hosted course site in the style of LinkedIn Learning or Pluralsight. You run it on your own server, upload your own video and audio lessons, watch them, track progress and take tests.

- **Repo:** `deejpotter/lesson-hub` on GitHub, **public**. Code only: no courses, media or personal data are ever committed.
- **Who it's for:** one person or a small team on their own server (tens of learners, not thousands).
- **Definition of done for v1:** every "Must" row in `docs/requirements.md` is met, the security checklist in section 7 passes, a security review finds nothing open, and a fresh install works from the README in one `docker compose up`.

### In v1
- Course catalogue, course pages with sections and lessons, and a lesson player for video and audio.
- Lesson types: **video/audio**, **article** (Markdown) and **quiz**.
- Player: speed control, resume where you left off, captions from WebVTT files, and a transcript built from the captions that highlights the current line and jumps when clicked.
- Quizzes: single choice, multiple choice and true/false; a pass mark; feedback and an explanation per question; attempts saved.
- Progress: lessons done, "continue learning", percent per course.
- Admin: create and order courses, sections and lessons; upload media and captions; draft or published; quiz builder; users and invites; audit log; site settings.
- Sign-in with email and password, plus an authenticator app (2FA). 2FA is required for admins.
- In-app **Help** (beginner explanations of each screen) and **Settings**.
- One Docker image, one data volume, a backup command.

### Not in v1 (later, in order)
1. Converting uploads to adaptive streaming (HLS) for slow connections. v1 plays the uploaded MP4, WebM or MP3 directly.
2. Automatic captions (speech to text, run locally).
3. Certificates, learning paths, discussions.
4. Sign-in with Google, Microsoft or GitHub (OpenID Connect).
5. Postgres and object storage (S3) for bigger installs.
6. SCORM or LTI import.

## 2. Build or adopt?

Open-source platforms already exist. Frappe Learning has quizzes, video lessons, learning paths and certificates, and can be self-hosted [(Frappe, n.d.)](https://frappe.io/learning). Moodle is the long-standing choice, with a large feature set but an interface that takes training [(LearnHouse, n.d.)](https://www.learnhouse.app/blog/best-open-source-lms).

| Option | What we get | Trade-off |
|---|---|---|
| Adopt Frappe Learning | Most v1 features today | A large Python and MariaDB stack to run; not our code to learn from |
| Adopt Moodle | Every LMS feature | Heavy, dated interface, PHP plugins to keep patched |
| **Build lesson-hub** | Exactly the player and flow we want, a small codebase, a portfolio project | About 33 hours to v1, and we own every security fix |

We're building because the project itself is the goal (a clean, small, modern self-hosted app). If the aim were only to host lessons quickly, Frappe Learning would be the faster route.

## 3. How it fits together

```mermaid
flowchart LR
  L[Learner's browser] -->|HTTPS| RP[Reverse proxy<br/>Caddy, nginx or Cloudflare tunnel]
  A[Admin's browser] -->|HTTPS| RP
  RP -->|HTTP, private network| APP[lesson-hub container<br/>Next.js server, Node 24]
  APP --> DB[(SQLite database<br/>/data/app.db)]
  APP --> MEDIA[(Media files<br/>/data/media)]
  APP -->|probe and thumbnail| FF[ffmpeg / ffprobe<br/>in the same image]
```

**Stack**

| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router, server actions), React 19, TypeScript | One codebase for pages and server logic; Daniel knows it |
| Database | SQLite (WAL mode) through Drizzle ORM and better-sqlite3 | One file, no database server to run, fine for a small team; Drizzle keeps a later move to Postgres simple |
| Sign-in | Better Auth: email and password, sessions, authenticator-app 2FA with backup codes [(Better Auth, n.d., Two-factor)](https://www.better-auth.com/docs/plugins/2fa), built-in rate limiting [(Better Auth, n.d., Rate limit)](https://www.better-auth.com/docs/concepts/rate-limit) | Maintained, does the hard parts (password hashing, sessions, 2FA) so we don't write our own |
| Validation | Zod on every form, server action and API input | One schema per input, checked on the server |
| Media | Files on the data volume, streamed by the app with HTTP range support so the player can seek [(MDN, n.d.)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests) | Simple; no outside storage service |
| Markdown | `marked` to HTML, then `sanitize-html` with a small allowlist | Article lessons can't run scripts |
| Tests | Vitest (unit and integration), Playwright (a few end-to-end paths) | Standard and fast |
| Hosting | Next.js standalone server in Docker behind a reverse proxy, as Next.js recommends [(Vercel, 2026)](https://nextjs.org/docs/app/guides/self-hosting) | Runs anywhere Docker runs |

Package versions are pinned exactly and must be at least two weeks old when added (checked on 17 Dec 2026): `next` 16.5.0, `react` 19.3.1, `better-auth` 1.7.29, `drizzle-orm` 0.45.4, `better-sqlite3` 13.2.0, `zod` 4.6.7, `file-type` 22.3.0, `marked` 18.4.0, `sanitize-html` 2.18.2, `vitest` 5.1.2, `@playwright/test` 1.65.2, `typescript` 6.0.3.

### Uploading a video (with failure paths)

```mermaid
sequenceDiagram
  participant A as Admin browser
  participant S as lesson-hub
  participant D as Disk (/data/media)
  A->>S: POST /api/admin/media (file stream, session cookie)
  S->>S: Signed in? Admin? 2FA done? Origin matches?
  alt not allowed
    S-->>A: 403, nothing stored
  end
  S->>D: Stream to /data/media/tmp/<random id> (stop at size limit)
  alt over the size limit or disk full
    S->>D: Delete the temp file
    S-->>A: 413 or 507, plain message
  end
  S->>S: Check magic bytes (file-type) against the allowlist, then ffprobe
  alt not a real video or audio file
    S->>D: Delete the temp file
    S-->>A: 415 "This file isn't a supported video or audio file"
  end
  S->>D: Move to /data/media/<random id>.<ext>, make a poster image
  S-->>A: 201 media id, duration
```

### Watching a lesson

```mermaid
sequenceDiagram
  participant L as Learner browser
  participant S as lesson-hub
  L->>S: GET /lessons/<id> (session cookie)
  S->>S: Signed in? Lesson published? (deny by default)
  S-->>L: Page with player, transcript, notes
  L->>S: GET /api/media/<media id> with Range: bytes=...
  S->>S: Same checks, then look the file up by id (never by path)
  alt not allowed or not found
    S-->>L: 404 (doesn't reveal whether it exists)
  end
  S-->>L: 206 Partial Content
  loop every 15 seconds and on pause
    L->>S: Save position (server action)
  end
```

### Data model

```mermaid
classDiagram
  class User { id; name; email; role (admin|learner); disabled; createdAt }
  class Invite { id; email; role; tokenHash; expiresAt; usedAt }
  class Course { id; slug; title; summary; coverMediaId; status (draft|published); position }
  class Section { id; courseId; title; position }
  class Lesson { id; sectionId; type (media|article|quiz); title; summary; position; status; mediaId; captionsId; body }
  class Media { id; kind (video|audio|image|captions); fileName; mimeType; sizeBytes; durationSec; createdBy }
  class Question { id; lessonId; kind (single|multiple|truefalse); prompt; explanation; position }
  class Choice { id; questionId; text; correct; position }
  class Attempt { id; userId; lessonId; score; passed; answers (json); createdAt }
  class Progress { userId; lessonId; positionSec; completedAt; updatedAt }
  class AuditLog { id; userId; action; target; detail (json); ip; createdAt }
  class Setting { key; value }
  Course "1" --> "*" Section
  Section "1" --> "*" Lesson
  Lesson "1" --> "0..1" Media
  Lesson "1" --> "*" Question
  Question "1" --> "*" Choice
  User "1" --> "*" Attempt
  User "1" --> "*" Progress
```

Better Auth adds its own tables (sessions, accounts, two-factor secrets, rate-limit counters). IDs are random (not counting numbers), so one id can't be used to guess another.

## 4. Pages

| Page | Who | What it shows |
|---|---|---|
| `/` | Signed in | Continue learning, all courses with progress |
| `/courses/[slug]` | Signed in | Course summary, sections and lessons with ticks, Start or Continue |
| `/lessons/[id]` | Signed in | Player (or article, or quiz), transcript, notes, course contents beside it, Next lesson |
| `/help` | Signed in | Beginner guide to every screen, "words you'll see", who to ask |
| `/settings` | Signed in | Own name, password, 2FA, playback defaults |
| `/admin` | Admin | Courses, media library, users and invites, audit log, site settings |
| `/sign-in`, `/invite/[token]`, `/setup` | Public | Sign-in, accept an invite, first-admin setup (only while no admin exists) |

Every other address returns 404 to anyone not signed in.

## 5. Settings

| Setting | Where | Default |
|---|---|---|
| Site name, accent colour | Admin, site settings | "lesson-hub" |
| Max upload size | Admin, site settings | 2 GB |
| Allow learners to see draft courses | Admin | Off |
| Require 2FA for learners | Admin | Off (always on for admins) |
| Playback speed, autoplay next, transcript follows audio | Each user's Settings | 1x, off, on |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SETUP_TOKEN`, `DATA_DIR`, `TRUSTED_PROXY` | Server environment only, never in the UI | Required; the app refuses to start without the secret and URL |

## 6. Threat model

| Threat | Example | Main controls |
|---|---|---|
| Password guessing and stuffing | Bots try leaked passwords | Rate limit, generic errors, 2FA, minimum length 12 |
| Stolen session | Cookie read by a script | httpOnly, Secure, SameSite=Lax cookies; strict CSP; short idle timeout |
| A learner reaching admin features | Calling an admin server action directly | One `requireAdmin()` check inside every admin action and route, deny by default, tests for each |
| Seeing content you shouldn't | Guessing a media URL | Media only through the app, by random id, after the same checks; 404 for everything not allowed |
| Malicious upload | A script renamed `.mp4`, or a huge file | Admin-only, size limit, magic-byte allowlist, ffprobe check, random names outside the web root, `nosniff` |
| Stored XSS | Script in an article or quiz text | React escaping, sanitized Markdown, strict CSP |
| CSRF | Another site posting a form | Server actions' origin check, Origin check on route handlers, SameSite cookies |
| Taking over a fresh install | First visitor makes themselves admin | `/setup` needs `SETUP_TOKEN` from the environment and closes once an admin exists |
| Leaked secrets in a public repo | `.env` committed | `.gitignore`, `.env.example` only, secret scanning on GitHub, no secrets in logs |
| Vulnerable dependency | A package with a known hole | Pinned versions, lockfile, `npm audit` in CI, Dependabot alerts |
| Data loss | Disk dies | Documented backup command for the database and media, restore tested |

## 7. Security checklist (must all pass before v1)

Based on the OWASP authentication and file upload cheat sheets [(OWASP, n.d., Authentication)](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) [(OWASP, n.d., File upload)](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

**Sign-in and sessions**
- [ ] No open sign-up: users join only by a single-use invite that expires in 7 days (stored as a hash).
- [ ] First admin only through `/setup` with `SETUP_TOKEN`; `/setup` is 404 once an admin exists.
- [ ] Passwords: at least 12 characters, no forced symbols, hashed by Better Auth.
- [ ] Same message for "no such user" and "wrong password".
- [ ] Rate limit on sign-in, invite and 2FA endpoints (for example 5 tries a minute per IP), with the real client IP taken only from a trusted proxy.
- [ ] 2FA (authenticator app plus backup codes) required for admins before any admin page works.
- [ ] Re-enter password to change email, password or 2FA.
- [ ] Cookies httpOnly, Secure, SameSite=Lax; sessions expire after 7 days, or 12 hours idle.

**Access**
- [ ] Every page, server action and route handler calls `requireUser()` or `requireAdmin()` first. A test lists every route and fails if one doesn't.
- [ ] Drafts and unpublished lessons are hidden from learners on the server, not just in the UI.
- [ ] Media served only by id through the app, with range support, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`.

**Input and output**
- [ ] Zod validation on every input, on the server.
- [ ] No raw HTML from users: Markdown goes through `sanitize-html` (no scripts, iframes, styles or event handlers).
- [ ] Uploads: allowlist (MP4, WebM, MP3, M4A, OGG, VTT, PNG, JPEG, WebP); checked by magic bytes and ffprobe, never by name or Content-Type; random file names; stored outside the web root; size limit streamed, not buffered in memory; no SVG.

**Headers and transport**
- [ ] CSP with nonces, `frame-ancestors 'none'`, `object-src 'none'`; HSTS; `Referrer-Policy: same-origin`; `Permissions-Policy` off for camera, microphone and location.
- [ ] No outside scripts, fonts or trackers: everything is served by the app.

**Running it**
- [ ] Container runs as a non-root user, read-only file system except `/data` and `/tmp`, memory limit in the compose file, health check endpoint that reveals nothing.
- [ ] Audit log of sign-ins (success and failure), invites, role changes, uploads, deletes and settings changes. Never logs passwords, tokens or secrets.
- [ ] Backup command (`npm run backup`) uses SQLite's online backup plus a copy of the media folder; restore steps tested.
- [ ] GitHub: secret scanning and Dependabot alerts on; CI runs lint, typecheck, tests, build and `npm audit --audit-level=high`.
- [ ] A security review of the whole codebase before v1 is tagged.

**Privacy**
- [ ] Stores only name, email, progress and quiz answers. Deleting a user deletes all of theirs.
- [ ] No analytics or third-party services. Robots `noindex` by default.

## 8. Testing

- **Unit:** access helpers, quiz scoring, upload validation (real and fake files), Markdown sanitizing, settings.
- **Integration:** every route and server action with a test database: allowed as admin, refused as learner, refused signed out.
- **End-to-end (Playwright):** set up the first admin, invite a learner, upload a video, publish, watch with seeking, pass a quiz.
- **Manual:** keyboard-only and screen-reader pass on the player and quiz; phone layout.
- Tests never touch real services or real data.

## 9. Deployment

- `Dockerfile`: multi-stage build, `node:24` slim runtime with ffmpeg, Next.js standalone output, non-root user.
- `compose.yaml`: one service, one named volume for `/data`, `mem_limit`, health check, no published database port.
- Sits behind a reverse proxy that handles HTTPS. The README shows Caddy and Cloudflare tunnel examples.
- Releases: GitHub tags with a changelog; the image is built in CI.

## 10. Repo and docs

- `README.md`: what it is, screenshots, quick start (`docker compose up`), first-admin setup, backup and restore, upgrading.
- `docs/plan.md` (this file), `docs/requirements.md`, `docs/running-log.md`, `docs/security.md` (the design in section 6 and 7, kept current), `SECURITY.md` (how to report a problem).
- Every source file starts with a header comment (author, date, what it does and why) and explains each block in plain English.
- Branches: `main` (releases) and `dev`; changes reach `main` by pull request with CI green.

## 11. Milestones

| # | Milestone | Done when | Hours |
|---|---|---|---|
| M0 | Project setup | Repo, CI, lint, Dockerfile, empty app runs in Docker | 2 |
| M1 | Sign-in and users | Setup, invites, sign-in, 2FA, roles, audit log, access tests | 6 |
| M2 | Courses and content | Admin can build courses, sections, article lessons; learners see published ones | 5 |
| M3 | Media | Uploads with every check, media library, streaming with seek, posters | 5 |
| M4 | Player and progress | Player, captions, transcript, resume, progress, continue learning | 4 |
| M5 | Quizzes | Builder, taking, scoring, attempts, feedback | 4 |
| M6 | Help, settings, polish | Help pages, settings, phone layout, accessibility pass | 3 |
| M7 | Hardening and release | Security checklist, review, backup and restore test, README, v1 tag | 4 |
| | **Total** | | **33** |

Each milestone is a Day Planner task in the `lesson-hub` project, done in order.

## 12. Open decisions (for Daniel)

1. **Licence:** MIT (anyone can use it, including commercially), AGPL-3.0 (anyone who hosts a changed version must share their changes) or none (all rights reserved; people can read but not reuse).
2. **Where you'll host it first:** the home NUC on Coolify, or only on your PC for now.
3. **Name:** `lesson-hub` is free on GitHub; change it now if you'd like something else, before the repo exists.

## 13. Risks

| Risk | What we'd do |
|---|---|
| Big uploads time out behind a proxy | Raise the proxy's body size and timeout; resumable uploads (tus) as a later item |
| Some browsers can't play an uploaded format | Upload checks warn when a video isn't H.264/AAC MP4 or WebM; HLS conversion later |
| SQLite busy under many writers | WAL mode and short transactions; Postgres later if ever needed |
| A Better Auth security fix | Dependabot alert, patch release within a week |

## References

- Better Auth. (n.d.-a). *Rate limit*. Better Auth. https://www.better-auth.com/docs/concepts/rate-limit
- Better Auth. (n.d.-b). *Two-factor authentication (2FA)*. Better Auth. https://www.better-auth.com/docs/plugins/2fa
- Frappe. (n.d.). *Best open source learning management system*. Frappe. https://frappe.io/learning
- LearnHouse. (n.d.). *Best open source LMS in 2026: six platforms compared*. LearnHouse. https://www.learnhouse.app/blog/best-open-source-lms
- MDN. (n.d.). *HTTP range requests*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests
- OWASP. (n.d.-a). *Authentication cheat sheet*. OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP. (n.d.-b). *File upload cheat sheet*. OWASP Cheat Sheet Series. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- Vercel. (2026, December 3). *How to self-host your Next.js application*. Next.js Docs. https://nextjs.org/docs/app/guides/self-hosting
