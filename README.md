# Gym Manager

A single-branch membership and attendance manager for front-desk staff.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB running locally, or a reachable MongoDB URI

## Run locally

```sh
npm install
npm run seed
npm run dev
```

The client runs at <http://localhost:5173> and the API at <http://localhost:4000>. The server connects to MongoDB using `MONGODB_URI` (default `mongodb://127.0.0.1:27017/gym`) and seeds it when empty. During the MongoDB migration, the legacy SQLite file at `server/data/gym.db` is retained for services not yet migrated; it is generated locally and must not be committed.

Seeded login for later app work: username `admin`, password `admin123`.

Other commands:

```sh
npm run seed  # safely seed MongoDB and the temporary SQLite compatibility store
npm run build # build the client
npm start     # start the API server
```

Set `PORT`, `JWT_SECRET`, and `MONGODB_URI` in `.env` when needed. Copy `.env.example` to `.env` for the defaults.
