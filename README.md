# DevFlow API

Lightweight task management REST API built with Express and SQLite.

## Quick Start

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/tasks` | List tasks (query: status, priority, created_after, created_before, limit, offset) |
| GET | `/api/tasks/:id` | Get task by ID |
| POST | `/api/tasks` | Create task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

## Task Schema

```json
{
  "title": "string (required, 1-200 chars)",
  "description": "string (optional, max 2000 chars)",
  "status": "todo | in_progress | done",
  "priority": "low | medium | high",
  "due_date": "ISO 8601 datetime (optional)"
}
```

## Development

```bash
npm test          # Run tests with coverage
npm run lint      # ESLint
npm run dev       # Start with nodemon
```

## License

MIT
