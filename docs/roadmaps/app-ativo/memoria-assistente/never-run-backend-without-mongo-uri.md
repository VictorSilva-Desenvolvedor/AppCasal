---
name: never-run-backend-without-mongo-uri
description: "calendario-web backend .env points at the PRODUCTION Atlas DB — never run/require server.js, seed.js or any script without an explicit MONGO_URI override"
metadata:
  node_type: memory
  type: feedback
  originSessionId: ef506f12-9d47-4487-811f-4f06a24bb27a
  modified: 2026-10-14T19:48:47.690Z
---

`calendario-web/backend/.env` has MONGO_URI = the real production Atlas cluster (the couple's data). Any `node src/server.js`, `npm run dev`, `node src/seed.js`, or even `node -e "require('./src/seed.js')"` (seed runs on require) connects to production unless MONGO_URI is set in the environment first (dotenv does not override existing env vars).

**Why:** In the 2026-10-14 swarm session this bit twice: an orphaned `npm run dev` (nodemon survived TaskStop) took port 3000 and swarm personas registered 4 junk accounts in prod; later a syntax-check via `require('./src/seed.js')` ran the seed against prod (harmless $set on Victor/Maria, but it was luck).

**How to apply:** For local/test runs always prefix `MONGO_URI=mongodb://127.0.0.1:27999/swarm` (in-memory via mongodb-memory-server). Syntax-check with `node --check file.js`, never require. After stopping a dev server, verify the port is actually free (nodemon children survive). Related: [[local-ui-review-setup]].
