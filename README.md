# EventSphere — Full Event Management System

A modern, mobile-responsive Event Management System built with **React**, **Vite**, **Tailwind CSS**, **React Router**, **Recharts**, **QRCode.react**, and **Vercel Serverless APIs** (`/api/*`). Designed to run seamlessly on both **desktop and mobile** locally and in **Vercel production**.

---

## Key Features

### Authentication & Security
- **Role-Based Access**: Sign in as **Participant** or **Organiser**.
- **Server-Side Organiser PIN Gate (`2050`)**: Verified on `/api/auth/login` and `/api/auth/verify-pin` with **5 failed attempts → 60s lockout** rate limiting.
- **Signed `HttpOnly` Session Cookies**: HMAC-SHA256 signed session tokens (`eventsphere_session`) prevent client-side role spoofing.
- **15-Minute Inactivity Auto-Lock & Quick Lock**: Organisers can lock the portal anytime from the navbar.
- **HMAC-Signed QR Tickets**: Ticket QR payloads are signed via `/api/tickets/sign` and verified on check-in via `/api/tickets/verify`.
- **Security Audit Log**: Live server-side log of logins, failed PIN attempts, lockouts, and ticket verifications.
- **CSV Formula Injection Protection**: Safe escaping for exported participant spreadsheets.

### Participant Experience
- **Explore Events**: Filter published events by search query, category (`Tech`, `Cultural`, `Sports`, `Workshop`), and `Upcoming` / `Past` toggle.
- **Event Details & One-Click Registration**: View full description, schedule, venue, organiser, and live seat count.
- **Waitlist & Auto-Promotion**: Full events switch to **Join Waitlist** with live position tracking; cancelling a confirmed ticket automatically promotes the first waitlisted user and notifies them.
- **Schedule Clash Detection**: Warns when a new event overlaps with an existing active registration, with a **Confirm Anyway** option.
- **My Registrations**: View digital QR passes, status badges (`Confirmed`, `Waitlisted`, `Checked-in`, `Cancelled`), **Add to Calendar (`.ics`)** download, and **Cancel** button.
- **Direct Class Invite Links (`/register/:id`)**: Organisers can share a direct event link in class groups so students can register immediately and receive a screenshot-ready **Official Ticket Pass**.
- **Dark Mode & Notifications**: Persistent Light/Dark theme toggle and real-time notification bell.

### Organiser Experience
- **Interactive Dashboard**: Clickable stat cards (**Total Events**, **Total Registrations**, **Check-ins**, **Waitlisted**, **Security Log**) with live drill-down tables + **Recharts** bar chart.
- **Create / Edit / Delete Events**: Full event form with **Draft / Published** toggle; editing an event automatically notifies all registered participants.
- **Manage Participants**: Searchable registrant table per event with **Export CSV** and **Share Class Link**.
- **Check-In Desk**: Enter or paste a Ticket ID / QR payload to mark attendees as `Checked-in`.
- **Reset Demo Data**: One-click restore of the 8 seeded events and sample registrations.

---

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, React Router 6, Lucide Icons, Recharts, `qrcode.react`
- **Backend / API**: Vercel Serverless Functions (`api/*.js`) + Vite dev middleware (`vite.config.js`) using Node `node:crypto`
- **Persistence**: Signed `HttpOnly` cookies for auth + `localStorage` for events, registrations, notifications, and theme

---

## Running Locally

```bash
npm install
npm run dev
```

Open **http://localhost:5173/** in your browser (works on both desktop and mobile).

To build for production:

```bash
npm run build
```

---

## Deploying to Vercel

1. Push this repository to GitHub / GitLab / Bitbucket and import it into **Vercel**.
2. Framework Preset: **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
3. Set the following **Environment Variables** in Vercel Project Settings:
   - `ORGANISER_PIN` = `2050` (or your custom PIN)
   - `AUTH_SECRET` = a long random secret string for signing session cookies & QR tickets
4. Deploy! `vercel.json` automatically routes `/api/*` to serverless functions and rewrites all SPA routes to `/index.html`.
