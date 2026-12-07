# SAMS — Student Attendance Management System

A digital attendance register for modern classrooms, built with **React 19 + TypeScript + Vite 7, Tailwind CSS v4, Firebase 12, Recharts and Framer Motion**.

Teachers mark attendance in a few taps, administrators oversee every class, and reports surface students who fall below the 75% attendance requirement — saved securely in the cloud (or in a local demo database when Firebase is not configured).

## Features

- **Dashboard** — today's present/absent, overall attendance %, class-wise rates, daily/weekly charts, unmarked-section warning, recent activity
- **Students** — add / edit / delete students (delete is admin-only), search, sorted by class, section and roll
- **Mark Attendance** — class / section / date picker, one-tap Present/Absent, mark-all, unmarked-students warning (rest saved as absent)
- **Records** — filter by class, section and date, search, correct a status in place, export CSV / Excel
- **Reports** — daily/weekly trends, class-wise summaries, student-wise summaries, students below 75% highlighted, export CSV / Excel
- **Profile** — view and edit name, phone and department
- **Dark mode** — saved per device
- **About** — project, stack and Firestore data model

## Demo accounts (local demo database)

| Role | Email | Password | Name |
| --- | --- | --- | --- |
| Administrator | `admin@school.edu` | `admin123` | Dr. Rajesh Kumar |
| Teacher | `teacher@school.edu` | `teacher123` | Ms. Sarah Thomas |

Demo data: 24 students (Class 10, 11, 12 — sections A/B), with 60 days of seeded attendance. Today, only Class 10 is marked, so the "unmarked attendance" warning can be demonstrated.

Seed data is calibrated to the live site (checked 2026-12-07): every student's overall
attendance rate matches the live Students page exactly (e.g. Aarav Sharma 42/43 = 97.7%,
Sneha Joshi 26/42 = 61.9%), and 07 Dec 2026 is 6 present / 2 absent for Class 10
(Mohammed Faizan — Sick leave; Rohan Verma — Family function). The live site's headline
"Overall Attendance 83.5%" does not equal its own per-student rates (they total 852/1016
= 83.9%); the dashboard shows the live 83.5% headline and notes the computed figure.

Known live-site quirk, reproduced here: on Mark Attendance the roster is by class only,
so with Class 10 / Section A selected the 10-B students are listed too.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173 and sign in with a demo account above.

## Build

```bash
npm run build
npm run preview
```

## Firebase (optional)

Without Firebase credentials the app runs on a **local demo database** (persisted in the browser's `localStorage`, key `sams_db_v1`).

To use Cloud Firestore + Firebase Authentication, copy `.env.example` to `.env` and fill in your Firebase project values:

```bash
cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Messaging sender ID |
| `VITE_FIREBASE_APP_ID` | App ID |

Create the demo accounts in Firebase Authentication, then deploy the Firestore rules in `firestore.rules`. Firestore collections: `teachers`, `students`, `attendance` (id = `date_studentDocId`, one entry per student per day), `classes`, `sections`.

> Never commit a real `.env` file — it is gitignored. Only `.env.example` (placeholders) is in this repo.

## Project structure

```
src/
  components/   Layout, Modal, UI (StatCard, Progress, StatusBadge, Avatar…), Footer
  context/      AuthContext, DataContext, ThemeContext, ToastContext
  lib/          types, utils, stats, seed, service, localService, firebaseService
  pages/        Dashboard, Students, MarkAttendance, Records, Reports, Profile, About, Login
```

## Developer

Designed & Developed By **MD IQBAL PASHA** — Roll No: **160923733141**
