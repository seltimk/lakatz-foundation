# Christo

Christo is a Christian digital media and community monorepo with a React consumer application, Express REST API, PostgreSQL/Prisma database, and Docker Compose local infrastructure.

## Architecture

- `frontend/`: React JSX, JavaScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand.
- `backend/`: Express, JavaScript, Prisma, JWT authentication and role-based middleware.
- `packages/shared`: shared JavaScript Zod schemas.
- `docker-compose.yml`: PostgreSQL and API services plus named media storage volume.

## Database relationships

Core entities include users, profiles, roles, refresh tokens, churches, church teams, preachers, artists, songs, albums, sermons, books, reels, playlists, comments, likes, follows, downloads, activity history, notifications, reports, audit logs, reversible actions and platform settings. Published content is soft-deletable and access to church content is intended to be enforced by church membership and role checks.

## Page structure

Home, Music, Reels, Sermons, Books, Explore, My Library, Profile, Auth, Church Dashboard and Master Admin Dashboard.

External services not yet configured include production object storage (S3/R2/Cloudinary), transactional email, push delivery and HLS transcoding. Development uses local media URLs and Docker-mounted uploads.

## Local setup

```bash
npm install
cp .env.example .env
# Set JWT_ACCESS_SECRET to a unique random value (for example, `openssl rand -base64 48`),
# and set ADMIN_EMAIL and ADMIN_PASSWORD (12-72 characters) in .env before continuing.
docker compose up -d postgres
npm run db:migrate
npm run db:seed
npm run dev
```

Web: `http://localhost:5173`

API: `http://localhost:4000/api`

The seed command creates or updates the `SUPER_ADMIN` account using `ADMIN_EMAIL` and
`ADMIN_PASSWORD` from `.env`. Sign in at `/auth`, then open `/admin` for the platform
dashboard or `/church` for the church workspace. Never reuse development credentials
in a deployed environment.

## API documentation

With the API running, request `GET /api/docs` for an endpoint overview. Protected routes require `Authorization: Bearer <access-token>`.

## Key route groups

- Authentication: `/api/auth/*`
- Public and filterable catalog: `/api/catalog/*`
- Likes, follows, comments, saved content, downloads, history and playlists: `/api/community/*`
- Church applications and organisation-owned sermon management: `/api/churches/*`
- Master administration, reports, audit logs and reversible actions: `/api/admin/*`
- Local media uploads: `/api/uploads`
