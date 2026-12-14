# NammaCommute 🚇🛺

Split your last-mile auto fare with people leaving the same Namma Metro station.

## ✨ Features

- Post, join and leave shared auto splits, with a live per-head fare
- Station line filter and destination search
- Atomic seat booking, so a ride can't be overbooked
- Share a ride through your phone's share sheet or WhatsApp
- Rides refresh every 15 seconds and drop off the list after 3 hours
- Feeder bus board (sample timings, not live BMTC data)
- Mobile friendly, with dark mode

## 🛠️ Tech stack

React, Vite, Axios, Node.js, Express 5, MongoDB Atlas and Mongoose. Express serves both the API and the built frontend.

## 🚀 Run locally

Needs Node 22.12 or newer.

```bash
npm run build
npm start                      # http://localhost:10000
cd client && npm run dev       # optional hot reload, in a second terminal
```

## ☁️ Deploy (Render or similar)

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Start command | `npm start` |
| Environment variable (optional) | `MONGO_URI` |

## 🔌 API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server and database status |
| GET | `/api/feeders` | Feeder bus list |
| GET | `/api/rides?station=` | Recent rides |
| POST | `/api/rides` | Create a split |
| PATCH | `/api/rides/:id/join` | Take a seat |
| PATCH | `/api/rides/:id/leave` | Give up your seat (needs your seat key) |

## ⚠️ Limitations

There are no user accounts. Seat ownership is remembered in the browser, and rider names are visible to everyone.

## 👥 Team & Roles

| Member | Role | Responsibilities |
| :--- | :--- | :--- |
| **BS Prajwal** | Tech Lead | System architecture, code review, feature scoping, and release coordination |
| **Civin VV** | Backend / API Developer | Express server (`server/index.js`), REST API routes, request validation, and error handling |
| **Manjunath** | Frontend UI Developer | React interface (`client/src/App.jsx`), feeder/ride cards, and live per-head fare split UI |
| **Baasim Ahmed** | Database Integration Developer | Mongoose schema (`server/models/Ride.js`), MongoDB Atlas integration, and query optimization |
| **Daanish SC** | DevOps, Deployer & Tester | Git repository hygiene, build/start configuration, end-to-end testing, and `/api/health` verification |
