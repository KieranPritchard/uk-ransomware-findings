# UK Ransomware Findings

A UK-focused ransomware findings dashboard built with Next.js, Express,
MongoDB, and Mongoose. It imports victim and infostealer data from the
[ransomware.live Pro API](https://api-pro.ransomware.live/docs), then serves
the stored data to the dashboard.

## Requirements

- Node.js 20 or newer and npm
- Docker Compose
- A ransomware.live API key

## Configuration

Copy `api/.env.example` to `api/.env` and set `RANSOMWARE_LIVE_API_KEY` and
`MONGODB_URI`. The example MongoDB URI is for a local MongoDB instance. When
running the full Docker Compose stack, use the `mongo` service as the
MongoDB hostname instead of `localhost`.

The importer defaults to `https://api-pro.ransomware.live`. Override the
upstream base URL with `RANSOMWARE_LIVE_API_URL` if needed. Keep API keys and
other secrets out of source control.

The frontend API base URL is configured with `NEXT_PUBLIC_API_URL` in
`web/.env.local`.

## Run locally

Start MongoDB from the project root:

```bash
docker compose -f compose.mongodb.yaml up -d
```

Start the API in a separate terminal:

```bash
cd api
npm ci
npm run dev
```

The API listens at <http://localhost:4000>. Check
<http://localhost:4000/api/health>.

Start the frontend in another terminal:

```bash
cd web
npm ci
npm run dev
```

Open <http://localhost:3000>.

To run the complete Docker Compose stack instead, configure the root `.env`
and `api/.env`, then run `docker compose up --build`.

## Ransomware.live data sync

The API syncs once when it starts by requesting
`GET /victims/?country=GB` from ransomware.live and sending the configured key
in the `X-API-KEY` header. `GB` is the ISO country code for the United Kingdom.

Victims are upserted by their ransomware.live ID. Group and sector records are
derived from those UK victims. Infostealer snapshots and family counts are
stored when the API provides structured infostealer data. Old non-UK imported
victims and their linked snapshot/family records are removed during a
successful sync; groups and sectors not linked to UK victims are also removed.
The API's victim, group, sector, snapshot, and family list endpoints return
UK-linked data.

The sync runs at API startup, not on a timer; restart the API to fetch updates.
If the upstream request or data validation fails, the error is logged and the
API starts with the data already stored in MongoDB.

The snapshot activity chart shows captures from the last seven UTC days. The
top-families chart aggregates the latest snapshot per UK victim.

## Authentication routes

- `POST /api/register` creates an account and returns a user and bearer token.
- `POST /api/login` returns a user and bearer token.
- `GET /api/me` returns the signed-in user.
- `POST /api/logout` revokes the current token.

The last two routes require `Authorization: Bearer <token>`. Tokens expire
after seven days, and only their SHA-256 hashes are stored in MongoDB. The
frontend stores the token in browser `localStorage`; for production, consider
an httpOnly-cookie design and review the corresponding CORS configuration.
