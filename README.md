# GridSense

Swedish electricity price intelligence. See what power costs right now across Sweden's four price areas, explore hourly and historical prices, and find the cheapest time to run flexible appliances.

---

## Prerequisites

You only need two things installed:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — includes Docker Compose
- Nothing else. .NET and Node are handled inside the containers.

---

## Running locally

**1. Clone the repo**

```bash
git clone <repo-url>
cd GridSense
```

**2. Create your environment file**

```bash
cp .env.example .env
```

The defaults in `.env.example` work for local development. No editing needed to get started.

**3. Start everything**

```bash
docker compose up --build
```

That's it. Docker will:
- Pull and start PostgreSQL
- Build and start the .NET API (runs database migrations automatically on first boot)
- Build and start the Angular frontend via nginx
- Trigger the first price sync from Spotwatts in the background

First build takes 3–5 minutes. Subsequent starts are fast.

**Open in your browser**

| Service | URL |
|---|---|
| App | http://localhost:4200 |
| API | http://localhost:8080 |
| Swagger | http://localhost:8080/swagger |
| Health check | http://localhost:8080/api/health |

---

## Stopping

```bash
# Stop containers, keep the database
docker compose down

# Stop and wipe the database (fresh start)
docker compose down -v
```

---

## Price data

Prices come from [Spotwatts](https://spotwatts.com/en/api) — free, no API key or account required.

The backend fetches prices on startup and every 60 minutes. Tomorrow's prices (published around 13:00 CET) are picked up automatically.

**Supported areas**

| Code | Location |
|---|---|
| SE1 | Luleå (North) |
| SE2 | Sundsvall |
| SE3 | Stockholm |
| SE4 | Malmö (South) |

---

## Project structure

```
GridSense/
├── src/
│   ├── backend/                  # ASP.NET Core 8 solution
│   │   ├── GridSense.Api/        # HTTP layer — controllers, startup
│   │   ├── GridSense.Application/# Business logic, services, interfaces
│   │   ├── GridSense.Domain/     # Entities and enums
│   │   └── GridSense.Infrastructure/ # EF Core, Spotwatts provider, background sync
│   └── frontend/                 # Angular 18 app
│       └── src/app/
│           ├── pages/            # Overview, Prices, History, Smart Shift, Price areas
│           ├── components/       # Shared UI components
│           ├── services/         # API client, area selector, i18n
│           └── models/           # TypeScript interfaces
├── tests/
│   └── GridSense.Tests/          # xUnit backend tests
├── .env.example                  # Copy to .env before first run
├── docker-compose.yml
└── README.md
```

---

## API reference

All endpoints are under `http://localhost:8080`.

```
GET  /api/health
GET  /api/areas
GET  /api/prices/current?area=SE3
GET  /api/prices/hourly?area=SE3&date=2024-12-15
GET  /api/prices/summary?area=SE3&date=today
GET  /api/prices/summary?area=SE3&date=tomorrow
GET  /api/prices/history?area=SE3&from=2024-12-01&to=2024-12-15
GET  /api/prices/areas/comparison
POST /api/smart-shift/recommendations
```

**Smart Shift request body**

```json
{
  "area": "SE3",
  "activityName": "Washing machine",
  "energyKwh": 1.0,
  "durationMinutes": 120,
  "earliestStart": "2024-12-15T18:00:00Z",
  "latestEnd": "2024-12-16T08:00:00Z"
}
```

---

## Running tests

Tests run inside Docker or locally if you have the .NET 8 SDK installed.

**With Docker (no SDK needed)**

```bash
docker run --rm \
  -v "$(pwd)/src/backend":/src/backend \
  -v "$(pwd)/tests":/tests \
  -w /tests/GridSense.Tests \
  mcr.microsoft.com/dotnet/sdk:8.0 \
  dotnet test --logger "console;verbosity=minimal"
```

**With the .NET SDK installed**

```bash
dotnet test tests/GridSense.Tests
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Angular 18, Tailwind CSS 3, Apache ECharts, Lucide icons |
| Backend | ASP.NET Core 8, C# |
| Database | PostgreSQL 16 via Entity Framework Core 8 |
| Background sync | .NET hosted service, syncs every 60 min |
| Infrastructure | Docker Compose |
| Tests | xUnit, Moq, EF Core InMemory |
| CI | GitHub Actions |

---

## Environment variables

Defined in `.env` (copied from `.env.example`). Never commit `.env` — it's gitignored.

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_DB` | Database name | `gridsense` |
| `POSTGRES_USER` | Database user | `gridsense` |
| `POSTGRES_PASSWORD` | Database password | `gridsense_dev` |
| `ASPNETCORE_ENVIRONMENT` | .NET environment | `Development` |
| `Spotwatts__BaseUrl` | Spotwatts API base URL | `https://spotwatts.com/api/v1` |
| `Spotwatts__TimeoutSeconds` | HTTP timeout for Spotwatts requests | `30` |
| `Spotwatts__CacheMinutes` | How long to cache today's prices | `55` |

---

## Attribution

Prices are sourced from [Spotwatts](https://spotwatts.com) and displayed with the required attribution link on every page that shows prices. Source data originates from the [ENTSO-E Transparency Platform](https://transparency.entsoe.eu/).
