# lesson-hub: notes for agents

A self-hosted course site (video and audio lessons, quizzes, progress). Public repo, MIT.
Read `docs/plan.md` before changing anything: it holds the design, security rules and stages.

## Rules

- Keep it simple: every package and feature needs a stated reason (plan sections 2 and 13).
- Access checks (`requireUser()` / `requireAdmin()`) go inside every page, action and route,
  never only in `proxy.ts`.
- No course content, media, databases or `.env` files in the repo.
- Use plain stage names (project setup, sign-in, ...), not codes.
- Before a PR: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all clean.

## Branches and deploys

Production = `main`; staging = `dev`. Always.

- Push or merge to `dev`: Coolify on the NUC auto-deploys staging. Check it there.
- `dev` → `main` only by pull request: Coolify auto-deploys the live site.
- Both apps are in the Coolify project **lesson-hub** (personal deejpotter accounts only),
  built from the `Dockerfile`, port 8310, health check `/api/health`, persistent volume on `/data`.
- Settings live in Coolify's environment variables, never in the repo. See `.env.example`.

| | Live | Staging |
|---|---|---|
| Branch | `main` | `dev` |
| URL | https://learn.deejpotter.com | https://learn-staging.deejpotter.com |
| Coolify app | `lesson-hub` `1au0bngqvgythr3ugfk5jpyn` | `lesson-hub - Staging` `ixhkzaenzcnfqw9ql8yj4opv` |
| Coolify project / environment | `lesson-hub` `mkqmepxq22w28iz1751mtz2c` / `production` | `lesson-hub` / `staging` |
| Volume on `/data` | `…-lesson-hub-data` | `…-lesson-hub-staging-data` |

Each app has its own `BETTER_AUTH_SECRET`. Quick check after a deploy:
`curl -s https://learn-staging.deejpotter.com/api/health` shows the deployed commit.

## Docs

- `docs/plan.md`: the plan. `docs/requirements.md`: what Daniel asked for, and how each item is checked.
- `docs/running-log.md`: what was done and why. Add an entry for each piece of work.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
