# CompeteIQ — Kaggle Clone

A full-stack ML competition platform built for university demonstration.

---

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React (Vite), Tailwind CSS v3, Framer Motion, Axios |
| Backend | Node.js, Express, Multer, csv-parser |
| Database | PostgreSQL via Prisma ORM |
| Deployment | Render (Backend = Web Service, Frontend = Static Site) |

---

## 📁 Project Structure

```
Root/
├── frontend/          # Vite React App
│   ├── src/
│   │   ├── api/       # Axios instance with JWT interceptor
│   │   ├── components/ # Navbar, Leaderboard, CsvDropzone
│   │   ├── context/   # AuthContext (global auth state)
│   │   ├── pages/     # All route-level pages
│   │   └── utils/     # Formatters & helpers
│   └── vite.config.js
│
└── backend/           # Express App
    ├── prisma/
    │   └── schema.prisma        # 6 DB models
    └── src/
        ├── server.js            # Entry point, CORS, routes
        ├── prismaClient.js      # Singleton Prisma client
        ├── controllers/         # Business logic
        ├── routes/              # Express routers
        ├── services/
        │   └── evaluationService.js  # CSV scoring algorithm
        └── middlewares/
            ├── auth.js          # JWT verify + role guard
            └── upload.js        # Multer CSV config
```

---

## ⚡ Local Development Setup

### 1. Database
```bash
# Create a PostgreSQL database named: kaggle_clone
createdb kaggle_clone
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL and JWT_SECRET

npm install
npx prisma migrate dev --name init
npm run dev        # Starts on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev        # Starts on http://localhost:5173
```

---

## 🚀 Render Deployment

### Backend (Web Service)
- **Root Directory**: `backend`
- **Build Command**: `npm install && npx prisma generate && npx prisma migrate deploy`
- **Start Command**: `npm start`
- **Environment Variables**: Set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`

### Frontend (Static Site)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**: Set `VITE_API_URL=https://your-backend.onrender.com`
- **Redirect/Rewrite**: `/* → /index.html` with status 200 (for React Router)

---

## 📊 Core Scoring Formula

```
Score = (Total Correct Rows / Total Rows) × 100
```

- Compared positionally row-by-row on the `label` column
- Case-insensitive, whitespace-trimmed comparison
- Leaderboard sort: **Score ↓** → **Best Submission Time ↑** → **Submission Count ↑**

---

## 🔑 API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Any | Get profile |
| GET | `/api/competitions` | Public | List all |
| POST | `/api/competitions` | HOST | Create + upload ground truth |
| GET | `/api/competitions/:id` | Public | Get one |
| POST | `/api/teams/join` | PARTICIPANT | Join → auto-create team |
| GET | `/api/teams/my-team/:compId` | Any | Get my team |
| PATCH | `/api/teams/rename` | Leader | Rename team |
| PATCH | `/api/teams/transfer-leader` | Leader | Transfer leadership |
| POST | `/api/teams/invite` | Leader | Invite user by email |
| GET | `/api/notifications/my` | Any | Get my notifications |
| PATCH | `/api/notifications/:id/respond` | Any | Accept/Reject invite |
| POST | `/api/submissions/submit` | PARTICIPANT | Upload + evaluate prediction |
| GET | `/api/submissions/leaderboard/:compId` | Public | Get leaderboard |
| GET | `/api/submissions/history/:teamId` | Any | Get submission history |
