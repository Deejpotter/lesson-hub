# lesson-hub

A self-hosted course site in the style of LinkedIn Learning or Pluralsight. Run it on your own server, upload your own video and audio lessons, watch them, track progress and take tests.

**Status:** early build. The app runs and deploys, but sign-in, courses, media and quizzes are still being built, stage by stage. The plan is in [docs/plan.md](docs/plan.md).

This repo holds code only. Courses, media and learner data live on your own server, never in the repo.

## Run it with Docker

```sh
cp .env.example .env   # then fill it in
docker compose up -d
```

The app listens on port 8310. Put a reverse proxy with HTTPS in front of it. Data lives in the `lesson-hub-data` volume. Health check: `GET /api/health`.

## Develop

Needs Node 24.

```sh
npm ci
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test
npm run build
```

## Docs

- [Plan](docs/plan.md): goals, stack, security design, milestones
- [Requirements](docs/requirements.md): what the app must do, and how each item is checked
- [Running log](docs/running-log.md): what's been done and why

## Licence

[MIT](LICENSE)
