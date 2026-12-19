# Rent Recorder

Minimal monthly rent and utility tracker built with React, NestJS, and MongoDB.

## Requirements

- Node.js 20+
- MongoDB (local or Atlas)

## Run locally

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

Backend runs at `http://localhost:3333/api`.

### 2. Frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`).

## Record calculation

- Units = current electricity reading - previous reading
- Electricity cost = units × per-unit rate
- Total = electricity cost + trash + rent + other

The backend recalculates these values before saving. `other` defaults to 0.

## API

- `GET /api/rent-records`
- `GET /api/rent-records/:id`
- `POST /api/rent-records/import` (bulk import)\n- `POST /api/rent-records`
- `PATCH /api/rent-records/:id`
- `DELETE /api/rent-records/:id`

## Notes

- Set `MONGODB_URI` in `backend/.env`.
- The app intentionally keeps authentication out of this minimal starter.
