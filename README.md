# UK Ransomware Findings

![GitHub Created At](https://img.shields.io/github/created-at/KieranPritchard/UK-Ransomware-Findings) ![GitHub License](https://img.shields.io/github/license/KieranPritchard/UK-Ransomware-Findings) ![GitHub commit activity](https://img.shields.io/github/commit-activity/t/KieranPritchard/UK-Ransomware-Findings) ![GitHub last commit](https://img.shields.io/github/last-commit/KieranPritchard/UK-Ransomware-Findings) ![GitHub language count](https://img.shields.io/github/languages/count/KieranPritchard/UK-Ransomware-Findings) ![GitHub Repo stars](https://img.shields.io/github/stars/KieranPritchard/UK-Ransomware-Findings)

## Project Description

### Objective

I wanted to build a dashboard that focuses on ransomware attacks in the UK. It imports victim and infostealer data from the [ransomware.live Pro API](https://api-pro.ransomware.live/docs), stores it in MongoDB, and shows the stored data on the dashboard.

### Features

- **UK-Only Data:** Requests victims with the country code `GB` and removes old non-UK records during a successful sync.
- **Startup Sync:** Pulls fresh data when the API starts. If the request or validation fails, the error is logged and the API starts with the data already stored.
- **Groups and Sectors:** Builds group and sector records from the UK victims.
- **Infostealer Data:** Stores snapshots and family counts when the API provides structured infostealer data.
- **Charts:** Shows snapshot captures from the last seven UTC days, and the top families using the latest snapshot for each UK victim.
- **Authentication:** Register, login and logout with bearer tokens that expire after seven days. Only SHA-256 hashes of the tokens are stored.

### Technology and Tools Used

- **Language:** TypeScript.
- **Framework/Library:** Next.js, Express, Mongoose.
- **Database:** MongoDB.
- **Tools:** Git, Docker Compose, npm, ransomware.live Pro API.

### Challenges Faced

**Custom Components:** This project is also the launchpad for my own component library, and I had problems implementing the components. The main one was getting the theme provider to apply accents, surfaces and light and dark mode.

**Logging:** While getting more DevOps practices into the project and making it production ready, I had problems setting up `pino-http`.

**Testing:** I struggled with some of the different asserts when writing my tests.

**Docker:** I also had some issues with the Docker configuration.

### Outcome

The finished project is a dashboard for UK ransomware findings, with an Express API that syncs and serves the data and a Next.js frontend that displays it.

## How to Use the Project

You will need Node.js 20 or newer, npm, Docker Compose and a ransomware.live API key.

1. **Clone The Repository:**

```bash
git clone https://github.com/KieranPritchard/UK-Ransomware-Findings.git
cd UK-Ransomware-Findings
```

2. **Configure The Environment:**
   - Copy `api/.env.example` to `api/.env` and set `RANSOMWARE_LIVE_API_KEY` and `MONGODB_URI`.
   - The example URI is for a local MongoDB instance. If you run the full Docker Compose stack, use `mongo` as the hostname instead of `localhost`.
   - Set the frontend API base URL with `NEXT_PUBLIC_API_URL` in `web/.env.local`.
   - The importer uses `https://api-pro.ransomware.live` by default. Override it with `RANSOMWARE_LIVE_API_URL` if needed.
   - Keep API keys and other secrets out of source control.

3. **Run The Project:**

   There are two options.

   **Option A: Run Locally**

   - Start MongoDB from the project root:

```bash
docker compose -f compose.mongodb.yaml up -d
```

   - Start the API in a separate terminal:

```bash
cd api
npm ci
npm run dev
```

   - The API listens at <http://localhost:4000>. Check it at <http://localhost:4000/api/health>.
   - Start the frontend in another terminal:

```bash
cd web
npm ci
npm run dev
```

   - Open <http://localhost:3000>.

   **Option B: Run The Full Docker Compose Stack**

   - Configure the root `.env` and `api/.env`, using `mongo` as the MongoDB hostname.
   - Run:

```bash
docker compose up --build
```

4. **Update The Data:**
   - The sync sends `GET /victims/?country=GB` with your key in the `X-API-KEY` header.
   - It doesn't run on a timer, so restart the API to fetch updates.

5. **Use The Authentication Routes:**
   - `POST /api/register` creates an account and returns a user and bearer token.
   - `POST /api/login` returns a user and bearer token.
   - `GET /api/me` returns the signed-in user.
   - `POST /api/logout` revokes the current token.
   - The last two need `Authorization: Bearer <token>`.
   - The frontend stores the token in `localStorage`. For production, consider an httpOnly cookie and review the CORS configuration to match.

## Licenses

License is located in the root of the repository.