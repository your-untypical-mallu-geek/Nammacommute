# NammaCommute 🚇🛺

**NammaCommute** is a real-time Bengaluru last-mile commuter web application that helps Namma Metro passengers check BMTC metro feeder bus statuses and split auto-rickshaw fares with fellow riders heading in the same direction.

## 👥 Team & Roles

| Member | Role | Responsibilities |
| :--- | :--- | :--- |
| **BS Prajwal** | Tech Lead | System architecture, code review, feature scoping, and release coordination |
| **Civin VV** | Backend / API Developer | Express server (`server/index.js`), REST API routes, request validation, and error handling |
| **Manjunath** | Frontend UI Developer | React interface (`client/src/App.jsx`), feeder/ride cards, and live per-head fare split UI |
| **Baasim Ahmed** | Database Integration Developer | Mongoose schema (`server/models/Ride.js`), MongoDB Atlas integration, and query optimization |
| **Daanish SC** | DevOps, Deployer & Tester | Git repository hygiene, build/start configuration, end-to-end testing, and `/api/health` verification |

## ✨ Features

* **Live BMTC Metro Feeder Status:** View active feeder bus routes (`MF-1`, `MF-12`, `KIA-8`), estimated arrival times (ETA), and crowd levels.
* **Shared Auto-Rickshaw Splits:** Start a fare-split listing from any major Namma Metro station (Indiranagar, MG Road, Majestic, Jayanagar, Whitefield) by specifying your exit gate, destination, and total fare.
* **Dynamic Per-Head Fare Calculation:** Automatically recalculates the per-person cost as co-riders join and marks the ride `FULL` once seat capacity is reached.
* **Single-Server Architecture:** Express serves both the REST API (`/api/*`) and the compiled React production bundle (`client/dist`) from a single origin.

## 🛠️ Tech Stack

* **Frontend:** React, Vite, Axios
* **Backend:** Node.js, Express
* **Database:** MongoDB Atlas & Mongoose

## 📂 Project Structure

```text
nammacommute/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   └── App.jsx          # Main UI for feeder buses & auto splits
│   └── package.json
├── server/                  # Express + Mongoose backend
│   ├── models/
│   │   └── Ride.js          # MongoDB schema for shared auto rides
│   ├── index.js             # API routes, DB connection & static build server
│   └── package.json
├── .gitignore               # Ignores node_modules, client/dist, and .env
├── README.md                # Project documentation
└── package.json             # Root build & start scripts
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check returning server status and MongoDB connection state |
| `GET` | `/api/feeders` | Fetches live BMTC metro feeder bus routes, ETAs, and crowd status |
| `GET` | `/api/rides` | Lists all active and full shared auto rides (supports `?station=` filter) |
| `POST` | `/api/rides` | Creates a new shared auto-rickshaw split |
| `PATCH` | `/api/rides/:id/join` | Adds a rider to an open split and updates status to `FULL` at capacity |
