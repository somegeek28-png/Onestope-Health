# ONESTOP HEALTH

**One Health ID. One Complete Health Journey.**

A hackathon prototype of a unified, consent-driven digital health platform for India. Patients hold a single verified Health ID; doctors, pharmacists and administrators interact with records only through explicit, time-boxed, audited consent.

## Highlights

- **Roles** — patient, doctor (license-verified), pharmacist (license-verified), admin
- **Digital Health ID** — `OSH-IND-XXXXXXXX` format, issued after OTP + identity verification
- **Health Card with QR** — QR carries only a revocable secure token, never medical data
- **Consent-first privacy** — professionals request access per record category; patients approve, time-box and revoke anytime. Every access is written to an audit log
- **ONESTOP AI** — record-aware assistant using authorized tool-calling. Works with a configured LLM (DeepSeek) or an offline local intent engine, with the same consent gates
- **Emergency access** — time-boxed (30 min), logged emergency access for doctors
- **Pharmacy** — verify patient + prescription, then dispense; dispensing updates the patient's active medication list and notifies doctor & patient

## Tech stack

- **Backend**: Node 22, Express, TypeScript, better-sqlite3 (relational; Postgres-mappable schema), JWT, bcrypt, zod, express-rate-limit
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, framer-motion, recharts, qrcode.react, lucide-react, axios
- **AI**: DeepSeek tool-calling with a local offline fallback (`AI_API_KEY` empty → offline mode, demo always works)

## Quick start

```bash
# Install dependencies
npm run install:all

# Seed demo data (creates server/data/onestop.db)
npm run seed

# Run both services (backend :3001, frontend :5173 with /api proxy)
npm run dev
```

Open `http://localhost:5173`.

## Demo accounts (password `demo123`)

| Role | Mobile | Notes |
|------|--------|-------|
| Patient | `9910000001` | Aarav Sharma · Health ID `OSH-IND-A1B2C3D4` (main demo) |
| Doctor | `9920000001` | Dr. Meera Nair · verified · has active consent |
| Pharmacist | `9930000001` | Rohan Gupta · verified pharmacy |
| Admin | `9900000000` | Platform admin |

Additional demo patients: `9910000002`–`9910000006`. Additional verified doctors: `9920000002`–`9920000006`.

## Recommended demo flow

1. Log in as **patient** (`9910000001`) — explore the Health Card, QR rotation, medical records, medications, and ask ONESTOP AI "What medicines am I currently taking?" or "Who accessed my records?"
2. Log in as **doctor** (`9920000001`) — see the patient in "My Patients", open their records, write a prescription, and use ONESTOP AI to summarize the patient's history
3. Log in as **pharmacist** (`9930000001`) — verify `OSH-IND-A1B2C3D4` with prescription `PX-AARAV-240115` and dispense (needs patient consent)
4. Log in as **admin** (`9900000000`) — review professionals, browse audit logs and the consent registry

## Project structure

```
server/   Express + TypeScript API (routes, services, middleware, db)
client/   React + Vite + Tailwind app
scripts/  start-dev.sh (runs backend + frontend)
```

Key backend files:
- `server/src/db/schema.ts` — relational schema + migration
- `server/src/db/seed.ts` — demo data
- `server/src/middleware/consent.guard.ts` — consent enforcement
- `server/src/services/ai/` — AI engine + authorized tools + local fallback
- `server/src/routes/` — role-scoped routes

## Security notes

- Identity numbers are masked; OTP codes are stored hashed (SHA-256)
- All professional and AI record access passes through the consent layer
- Audit log records actor, action, resource and timestamp
- No production secrets are committed; configure via `server/.env`
