# Requirements

Daniel's words, with the date. Status is updated when the app is tested against each row.

| ID | Requirement (Daniel's words) | Date | Priority | Status | How it's checked |
|---|---|---|---|---|---|
| UR-1 | "make the project a generic lesson video style site, like linkedin learning or pluralsight" | 17 Dec 2026 | Must | Not built | Catalogue, course page and lesson player look and work like those sites |
| UR-2 | "where you can self host it" | 17 Dec 2026 | Must | Not built | Fresh install from the README with `docker compose up` |
| UR-3 | "and upload your own content to watch" | 17 Dec 2026 | Must | Not built | Admin uploads a video and an audio file; a learner plays and seeks both |
| UR-4 | "and do lessons" | 17 Dec 2026 | Must | Not built | Learner works through a course; progress and resume are saved |
| UR-5 | "and ask test questions etc." | 17 Dec 2026 | Must | Not built | Admin builds a quiz; learner takes it, gets a score and feedback |
| UR-6 | "Make sure you plan it well and make it secure etc." | 17 Dec 2026 | Must | Partly (plan approved 18 Dec 2026) | Plan reviewed; every item in plan section 9 passes; security review clean |
| UR-7 | "make a new repo in my deejpotter github as a public repo" | 17 Dec 2026 | Must | Done (17 Dec 2026) | Repo exists and is public |
| UR-8 | "don't make the content public" | 17 Dec 2026 | Must | Not built | No course content or media in the repo; content only on the self-hosted server behind sign-in |
| UR-9 | "Always keep it simple, adding more lines adds more possible security holes." | 17 Dec 2026 | Must | Applied in plan | Every feature and package in the plan has a stated reason (plan sections 2 and 13) |
| UR-10 | "I don't want to make it not user-friendly" | 17 Dec 2026 | Must | Applied in plan | No simplification removes a feature a user would miss; manual usability pass in the release stage |
| UR-11 | "I think we should actually use best practices around auth. Maybe use betterauth?" | 17 Dec 2026 | Must | Not built | Sign-in uses Better Auth as in plan section 5; each rule there has a test |
| UR-12 | "If this is going to be public for other people to use for themselves" | 17 Dec 2026 | Must | Not built | Safe on any network without an outside access layer; README covers setup for others |
| UR-13 | "Straight on the NUC. ... dev is staging and then main is the live site, and they're pushed automatically from the logged in GitHub app" | 18 Dec 2026 | Must | Not built | A push to `dev` updates staging and a merge to `main` updates the live site on the NUC, with no manual step |
| UR-14 | "Make sure you're using my deejpotter account for this stuff, this is a personal project" | 18 Dec 2026 | Must | Applied in plan | R2 buckets, tokens, Coolify apps and the GitHub repo all sit under Daniel's personal deejpotter accounts; nothing under Maker Store |
