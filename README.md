# SnipRun

A lightweight, Node.js-powered REST API that turns arbitrary code snippets into instantly executable, sandboxed micro-services. Built on Express and Docker with strict resource quotas, network isolation, and immutable runtime environments.

## Features

- **Execute Code**: POST a snippet in JavaScript, TypeScript, Python, or Go
- **Sandboxed Execution**: Run untrusted code safely in isolated Docker containers
- **Real-time Streaming**: SSE streaming for stdout, stderr, and execution metrics
- **Dependency Support**: Install npm packages, Python libraries, or Go modules
- **Snippet Management**: Save, version, and share code snippets
- **Embeddable Widgets**: Embed run-code widgets in documentation or education platforms
- **User Authentication**: JWT auth and API keys for programmatic access
- **Rate Limiting**: Per-user rate limits to prevent abuse
- **Admin Dashboard**: Manage users and monitor system health

## Tech Stack

- **API Server**: Node.js, Express, TypeScript
- **Database**: PostgreSQL (snippets, runs, users)
- **Cache/Queue**: Redis + Bull (job processing)
- **Container Runtime**: Docker (code execution isolation)
- **Frontend**: React, TypeScript, Vite, Zustand, CodeMirror

## Quick Start

### Prerequisites

- Node.js 20+
- Docker
- PostgreSQL 15+
- Redis 7+

### Environment Setup

1. Clone the repository:
```bash
git clone https://github.com/yourusername/sniprun.git
cd sniprun
```

2. Copy the environment template:
```bash
cp .env.example .env
```

3. Configure your `.env` file:
```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sniprun
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-change-in-production
DOCKER_HOST=unix:///var/run/docker.sock
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_MAX_RUNS_PER_HOUR=100
DEFAULT_TIMEOUT_SECONDS=30
DEFAULT_MEMORY_MB=256
DEFAULT_CPU_SHARES=512
```

### Development

1. Install dependencies:
```bash
npm install
cd web && npm install && cd ..
```

2. Start PostgreSQL and Redis (using Docker):
```bash
docker run -d --name sniprun-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sniprun \
  -p 5432:5432 \
  postgres:15-alpine

docker run -d --name sniprun-redis \
  -p 6379:6379 \
  redis:7-alpine
```

3. Run database migrations:
```bash
npm run migrate
```

4. Start the API server and worker:
```bash
# Terminal 1: API Server
npm run dev:api

# Terminal 2: Worker
npm run worker

# Terminal 3: Frontend (in web directory)
cd web && npm run dev
```

5. Access the web console at `http://localhost:5173`

### Docker Compose (Recommended for Production)

```bash
docker-compose up -d
```

## API Documentation

### Authentication

#### Sign Up
```http
POST /v1/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  }
}
```

### Code Execution

#### Execute Snippet
```http
POST /v1/runs
Content-Type: application/json
Authorization: Bearer <token>

{
  "language": "js",
  "code": "console.log('Hello, World!');",
  "dependencies": {
    "lodash": "^4.17.21"
  },
  "timeout": 30
}
```

Response:
```json
{
  "run_id": "uuid",
  "status": "queued",
  "stream_url": "/v1/runs/uuid/stream"
}
```

#### Stream Output (SSE)
```http
GET /v1/runs/:id/stream
```

Events:
- `output`: `{"output_type": "stdout|stderr", "content": "..."}`
- `metrics`: `{"cpu_time_ms": 45, "memory_peak_kb": 1024, "wall_time_ms": 120}`
- `done`: `{"exit_code": 0, "status": "completed"}`
- `error`: `{"message": "..."}`

#### Get Run Details
```http
GET /v1/runs/:id
Authorization: Bearer <token>
```

### Snippets

#### Create Snippet
```http
POST /v1/snippets
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Hello World",
  "description": "A simple greeting",
  "language": "js",
  "code": "console.log('Hello, World!');",
  "dependencies": {},
  "visibility": "private"
}
```

#### List Snippets
```http
GET /v1/snippets?page=1&limit=20&language=js&visibility=public
Authorization: Bearer <token>
```

#### Update Snippet
```http
PUT /v1/snippets/:id
Content-Type: application/json
Authorization: Bearer <token>

{
  "title": "Updated Title",
  "code": "console.log('Updated!');"
}
```

#### Get Snippet Versions
```http
GET /v1/snippets/:id/versions
Authorization: Bearer <token>
```

### API Keys

#### Create API Key
```http
POST /v1/auth/api-keys
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My API Key"
}
```

#### List API Keys
```http
GET /v1/auth/api-keys
Authorization: Bearer <token>
```

### Admin Endpoints

#### Get System Stats
```http
GET /v1/admin/stats
Authorization: Bearer <token> (admin only)
```

#### List All Users
```http
GET /v1/admin/users?page=1&limit=20
Authorization: Bearer <token> (admin only)
```

#### Update User Role
```http
PATCH /v1/admin/users/:id
Authorization: Bearer <token> (admin only)
Content-Type: application/json

{
  "role": "admin"
}
```

## Supported Languages

| Language | Version | Image |
|----------|---------|-------|
| JavaScript | Node.js 20 | `node:20-alpine` |
| TypeScript | Node.js 20 + ts-node | `node:20-alpine` |
| Python | 3.11 | `python:3.11-alpine` |
| Go | 1.21 | `golang:1.21-alpine` |

## Resource Limits

| Resource | Default Limit |
|----------|--------------|
| Memory | 256 MB |
| CPU Shares | 512 (0.5 cores) |
| Timeout | 30 seconds |
| Disk (tmpfs) | 50 MB |
| Network | Disabled (except package downloads) |

## Embeddable Widget

Add a run-code widget to your website:

```html
<script src="https://your-sniprun-instance.com/widget.js"></script>

<sniprun-widget
  code="console.log('Hello!');"
  language="js"
  theme="dark"
  api-url="https://your-sniprun-instance.com">
</sniprun-widget>
```

## Project Structure

```
sniprun/
├── src/
│   ├── api/                 # Express API server
│   │   ├── index.ts         # Main entry point
│   │   ├── routes/          # API routes
│   │   │   ├── runs.ts      # Code execution endpoints
│   │   │   ├── snippets.ts  # Snippet CRUD
│   │   │   ├── auth.ts      # Authentication
│   │   │   └── admin.ts     # Admin endpoints
│   │   └── middleware/      # Express middleware
│   │       ├── auth.ts      # JWT authentication
│   │       ├── rateLimiter.ts
│   │       └── validation.ts
│   ├── services/            # Business logic
│   │   ├── userService.ts
│   │   ├── snippetService.ts
│   │   ├── runService.ts
│   │   ├── dockerService.ts
│   │   ├── queueService.ts
│   │   ├── redis.ts
│   │   └── logger.ts
│   ├── worker/              # Background job worker
│   │   └── index.ts
│   ├── db/                  # Database utilities
│   │   └── pool.ts
│   └── types/              # TypeScript types
│       └── index.ts
├── web/                     # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── store/           # Zustand stores
│   │   ├── utils/           # Utilities
│   │   └── types/           # Frontend types
│   └── public/
│       └── widget.js        # Embeddable widget
├── docker/                  # Docker configurations
│   ├── Dockerfile.api
│   └── Dockerfile.worker
├── migrations/              # Database migrations
│   └── init.sql
├── docker-compose.yml
└── package.json
```

## Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests (requires running server)
npm run test:e2e
```

## Deployment

### Docker Compose (Single Server)

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### Environment Variables for Production

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Environment mode | Yes |
| `PORT` | API server port | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `DOCKER_HOST` | Docker socket path | Yes |
| `RATE_LIMIT_*` | Rate limiting configuration | No |

## Security Considerations

- All code executes in isolated Docker containers
- Network access is disabled except for package downloads
- Resource limits prevent fork bombs and memory exhaustion
- Rate limiting prevents abuse
- JWT tokens expire after 7 days
- API keys are hashed before storage

## License

MIT
