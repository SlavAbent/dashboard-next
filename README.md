# Dashboard Next

A personal productivity dashboard for organizing tasks and folders, planning with a calendar or Kanban board, and keeping useful tools in one place.

## Features

- Create, edit, delete, filter, and organize tasks and folders.
- Plan tasks and folders in calendar views; move tasks between dates and folders.
- Manage work with Kanban columns and drag-and-drop.
- Add dashboard widgets for clocks, Pomodoro, tasks, weather, and chat.
- Search for weather by location and view the current forecast.
- Use private chat rooms with password-protected access.
- Organize work into up to five active projects with separate tasks and calendars.
- Choose a light, dark, or device theme.

## Tech stack

- React 19 and Next.js 16 (App Router)
- Express 5 API and Socket.IO
- PostgreSQL with Prisma
- Zustand, TanStack Query, and dnd-kit
- Tailwind CSS 4, Lucide, and Zod
- ESLint, Prettier, and Feature-Sliced Design

## Workspace packages

- @dashboard/pomodoro — Pomodoro timer and state.
- @dashboard/clock — compact, analog, and flip-clock widgets.
- @dashboard/weather — location search and weather forecast UI.
- @dashboard/chat — chat UI, message state, Socket.IO client, and server data loader.

The frontend imports these packages through their public @dashboard/* entry points. Package implementations live in packages/*/src and do not import from frontend/ or the root lib/ directory.

## Requirements

- Node.js 24 or newer
- pnpm 11
- Docker with Docker Compose

Colima is optional if Docker Desktop or another Docker-compatible runtime is available.

## Getting started

Clone the repository and install dependencies:

git clone https://github.com/SlavAbent/dashboard-next.git
cd dashboard-next
pnpm install

Create .env.local in the repository root:

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dashboard_db

AUTH_SECRET=replace_with_a_long_random_secret
AUTH_GOOGLE_ID=your_google_client_id
AUTH_GOOGLE_SECRET=your_google_client_secret

# Optional: enable weather search and forecasts.
NEXT_PUBLIC_OPENWEATHER_API_KEY=your_openweathermap_api_key

Google OAuth credentials are required to sign in. Configure the OAuth client’s authorized redirect URI as http://localhost:3000/api/auth/callback/google for local development. Keep secrets in .env.local; do not commit them.

Start the app:

pnpm dev

The pnpm dev script starts the PostgreSQL container, generates the Prisma client, applies available migrations, seeds the legacy demo chat messages, and starts the integrated Express and Next.js server. The app is available at http://localhost:3000 (http://localhost:3000).

The database data is stored in a Docker volume and persists when the container is stopped. Stop PostgreSQL with:

pnpm db:stop

Archived projects can be restored for 30 days. The configured Vercel cron runs daily and deletes expired projects and their data. Set a random `CRON_SECRET` in the deployment environment; the cleanup endpoint rejects requests when the secret is missing or incorrect. Other deployments need a scheduler that sends a GET request to `/api/v1/cron/cleanup-projects` with `Authorization: Bearer <CRON_SECRET>`.

The legacy board cleanup script is restricted to local databases and deletes all boards that are not attached to projects, including their tasks and folders. Run `node backend/scripts/delete-legacy-boards.ts --confirm` only when that deletion is intended. Production data deletion requires a separately approved procedure.

If you use Colima, start it before pnpm dev and select its Docker context when needed:

colima start
docker context use colima

Stop Colima only if you started it for this project:

colima stop

## Useful commands

| Command | Description |
|---|---|
| pnpm dev | Start PostgreSQL, apply migrations, seed demo chat messages, and run the app. |
| pnpm backend | Run the integrated backend and Next.js server without starting or migrating the database. |
| pnpm db:start | Start the PostgreSQL container. |
| pnpm db:stop | Stop PostgreSQL while preserving its data volume. |
| pnpm db:logs | Follow PostgreSQL container logs. |
| pnpm db:studio | Open Prisma Studio to inspect local database records. |
| pnpm db:generate | Generate the Prisma client. |
| pnpm db:migrate | Apply checked-in Prisma migrations. |
| pnpm db:migrate:prod | Apply pending migrations to the production database using Vercel credentials. |
| pnpm build | Build the Next.js application. |
| pnpm storybook | Run Storybook on port 6006. |
| pnpm lint | Run ESLint. |
| pnpm typecheck | Run TypeScript checks. |
| pnpm test | Run unit, backend, and Playwright component tests. |

## Project structure

backend/      Express API, authentication integration, chat sockets, and database scripts
frontend/     Next.js application organized with Feature-Sliced Design
packages/     Reusable workspace modules (chat, clock, pomodoro, weather, tailwind)
prisma/       Prisma schema and database migrations
