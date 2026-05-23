# Deployment Guide

## Backend on Railway or Render

1. Create a PostgreSQL database.
2. Set environment variables:

```text
DATABASE_URL=postgresql://...
JWT_SECRET=<long random secret>
JWT_EXPIRES_IN=7d
PORT=4000
CORS_ORIGIN=https://your-frontend-domain
OPENAI_API_KEY=<optional>
OPENAI_MODEL=gpt-4.1-mini
```

3. Build command:

```bash
npm install && npm run db:generate && npm run build -w @nplus/backend
```

4. Start command:

```bash
cd apps/backend && npx prisma db push && npm run db:seed && npm run start
```

For production migrations, replace `prisma db push` with `prisma migrate deploy` after creating migrations.

## Frontend on Vercel

1. Set the project root to `apps/frontend` or use the monorepo workspace.
2. Set:

```text
NEXT_PUBLIC_API_URL=https://your-api-domain/api
```

3. Build command:

```bash
npm run build
```

4. Output is the standard Next.js production app.

## Production Notes

- Use a strong JWT secret and rotate it when needed.
- Restrict CORS to the deployed frontend domain.
- Enable managed PostgreSQL backups.
- Move from `prisma db push` to migrations before production release.
- Add API rate limits per user for AI generation endpoints.
- Configure observability for API latency, exam submissions, and AI generation failures.
