# Lakatz

Lakatz is a Christian digital media and community monorepo with a React consumer application, Express REST API, PostgreSQL/Prisma database, and Docker Compose local infrastructure.

## Architecture

- `frontend/`: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand.
- `backend/`: Express, TypeScript, Prisma, JWT authentication and role-based middleware.
- `packages/shared`: shared Zod schemas and generated shared TypeScript declarations.
- `docker-compose.yml`: PostgreSQL and API services plus named media storage volume.

## Database relationships

Core entities include users, profiles, roles, refresh tokens, churches, church teams, preachers, artists, songs, albums, sermons, books, reels, playlists, comments, likes, follows, downloads, activity history, notifications, reports, audit logs, reversible actions and platform settings. Published content is soft-deletable and access to church content is intended to be enforced by church membership and role checks.

## Page structure

Home, Music, Reels, Sermons, Books, Explore, My Library, Profile, Auth, Church Dashboard and Master Admin Dashboard.

External services not yet configured include production object storage (S3/R2/Cloudinary), transactional email, push delivery and HLS transcoding. Development uses local media URLs and Docker-mounted uploads.

## Local setup

```bash
npm install
docker compose up -d postgres
npm run db:migrate
npm run db:seed
npm run dev
```

Web: `http://localhost:5173`

API: `http://localhost:4000/api`

Seed administrator: `admin@lakatz.local`

Seed password: `Lakatz!2026`

The seed administrator is for local development only. Change or remove seeded credentials in deployed environments.

## API documentation

With the API running, request `GET /api/docs` for an endpoint overview. Protected routes require `Authorization: Bearer <access-token>`.

## Key route groups

- Authentication: `/api/auth/*`
- Public and filterable catalog: `/api/catalog/*`
- Likes, follows, comments, saved content, downloads, history and playlists: `/api/community/*`
- Church applications and organisation-owned sermon management: `/api/churches/*`
- Master administration, reports, audit logs and reversible actions: `/api/admin/*`
- Local media uploads: `/api/uploads`
