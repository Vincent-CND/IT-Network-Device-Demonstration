# Cyber Quest frontend

React + Vite + React Router. The responsive interface follows the homepage and
page layouts in `../drafts/`, using the existing artwork and backend API.
The drafts are design references; they are not required at runtime.

## Run and check

```bash
npm ci
npm run dev
```

Open http://localhost:5173. Run the existing backend separately on port 3000.
Vite forwards `/api/*` requests to `http://localhost:3000/*`. For production,
set `VITE_API_URL` before building, or configure your host to proxy `/api`.
The static host must serve `index.html` for client-side routes.

```bash
npm run build
npm test
```

## Run the project with Docker locally

Run the following commands from the repository root. The credentials below are
examples for a new local development database; keep the password consistent in
the PostgreSQL command and both database URLs.

### 1. Start PostgreSQL

```bash
docker network create innovation-net
docker volume create innovation-pgdata
docker run -d \
  --name innovation-postgres \
  --network innovation-net \
  -e POSTGRES_USER=app \
  -e POSTGRES_PASSWORD=local_dev_password \
  -e POSTGRES_DB=innovation \
  -p 127.0.0.1:5433:5432 \
  -v innovation-pgdata:/var/lib/postgresql/data \
  postgres:17-alpine
```

Check readiness before applying migrations:

```bash
docker exec innovation-postgres pg_isready -U app -d innovation
```

Continue when it reports `accepting connections`. The host uses port `5433`;
containers on `innovation-net` use `innovation-postgres:5432`.
The named volume retains data when the container is removed. PostgreSQL's
initialization environment variables only take effect on an empty data volume.

### 2. Create the database tables

Run the project's installed Prisma CLI on the host, targeting this new database:

```bash
cd backend
npm ci
DATABASE_URL='postgresql://app:local_dev_password@localhost:5433/innovation?schema=public' \
  npx --no-install prisma migrate deploy --schema=src/prisma/schema.prisma
cd ..
```

The explicit URL overrides the database URL in `backend/.env` for this command.
Migrations create the schema, but do not populate the game's questions,
instructions, answers, or hints. Import that data from your existing database
or populate it separately before playing. The backend runtime image does not
include the Prisma CLI, so migrations are run separately here.

### 3. Build and start the backend

```bash
docker build -f backend/dockerfile -t innovation_project ./backend
docker run -d \
  --name innovation-backend \
  --network innovation-net \
  --env-file backend/.env \
  -e PORT=3000 \
  -e DATABASE_URL='postgresql://app:local_dev_password@innovation-postgres:5432/innovation?schema=public' \
  -p 127.0.0.1:3000:3000 \
  innovation_project
```

The explicit `-e` values override the corresponding entries in `backend/.env`.
If an existing backend already uses port 3000, stop that process or container
before starting this one.

### 4. Build and start the frontend

```bash
docker build -f frontend/dockerfile \
  --build-arg VITE_API_URL=http://localhost:3000 \
  -t innovation-frontend ./frontend
docker run -d \
  --name innovation-frontend \
  -p 127.0.0.1:8080:80 \
  innovation-frontend
```

Open http://localhost:8080. Nginx serves the Vite build and falls back to
`index.html` for React Router routes such as `/feedback` and `/network/1`.
The browser calls the backend at http://localhost:3000; the backend's existing
CORS middleware permits this. The Vite development proxy is not used here.

`VITE_API_URL` must be reachable by the browser. If hosting on another machine,
build with that machine's reachable API URL instead of `localhost`.
Vite embeds this setting during the build; changing `docker run -e VITE_API_URL`
does not change an already-built frontend. Never put database credentials in
a `VITE_` variable.

### Logs and restarting

```bash
docker logs innovation-postgres
docker logs innovation-backend
docker logs innovation-frontend
docker stop innovation-frontend innovation-backend innovation-postgres
docker start innovation-postgres
docker exec innovation-postgres pg_isready -U app -d innovation
docker start innovation-backend innovation-frontend
```

Wait for PostgreSQL readiness before restarting the backend. To replace a
container after rebuilding its image, stop and remove that specific container,
then repeat its `docker run` command. Keep `innovation-pgdata` to retain data.

References: [PostgreSQL official image](https://hub.docker.com/_/postgres),
[Vite environment variables](https://vite.dev/guide/env-and-mode).

## Screens

| Route | Screen |
| --- | --- |
| `/` | Homepage, mission cards, project introduction, live feedback chart, team placeholders |
| `/mission` | Quiz briefing with five API instructions |
| `/game` | Four sequential questions, API checks, hints, progress |
| `/network` | Redirect to the network briefing |
| `/network/1` | Network briefing with four API instructions |
| `/network/1/build` | Network canvas, device controls, connections, validation |
| `/network/1/challenge` | Eight-wire cable challenge and backend hints |
| `/feedback` | Five ratings submitted directly to the feedback endpoint |

Network devices can be added by clicking or dragging. Move a device by dragging
or using arrow keys. Turn on the cable tool and select two devices to connect
them. Remove individual connections through **Manage connections**.
The cable challenge supports selecting a wire then a slot, as well as dragging;
select a filled slot with no wire selected to return its wire to the tray.

## Backend contracts

| Endpoint | Use |
| --- | --- |
| `GET /step/:id` | Quiz instructions 1–5, from `message` |
| `GET /question/:id` | Questions 1–4 and hints, from `data` |
| `POST /answer` | `{ idAnswer, userAnswer }`; success is `message: "correct"` |
| `GET /mission/:id` | Network instructions 1–4, from `message` |
| `GET /hint/builder` | Available builder hint IDs in ascending order |
| `GET /hint/builder/:id` | Selected builder hint text, from `message` |
| `GET /hint/cable/:id` | Cable hints 1–4; absent hints display an unavailable message |
| `POST /validate/builder` | `{ userAnswer: [...] }` containing device names |
| `POST /validate/cable` | `{ userAnswer: [...] }` containing full wire color names |
| `GET /drawChart` | Feedback count and average metrics, registered feedback router |
| `POST /feedback` | Five numeric ratings, registered feedback router |

The question endpoint omits `answerId`. The frontend preserves the existing
mapping of question IDs 1–4 to matching answer IDs, preferring an explicit
`answerId` if supplied. If the database relationships differ, the mapping must
be configured; the current endpoint cannot reveal it.

Network validation serializes connected devices in breadth-first order from
Internet, with PC represented by the backend's legacy `SERVER` label. Both
challenge validators recognize `message: "CONGRATULATIONS !!!"` as success.
The builder supports the full network required by the backend, rather than the
draft's simplified four-device demonstration. There is no mock mode in the app.

### Feedback flow

The existing `routes/feedback.ts` router is registered in `backend/src/index.ts`,
exposing `POST /feedback` and `GET /drawChart`.

The checked-in Prisma schema currently omits `Feedback`, although the installed
generated client and existing database migration include it. The schema was
left unchanged as requested. Regenerating the client from that schema will
remove feedback model support; current endpoint verification used the existing
generated client.

The feedback form enables Send after all five categories are rated. It posts
directly to `/feedback`, independently of the chart endpoint. The landing page
fetches `/drawChart` on every visit, including after returning from feedback,
and provides loading, empty, failure/retry, and refresh states.
The form is wired to the controller's actual fields: `satisfaction`, `enjoyment`,
`easeOfUse`, `learning`, and `interest` (each an integer from 1 to 5). The draft's
single score and optional comment are adapted to those supported fields.
No unsupported message/name/age fields are sent. A successful submission is
shown only after the backend confirms it saved the ratings. Returning home then fetches the updated
summary. Empty summaries are supported.

## Implementation and testing

Shared styles are in `src/index.css`; homepage styles are scoped in
`src/pages/home.css`. Native dialogs contain focus, close with Escape and return
focus to their trigger. Mission/question loading failures offer retry controls.
API adapters live in `src/api/client.js` and `src/network/api.js`; topology
serialization is in `src/network/topology.js`.

`npm test` runs Node API-contract and topology tests. Live checks require the
existing backend and its populated PostgreSQL database. Feedback success/error
flows can be checked using fixtures without creating database records.
Team names and roles remain placeholders as in the supplied draft.
