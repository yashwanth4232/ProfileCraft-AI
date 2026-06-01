# ProfileCraft AI

AI-powered SaaS platform that turns resumes into publishable portfolio websites, supports AI portfolio improvement, recruiter discovery, and collaboration reviews.

## Core Capabilities

- Firebase Google authentication
- Resume upload, parsing, validation, and draft persistence
- Groq-powered portfolio generation
- Portfolio setup with themes, assets, testimonials, and social links
- Live preview, regeneration, ZIP source export, and export history
- Portfolio management dashboard and profile statistics
- Public publishing with custom slugs, visibility, SEO metadata, QR codes, and analytics
- AI Portfolio Advisor with ATS scoring, role matching, skill gaps, one-click improvements, and PDF reports
- Recruiter portal with public portfolio search, job-description matching, shortlists, and CSV export
- Collaboration reviews with tokenized review links, ratings, feedback, version history, comparison, and restore

## Requirements

- Node.js 22+
- Python 3.11+
- Firebase project with Authentication, Firestore, Storage, and optional Hosting
- Groq API key

## Environment Setup

Copy `.env.example` to `.env` for the frontend:

```bash
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Create `backend/.env` from `backend/.env.example`:

```bash
cd backend
copy .env.example .env
```

Then set:

```bash
GROQ_API_KEY=your-groq-api-key
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

The backend can start without `GROQ_API_KEY`, but AI endpoints will return a clear configuration error until it is set.

## Firebase Setup

1. Enable Google sign-in in Firebase Authentication.
2. Enable Firestore.
3. Enable Firebase Storage.
4. Deploy rules and indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Rules/config files:

- `firestore.rules`
- `firestore.indexes.json`
- `storage.rules`
- `firebase.json`

## Run Locally

Install frontend dependencies:

```bash
npm install
npm run dev
```

Run backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload
```

Useful checks:

```bash
npm run lint
npm run test
npm run build
python -m py_compile backend\main.py
```

## Backend API

- `POST /api/analyze-resume`
- `POST /api/generate-portfolio`
- `POST /api/export-portfolio`
- `POST /api/analyze-portfolio`
- `POST /api/improve-portfolio`
- `POST /api/match-job`
- `GET /health`

The backend validates payload size, file type, file size, required schema fields, and applies endpoint-specific in-memory rate limits.

## Deployment

### Frontend: Vercel

Use `vercel.json`.

- Build command: `npm run build`
- Output directory: `dist`
- Add all `VITE_*` environment variables in Vercel.

### Backend: Render

Use `render.yaml`.

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Add `GROQ_API_KEY` and `ALLOWED_ORIGINS`.

### Firebase Hosting

Use `firebase.json` after building:

```bash
npm run build
firebase deploy --only hosting
```

## Production Notes

- Route-level lazy loading is enabled to reduce initial bundle size.
- A React error boundary provides fallback UI for client crashes.
- Firestore rules separate owner, public, recruiter, and reviewer-link access.
- Storage rules restrict uploads to PDF, DOCX, PNG, JPG, and JPEG content types.
- Review links are tokenized and expire after 30 days.
