# CloudWise

## 1. Project overview
- **Name:** CloudWise
- **Student:** Bhavesh (Roll no: TODO)
- **Problem:** 2, CloudWise
- **Summary:** Recommends cloud service and deployment models, compares costs, and simulates elastic scaling.

## 2. System parameters
All in [`lib/config.js`](lib/config.js): target utilisation 70%, minimum 1 instance at every hour, scale-up delay 1 hour, 30-day month, and the ABES Cloud rate card.

Assumptions where the brief is silent:
- A new instance is billed from the hour it is launched and serves from the next. Scale-down is immediate. The day repeats, so hour 0 follows hour 23.
- A breach is an hour where serving instances are fewer than needed at 70% utilisation.
- "PaaS scales one instance at a time" means at most one instance added or removed per hour.
- SaaS pays storage and transfer; on-premise does not (flags in the config file).
- On-premise server count covers the peak.

## 3. Technical architecture
![Architecture](docs/architecture.png)

| Layer | Runs on | Service model | Why |
|---|---|---|---|
| Frontend | Vercel (Next.js pages) | PaaS | Git push deploys, no server to manage |
| Backend | Vercel serverless functions | PaaS (serverless) | Scales per request, scales to zero |
| Database | Neon Postgres | PaaS (database as a service) | Managed, free tier, scales to zero |
| Object storage | Not used | - | Not needed |

Deployment model: public cloud. The app is stateless; all saved data is in Postgres.

## 4. Proof of zero cost
Services: Vercel Hobby, Neon Free, GitHub public repository.
TODO after signup: confirm that no card was entered and no paid plan was started.

## 5. Scaling to 800 users
Pages and estimates run on serverless functions, so Vercel adds function instances as requests arrive. Estimates are pure CPU work with no database call. The likely first failure is database connections: each function instance keeps its own pool of up to 3, so many instances can exceed Neon's limit. Use Neon's **pooled** connection string (host contains `-pooler`). Other limits are the monthly free quotas; over them the project pauses and is not billed. This has not been load tested.

## 6. Setup and API
```
npm install
cp .env.example .env.local   # fill the values
npm run dev
npm test
```
Variables: `DATABASE_URL`, `ROLL_NO`. The table is created automatically.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/estimate` | Workload in, full breakdown out |
| GET | `/api/scenarios` | List saved scenarios |
| POST | `/api/scenarios` | Save `{ "name": "...", "workload": {...} }` |
| GET | `/api/scenarios/{id}` | One scenario with its estimate |
| GET | `/health` | `{ roll_no, problem, commit }` |

Workload (`template` can be `college-erp`, `food-delivery` or `steady`; or send `traffic` as 24 numbers):
```json
{ "users": 500, "template": "college-erp", "storageGb": 50, "dataOutGb": 100,
  "osControl": false, "onCampus": false, "community": false, "saasOk": false }
```
The response has `workload`, `recommendation`, `costs`, `elasticity`, `mixedPlan` and `breakEven`. Invalid input returns HTTP 400 with `{ "error": "..." }`.

## 7. Important links
- Live demo: TODO
- `/health`: TODO
- GitHub repository: TODO
- Demo video: TODO

## 8. Declaration
TODO: confirm in your own words. AI tools used: Claude (Anthropic) generated the initial code, tests, README and architecture diagram.
