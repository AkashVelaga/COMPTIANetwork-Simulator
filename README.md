# CompTIA Network+ Master Simulator

Full-stack AI-powered exam simulator for the CompTIA Network+ N10-009 pattern. The app uses the syllabus content supplied in the prompt as its topic source: OSI model, networking devices, network functions, cloud/VPC concepts, IP/TCP/UDP behavior, TTL, and common ports/protocols.

## What Is Included

- Next.js + React + TypeScript + Tailwind frontend
- Express.js + Prisma backend
- PostgreSQL schema for users, exams, questions, answers, reports, weak areas, study plans, PBQ results, analytics, and leaderboard
- JWT authentication with bcrypt password hashing
- Weighted 90-question exam generator using the N10-009 domain distribution
- PBQ, matching, drag/drop-style, CLI, log analysis, subnetting, and troubleshooting question handling
- CompTIA-like scaled scoring from 100-900 with 720 passing target
- AI question engine with optional OpenAI API key and deterministic fallback generation
- Dashboard analytics, weak-area detection, readiness predictor, and study-plan generation
- Docker Compose setup for local PostgreSQL, API, and web app

## Folder Structure

```text
apps/
  backend/
    prisma/schema.prisma
    prisma/seed.ts
    src/
      data/              syllabus and seed question references
      routes/            REST API modules
      services/          exam, AI question, analytics, subnetting, terminal engines
      middleware/        auth and error handling
  frontend/
    app/                 Next.js app router pages
    components/          dashboard, exam, PBQ, and UI components
    lib/                 API client and shared types
docs/
  DEPLOYMENT.md
  SYLLABUS_COVERAGE.md
docker-compose.yml
```

## Local Development

1. Copy `.env.example` to `.env` and set `DATABASE_URL` plus a long `JWT_SECRET`.
2. Install dependencies:

```bash
npm install
```

3. Start PostgreSQL:

```bash
docker compose up -d postgres
```

4. Prepare the database:

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

5. Start both apps:

```bash
npm run dev
```

Frontend: `http://localhost:3000`  
Backend health: `http://localhost:4000/health`

The frontend automatically creates/uses a demo session through `POST /api/auth/demo`.

## Docker

```bash
docker compose up --build
```

The API container runs `prisma db push`, seeds demo questions, and starts the Express server.

## AI Question Generation

Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL`. If no key is configured, the simulator still works using deterministic certification-style templates based on the encoded syllabus.

## Demo Account

Email: `demo@networkplus.local`  
Password: `Network+Demo123`
