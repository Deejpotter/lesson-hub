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
