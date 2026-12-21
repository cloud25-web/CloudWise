# CloudWise Frontend

Modern React + Vite + Tailwind CSS dashboard for **CloudWise — Smart Cloud Service and Cost Advisor**, connected to the existing FastAPI & Neon PostgreSQL backend.

## Prerequisites

- Node.js 18+
- Existing CloudWise FastAPI backend running at `http://localhost:8000` (with CORS allowing `http://localhost:5173`)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a local environment file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Update `VITE_API_URL` if your FastAPI backend runs on a different host/port. Never place database URLs or secrets in frontend `.env` files.

3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run linter (`oxlint`)

## Pages

1. **Dashboard** — Overview KPIs, active workload cost/traffic charts, recent saved scenarios
2. **New Analysis** — Validated workload form with College ERP, Food Delivery, and custom 24-hour curve inputs
3. **Recommendations** — Service & deployment model decisions returned by `POST /api/recommend`
4. **Cost Comparison** — Five-option comparison in INR (`₹`) with total/stacked charts and full IaaS tier matrix
5. **Elasticity Simulation** — 24-hour traffic vs. effective capacity, instance scaling, and 1-hour scale-up lag analysis
6. **Saved Scenarios** — Save, inspect, load, and compare scenarios backed by Neon PostgreSQL
7. **How We Decide** — Visual methodology documentation mirroring `BACKEND/config/settings.py`
