# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Keep presentation, request handling, and persistence in their existing tiers. Implement against the API contract with the existing React/Vite, Express, and Mongoose stack; do not add authentication or change the configured ports.

- Presentation tier decision: Use the shared API client and existing routes. Each page exposes an accessible loading status, a useful empty state, and an accessible error alert, as well as rendering successful API results.
- Logic tier decision: Keep HTTP handling and contract validation in Express routes/services. Return deliberate 4xx responses for invalid input, malformed or missing references, and unknown workout users; do not let Mongoose cast or validation errors become 500 responses.
- Data tier decision: Define required fields, references, defaults, and validation in the Mongoose models. Keep seeding repeatable and non-destructive: upsert the exercise fixtures without removing unrelated records.
- Activity tracking approach: Validate `userId`, `teamId`, activity type, and minutes before creating a record. Resolve the existing user and team, then store their references, submitted activity details, computed points, and occurrence time; list persisted activities from the API.
- Team management approach: Require a name, preserve the submitted name and mascot, and maintain the member references when creating and listing teams.
- Leaderboard approach: Aggregate persisted activity points by team, sort totals descending, and return each team name, total, and 1-based rank.
- Workout suggestions approach: Find the requested user by email and use the user's goal and recent activities to choose matching persisted workouts. Explain the match in each suggestion's reason; return a 4xx when the user does not exist.

## Test plan

Run the focused contract suites first; a failure points to a missing or incorrect behavior in that tier. Then run both builds to catch TypeScript or bundling errors. All listed checks passed after implementation.

- Data tier — `npm run test:data --prefix octofit-tracker/backend`: **5 passed**. Confirms required model validation and repeatable, non-destructive seeding.
- API — `npm run test:api --prefix octofit-tracker/backend`: **4 passed**. Confirms activity/team validation and persistence, leaderboard totals/ranks, and personalized workout suggestions.
- Frontend — `npm test --prefix octofit-tracker/frontend`: **15 passed**. Confirms API rendering, user-specific workout requests, loading states, empty states, and accessible error alerts across all four routes.
- Backend build — `npm run build --prefix octofit-tracker/backend`: **passed**.
- Frontend build — `npm run build --prefix octofit-tracker/frontend`: **passed**.
