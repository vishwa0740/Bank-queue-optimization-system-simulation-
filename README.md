# Bank Queue Optimization System — MERN Edition

A full-stack rebuild of the original Java + HTML Canvas project.

## Architecture

- **MongoDB / Mongoose:** stores simulation sessions and completed customer records.
- **Node.js / Express:** owns the simulation, routing protocol, arrival rates, teller processing and REST controls.
- **Socket.IO:** streams authoritative simulation state to the browser.
- **React / Vite:** dashboard interface and controls.
- **Canvas 2D + GSAP:** retains the original animated bank corridor and teller visualisation.

The original page and Java server ran separate simulations. This rebuild intentionally makes the backend the single source of truth.

## Requirements

- Node.js 20+
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Set `MONGO_URI` in `server/.env`. For local MongoDB, the default is:

```env
MONGO_URI=mongodb://127.0.0.1:27017/bqs
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

### 2. Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173.

## Features

- Live customer arrival simulation with independent regular and VIP arrival rates.
- Standard FIFO: earliest arrival is served first regardless of category.
- Optimized Priority: VIP customers are served before regular customers; FIFO is maintained within each category.
- VIP scheduling uses a custom binary Min-Heap.
- Regular scheduling uses a custom LinkedList FIFO queue.
- Three tellers with different service speed factors.
- VIP specialist is preferred for VIP customers when available.
- Pause, resume, change routing protocol, adjust arrival rates and reset.
- Live average wait estimate, queue length, served count and teller metrics.
- Canvas customer movement and teller countdown indicators.
- MongoDB persistence for completed customers and simulation sessions.
- Session history endpoint.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/simulation/state` | Current simulation state |
| POST | `/api/simulation/pause` | Pause |
| POST | `/api/simulation/resume` | Resume |
| POST | `/api/simulation/mode` | `{ "mode": "FIFO" }` or `{ "mode": "PRIORITY" }` |
| POST | `/api/simulation/rates` | `{ "regular": 30, "vip": 15 }` |
| POST | `/api/simulation/reset` | Start a fresh simulation |
| GET | `/api/simulation/sessions` | Recent persisted sessions |
| GET | `/api/simulation/sessions/:id/customers` | Completed customers in a session |

## Migration map

The original Java source files are not needed at runtime after migration:

| Original file | MERN replacement |
|---|---|
| `Customer.java` | `server/src/simulation/Customer.js` |
| `QueueManager.java` | `server/src/algorithms/QueueManager.js` |
| `Teller.java` | `server/src/simulation/Teller.js` |
| `Dashboard.java` | `server/src/simulation/Simulation.js`, `server/src/routes/simulationRoutes.js`, `server/src/index.js` |
| `index.html` | `client/index.html`, `client/src/App.jsx`, `client/src/components/SimulationCanvas.jsx`, `client/src/styles.css` |

Do not overwrite the old project immediately. Run this new project beside it, verify the behaviour, then use the migration checklist at the end of this README.

## Notes on the rebuilt simulation

The previous browser page generated customers locally while the Java server generated a second independent simulation. In this version, only the backend generates customers and advances tellers. React receives state updates over Socket.IO and renders them.

The original Java backend and browser script disagreed about arrival generation and service-time rounding. This rebuild uses the browser UI’s independent regular/VIP arrival-rate sliders (with the original 0.8–1.2 jitter), while teller service duration follows the Java backend’s integer-truncation rule. The average wait value is an estimate based on queue composition, not a measured historical average. Completed customer records include actual waiting and service durations, so a later analytics page can show measured averages.
