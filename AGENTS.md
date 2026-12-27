# Majlis Jazl

Instructions for any coding agent (Claude, ChatGPT/Codex or other) working in this repo.

- GitHub is the source of truth. Pull before you start. Commit and push to your working branch after each finished piece of work, so it can be continued from another device or model.
- `main` deploys to production at majlisjzl.vercel.app. Work on a branch, and merge to `main` only when the work is finished and tested.
- Current work is on `majlis-regions`. Read `docs/regions-plan.md` first and keep it up to date: move items to "Done" as you finish them.
- The site is in Saudi Arabic, right to left, and most visitors are on phones. Check changes at 390 px wide and on desktop.
- Before the opening time the server must never return a gift's perfume or message. Phone numbers and cities stay private.
- Never commit secrets. `.dev.vars` and `.env*` are ignored on purpose.

## Commands

- `npm ci`, then `npm run build`
- `node preview/serve.mjs` serves the build at http://localhost:8000
- `npm test` and `npm run test:postgres` cover the server and database
- `node tests/shot.mjs o=name region=0 time=3 w=390 h=844` saves a screenshot to `qa/`
- `node tests/people.mjs` checks every wardrobe option and saves contact sheets of the characters to `qa/`
- `node tests/table.mjs` checks that every number of gifts fits on the table
