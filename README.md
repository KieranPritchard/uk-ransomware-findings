# Next.js + Express + MongoDB starter

This project uses Next.js with TypeScript and Tailwind for the frontend,
Express for the JSON API, and MongoDB with Mongoose for persistence. The API
supports account registration, login, session checks, and revocable bearer-token
sessions.

## Authentication routes

- `POST /api/register` creates an account and returns a user and bearer token.
- `POST /api/login` returns a user and bearer token.
- `GET /api/me` returns the signed-in user.
- `POST /api/logout` revokes the current token.

The last two routes require `Authorization: Bearer <token>`. Tokens expire
after seven days, and only their SHA-256 hashes are stored in MongoDB. The
frontend stores the token in browser `localStorage`; for production, consider
an httpOnly-cookie design and review the corresponding CORS configuration.

## Requirements

- Node.js 20 or newer and npm
- Docker Compose

## Start MongoDB

From the project root:

```bash
docker compose -f compose.mongodb.yaml up -d
```

The local development connection string is in `api/.env`. Change it and the
credentials in `compose.mongodb.yaml` before using this setup outside local
development.

## Start the API

In a terminal, from the project root:

```bash
cd api
npm run dev
```

The API runs at <http://localhost:4000>. Check it at
<http://localhost:4000/api/health>.

For a production-style run:

```bash
cd api
npm run build
npm start
```

## Start the frontend

In another terminal, from the project root:

```bash
cd web
npm run dev
```

Open <http://localhost:3000>. The API base URL is configured in
`web/.env.local`.
