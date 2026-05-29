# Service Architecture Graph Query Engine

RESTful API for querying a service architecture graph — loading a JSON representation of microservices, their dependencies, and infrastructure sinks, then exposing endpoints to explore routes through the graph with composable filters.

## Decisions & Assumptions

### Why In-Memory Graph (no database)

The dataset is small (~46 nodes, ~96 edges) and read-only. An in-memory adjacency list (`Map<string, string[]>`) gives O(1) neighbor lookups and keeps the project dependency-free from databases. There's no mutation, no concurrency on writes, and no persistence requirement — a database would add complexity with zero benefit.

### Why DFS for Route Finding

Routes are full directed paths from source nodes to terminal nodes (sinks/leaves). DFS with backtracking naturally enumerates all such paths while handling cycles via a per-path visited set. For this graph size, execution is sub-millisecond.

### Why Express

Most recognized Node.js framework, minimal setup, sufficient for the scope. Fastify would offer better performance, but for ~46 nodes that difference is irrelevant.

### Filter System Design (Strategy + Registry)

Each filter is a pure predicate function: `(route, nodeMap) => boolean`. A `FilterRegistry` holds named filters in a `Map`. Adding a new filter is one function + one `register()` call — no changes to existing code (Open-Closed Principle).

Filters combine via AND logic through query parameters. This keeps the API simple while allowing any combination.

### Sink Definition

The task mentions "rds/sql" as sinks. Instead of hardcoding specific kinds, any node where `kind !== "service"` is treated as a sink. This handles `rds`, `sqs`, and any future infrastructure node types without code changes.

### JSON as Source of Truth

The schema diagram (schema.png) and JSON file have discrepancies (e.g., `assurance-service` referenced in edges but missing from nodes, `gateway` routing not fully described). The JSON file is treated as the single source of truth. Missing node references in edges are logged as warnings and skipped.

### Graph Response Format

The API returns `{ nodes, edges, routes }` — a structure directly consumable by graph visualization libraries (D3, Cytoscape, React Flow). When filters are applied, only nodes and edges participating in matched routes are returned, reducing payload size for the client.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js 22 / TypeScript | Runtime & type safety |
| Express | HTTP framework |
| Zod | Query parameter validation |
| Pino | Structured JSON logging |
| Docker | Containerized deployment |

## API Endpoints

### `GET /health`
Health check. Returns `{ "status": "ok" }`.

### `GET /api/graph`
Returns the full graph — all nodes and edges.

### `GET /api/routes`
Returns all routes (paths from source nodes to terminal nodes).

Query parameters (combinable, AND logic):

| Parameter | Type | Description |
|---|---|---|
| `startPublic` | boolean | Routes starting from a public service (`publicExposed: true`) |
| `endSink` | boolean | Routes ending in a sink node (`kind !== "service"`) |
| `hasVulnerability` | boolean | Routes containing at least one node with vulnerabilities |

**Examples:**
```
GET /api/routes?endSink=true
GET /api/routes?startPublic=true&hasVulnerability=true
GET /api/routes?startPublic=true&endSink=true&hasVulnerability=true
```

### `GET /api/filters`
Returns the list of available filter names.

## Project Structure

```
src/
├── index.ts                        # App bootstrap
├── config.ts                       # Environment config
├── logger.ts                       # Pino logger
├── types/index.ts                  # TypeScript interfaces
├── graph/
│   ├── graph.ts                    # Graph class (adjacency list, route finding)
│   ├── loader.ts                   # JSON loading & normalization
│   └── filters.ts                  # Filter registry & predicates
├── services/graph.service.ts       # Business logic
├── controllers/graph.controller.ts # Request handling
├── routes/graph.routes.ts          # Express router
├── schemas/query.schema.ts         # Zod validation schemas
└── middleware/error.middleware.ts   # Error handling
```

## Running

### Local
```bash
cp .env.example .env
npm install
npm run dev
```

### Docker
```bash
cp .env.example .env
docker compose up
```

The API will be available at `http://localhost:3000`.
