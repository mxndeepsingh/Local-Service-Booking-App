# ServiceHub — Local Service Booking Platform

ServiceHub is a complete, real-time, full-stack local home service booking platform built as a clean monorepo with three connected client applications sharing one Express/MongoDB/Socket.IO backend:

1. **Customer Android Mobile App (`mobile/`)** — React Native (Expo), React Navigation, Reanimated, Axios, Socket.IO Client, Expo Notifications.
2. **Admin & Service Boy Web Dashboards (`web/`)** — React + Vite, Tailwind CSS, Framer Motion, TanStack Query, React Router, Axios, Socket.IO Client, Lucide React.
3. **Shared Backend (`server/`)** — Node.js, Express.js, MongoDB + Mongoose, JWT Authentication, bcryptjs, Socket.IO, Zod validation, Multer image uploads.

---

Quick Start
Backend: cd servicehub/server && npm run dev
Web Dashboards: cd servicehub/web && npm run dev 
(Admin: admin@servicehub.com / Admin@123, Service Boy: rohit.tech@servicehub.com / Worker@123)
Customer Mobile App: cd servicehub/mobile && npx expo start 
(Customer: ananya@example.com / Customer@123)

## Monorepo Structure

```text
servicehub/
├── mobile/                 # Expo React Native customer Android app
├── web/                    # Admin & Service Boy protected web dashboards
├── server/                 # Express + Mongoose + Socket.IO API server
├── .env.example            # Root environment template
└── README.md               # Setup, seed data & architecture guide
```

---

## Prerequisites

- **Node.js** v20+ (tested on v24.14.1)
- **MongoDB** v7.0+ running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)
- **Expo Go** on Android / Android Studio Emulator (for mobile testing)

---

## Installation & Setup

### 1. Start MongoDB

```bash
mongod --config /opt/homebrew/etc/mongod.conf --fork
```

### 2. Configure & Seed Backend (`server/`)

```bash
cd servicehub/server
cp ../.env.example .env   # Or configure server/.env directly
npm install
npm run seed
npm run dev
```

The API and Socket.IO server runs on `http://localhost:4000`.

### 3. Run Web Dashboards (`web/`)

```bash
cd servicehub/web
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Use the demo quick-fill buttons on the login screen to enter either the **Admin Control Center** or the **Service Boy Technician Portal**.

### 4. Run Customer Mobile App (`mobile/` — Expo SDK 58 + Development Client)

**Option A — Expo Development Client (Recommended for iOS & Android):**
```bash
cd servicehub/mobile
npm install

# Build & install the native dev client on iOS (Xcode) or Android
npm run ios        # runs: expo run:ios
# or: npm run android   # runs: expo run:android

# Start the Metro bundler for your installed Development Client
npm start          # runs: expo start --dev-client
```

For cloud builds via EAS (e.g., to install a dev client directly onto a physical iPhone without Xcode signing):
```bash
npx eas-cli build --profile development --platform ios
```

**Option B — Expo Go:**
```bash
cd servicehub/mobile
npm run start:go   # runs: expo start --go
```

> **Networking Tip:**
> - Over Wi-Fi with Expo Go on iPhone or Android, the mobile client automatically derives your machine's LAN IP from Expo's Metro `hostUri` when `EXPO_PUBLIC_API_URL` is unset in `servicehub/mobile/.env`.
> - Android Emulator automatically falls back to `http://10.0.2.2:4000`, and iOS Simulator falls back to `http://localhost:4000`.
> - If using `npx expo start --tunnel` or a remote server, set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL` explicitly in `servicehub/mobile/.env`.

---

## Demo Seed Accounts

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@servicehub.com` | `Admin@123` | Web Dashboard (`/admin`) |
| **Service Boy** | `rohit.tech@servicehub.com` | `Worker@123` | Web Dashboard (`/service-boy`) |
| **Service Boy** | `amit.plumber@servicehub.com` | `Worker@123` | Web Dashboard (`/service-boy`) |
| **Customer** | `ananya@example.com` | `Customer@123` | Android Mobile App |

---

## Real-Time Socket.IO Architecture

All Socket.IO connections authenticate using the JWT token in `socket.handshake.auth.token` and join server-verified rooms:
- `user:<userId>`
- `role:admin`
- `role:service_boy`
- `role:customer`

### Emitted Events
- `booking:new`
- `booking:assigned`
- `booking:accepted`
- `booking:rejected`
- `booking:statusUpdated`
- `booking:completed`
- `booking:cancelled`
- `notification:new`

### Booking Status Workflow & Server Validation
`pending` → `confirmed` / `assigned` → `accepted` → `on_the_way` → `in_progress` → `completed` (cash payment automatically marked `paid` on completion), with `cancelled` and `rejected` branches strictly enforced by role.
