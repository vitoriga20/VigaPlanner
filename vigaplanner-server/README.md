# VigaPlanner Server

Koa + TypeScript + MongoDB backend for VigaPlanner.

## Scripts

- `npm run dev` – start development server with hot reload
- `npm run build` – compile TypeScript to JavaScript
- `npm run start` – run compiled server
- `npm run test` – run unit + integration tests
- `npm run init:admin` – create the default admin user (from `.env`)

## Environment

Copy `.env.example` to `.env` and adjust values as needed.

## Local Development

1. Ensure MongoDB is running locally (default `mongodb://localhost:27017/vigaplanner`).
2. Create admin user:
   - `npm run init:admin`
3. Start server:
   - `npm run dev`

Server health endpoint:
- `GET /api/v1/health`

## Tests

- `npm test`
- Integration tests use `mongodb-memory-server`, so you don't need a real MongoDB instance for running tests.

