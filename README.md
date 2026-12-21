# CloudWise — Smart Cloud Service & Cost Advisor

> Compare cloud models, monthly costs, and elasticity behaviour before choosing cloud infrastructure.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Parameters](#2-system-parameters)
3. [Technical Architecture](#3-technical-architecture)
4. [Proof of Zero Cost](#4-proof-of-zero-cost)
5. [Scaling to 800 Users](#5-scaling-to-800-users)
6. [Setup and API](#6-setup-and-api)
7. [Important Links](#7-important-links)
8. [Declaration](#8-declaration)

---

## 1. Project Overview

| Field | Details |
| :--- | :--- |
| **Project Name** | CloudWise |
| **Developer Name** | Drishti Singh |
| **University Roll Number** | 2500320100486 |
| **Problem Chosen** | Problem 2 — CloudWise (Cloud Hackathon 2026) |
| **Project Summary** *(11 words)* | Compare cloud models, monthly costs, and elasticity behaviour before choosing cloud infrastructure. |

### Problem & Purpose

Choosing between IaaS, PaaS, SaaS, and on-premise hosting—or between public and private cloud deployment—often leads to over-provisioning, unexpected egress bills, or capacity shortfalls during peak traffic.

**CloudWise** helps users understand and compare cloud service models, deployment options, estimated monthly costs (in Indian Rupees, `₹`), and 24-hour elasticity behaviour before choosing a cloud solution.

### Target Users & Value

- **Students & Hackathon Teams** evaluating deployment architectures and trade-offs with transparent formulas.
- **Campus IT Administrators** deciding between on-campus private cloud and public cloud hosting.
- **Early-Stage Developers & Startups** estimating monthly compute, storage, and data transfer costs alongside scaling delays and SLA breach risk.

### Implemented Capabilities

- **Public Landing Experience** with one-time cloud loading intro, scroll-linked floating cloud journey, and smooth section reveals.
- **User Authentication** with bcrypt password hashing, JWT access tokens, protected routes, and strict per-user scenario isolation.
- **Cloud Service & Deployment Recommendations** based on OS-level control and campus data-residency requirements.
- **Five-Option Monthly Cost Comparison** (On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise) with interactive total/stacked charts and a transparent Reserved IaaS sizing breakdown.
- **24-Hour Elasticity Simulation & SLA Breach Reporting** covering Small/Medium/Large IaaS VMs, one-instance-at-a-time PaaS scaling, one-hour scale-up delay, immediate scale-down, exact breach hours, and total breach counts.
- **Saved Scenario CRUD & Comparison** backed by Neon PostgreSQL (create, list with sequential UI numbering, view, edit in place, compare side by side, and permanently delete with confirmation).
- **Final Recommendation Card** consolidating recommendations, workload details, five-model pricing, elasticity summary, and print / Save-as-PDF export.
- **How We Decide Page** documenting every rule, threshold, and pricing formula transparently.

---

## 2. System Parameters

All pricing constants and scaling parameters are centralised in [`BACKEND/config/settings.py`](BACKEND/config/settings.py) and match the Cloud Hackathon 2026 Problem 2 rate card.

### Infrastructure & Scaling Parameters

| Parameter | Value | Constant (`settings.py`) | Purpose |
| :--- | :---: | :--- | :--- |
| Target utilisation | `70%` (`0.70`) | `TARGET_UTILISATION` | Sets effective capacity per instance to `capacity × 0.70` |
| Minimum instances | `1` | `MIN_INSTANCES` | Keeps at least one instance running even at low/zero traffic |
| Scale-up delay | `1 hour` | `SCALE_UP_DELAY` | Newly launched instances serve traffic starting in the next hour |
| Hours per month | `720` | `HOURS_PER_MONTH` | Used for fixed Reserved IaaS monthly billing |
| Days per month | `30` | `DAYS_PER_MONTH` | Multiplies 24-hour on-demand compute cost into monthly cost |

**Instance requirement formula** (`calculate_instances()` in [`BACKEND/services/cost_calculator.py`](BACKEND/services/cost_calculator.py)):

```text
effective_capacity = instance_capacity × 0.70
required_instances = max(ceil(RPS / effective_capacity), 1)
```

### IaaS Pricing

| Instance | vCPU\* | RAM\* | Capacity (`VM_CAPACITY`) | Effective Capacity (70%) | On-demand Price (`VM_PRICES`) | Reserved Price (40% off) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Small** | 2 | 4 GB | 100 req/s | 70 req/s | ₹4/hour | ₹2.40/hour |
| **Medium** | 4 | 8 GB | 200 req/s | 140 req/s | ₹8/hour | ₹4.80/hour |
| **Large** | 8 | 16 GB | 400 req/s | 280 req/s | ₹16/hour | ₹9.60/hour |

\* *vCPU and RAM specifications come from the hackathon rate card; `BACKEND/config/settings.py` stores hourly prices and request-per-second capacities.*

- **Reserved IaaS (`RESERVED_DISCOUNT = 0.40`):** 40% discount billed for a fixed `720` hours/month across `peak_instances` required to handle peak traffic at 70% target utilisation (`peak_instances × hourly_price × 0.60 × 720`).
- **On-demand IaaS:** Billed on hourly active instances over 24 hours, multiplied by `30` days. After a 1-hour delay, IaaS scales directly to the required instance count. Scale-down happens immediately when demand drops.

### PaaS Pricing

| Parameter | Value | Constant (`settings.py`) |
| :--- | :---: | :--- |
| Instance price | ₹6/hour | `PAAS_PRICE` |
| Nominal capacity | 150 req/s | `PAAS_CAPACITY` |
| Effective capacity (70%) | 105 req/s | Computed |
| Scale-up rule | At most **1 instance added per hour** (1-hour delay) | `simulate_paas_instances()` |
| Scale-down rule | Immediate when required instances fall | `simulate_paas_instances()` |

### SaaS Pricing

| Parameter | Value | Constant (`settings.py`) |
| :--- | :---: | :--- |
| Subscription rate | ₹150/user/month | `SAAS_PRICE_PER_USER` |
| Capacity | Unlimited (per hackathon rate card) | Not bounded in calculator |
| Storage & data transfer | Included in subscription | `calculate_saas_cost()` |

### On-Premise Pricing

| Parameter | Value | Constant (`settings.py`) |
| :--- | :---: | :--- |
| One-time server cost | ₹2,40,000 (amortised over `36` months) | `ON_PREMISE_COST`, `ON_PREMISE_LIFESPAN` |
| Monthly power & upkeep | ₹3,000/month | `ON_PREMISE_MONTHLY_MAINTENANCE` |
| Unit capacity | 400 req/s (280 req/s effective at 70%) | `ON_PREMISE_CAPACITY` |

*Hardware monthly cost scales with `required_instances` if peak traffic requires more than 1 unit.*

### Additional Costs

| Resource | Rate | Constant (`settings.py`) | Applied To |
| :--- | :---: | :--- | :--- |
| Storage | ₹2/GB-month | `STORAGE_PRICE` | IaaS, PaaS, On-premise |
| Data transfer out | ₹5/GB | `DATA_TRANSFER_PRICE` | IaaS, PaaS, On-premise |

### Built-In Traffic Templates

Defined in [`BACKEND/utils/traffic.py`](BACKEND/utils/traffic.py) (24 hourly RPS values, hours `00:00`–`23:00`):

- **`college_erp`:** Daytime academic peak reaching **120 RPS** at hour `10:00`.
- **`food_delivery`:** Evening dining peak reaching **130 RPS** at hour `20:00`.
- **Custom curve:** Users may also supply exactly 24 non-negative hourly RPS values.

---

## 3. Technical Architecture

### System Architecture Diagram

![CloudWise System Architecture](docs/cloudwise-architecture.png)

- **High-resolution PNG:** [`docs/cloudwise-architecture.png`](docs/cloudwise-architecture.png)
- **Print-ready PDF:** [`docs/cloudwise-architecture.pdf`](docs/cloudwise-architecture.pdf)

#### Editable Mermaid Source

```mermaid
flowchart LR
    U["User / Browser<br/>Desktop & Mobile Web"]

    subgraph FE_LAYER["Frontend Layer — Hosted on Vercel (PaaS)"]
        FE["React 19 + Vite 8 SPA<br/>Tailwind CSS · Recharts · React Router<br/>Lucide Icons · AuthContext · api.js"]
    end

    subgraph BE_LAYER["Backend Layer — Hosted on Render (PaaS)"]
        direction TB
        API["Python + FastAPI<br/>Uvicorn · Pydantic v2 · CORS Middleware"]
        AUTH["Authentication (JWT)<br/>services/auth.py · bcrypt · PyJWT"]
        REC["Recommendation Engine<br/>services/recommendation.py"]
        COST["Cost Calculator<br/>services/cost_calculator.py"]
        ELAS["Elasticity Simulator<br/>services/elasticity.py"]
        SCEN["Scenario Manager<br/>services/scenario_manager.py<br/>& scenario_comparison.py"]
        API --> AUTH
        API --> REC
        API --> COST
        API --> ELAS
        API --> SCEN
    end

    subgraph DB_LAYER["Database Layer — Neon (Serverless DBaaS)"]
        DB[("Neon PostgreSQL<br/>users (accounts)<br/>scenarios (user_id FK)")]
    end

    U -->|"HTTPS<br/>Loads SPA & submits forms"| FE
    FE -->|"REST API (JSON)<br/>Authorization: Bearer JWT (protected)"| API
    API -->|"JSON responses & JWT tokens"| FE
    FE -->|"Rendered UI, charts & PDF"| U
    AUTH -->|"psycopg v3 (TLS)<br/>Parameterized SQL"| DB
    SCEN -->|"psycopg v3 (TLS)<br/>User-scoped SQL"| DB
```

### Authentication & Scenario Isolation Flow

```mermaid
sequenceDiagram
    participant User as User / Browser
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant DB as Neon PostgreSQL

    User->>FE: Submit Signup (name, email, password)
    FE->>API: POST /api/auth/signup
    API->>API: Validate input & hash password (bcrypt)
    API->>DB: INSERT INTO users (email UNIQUE)
    DB-->>API: User record (id, name, email, created_at)
    API-->>FE: 201 Created { access_token (JWT), user }
    FE->>FE: Store JWT in sessionStorage

    User->>FE: Refresh / Open Dashboard
    FE->>API: GET /api/auth/me (Authorization: Bearer JWT)
    API->>API: Validate JWT signature, expiry & user lookup
    API-->>FE: 200 OK { id, name, email, created_at }

    User->>FE: Save / List / Edit / Compare / Delete Scenario
    FE->>API: /api/scenarios* (Authorization: Bearer JWT)
    API->>API: get_current_user resolves user_id
    API->>DB: Parameterized SQL filtered by user_id
    DB-->>API: User-owned rows only (404 if absent or another user)
    API-->>FE: Scoped JSON response
```

### Layer Breakdown

#### Frontend (`FRONTEND/`)
- **Stack:** React 19, Vite 8, Tailwind CSS v4, Recharts 3, Lucide React, React Router 7.
- **Structure:**
  - `src/pages/` — `Landing`, `Login`, `Signup`, `Dashboard`, `NewAnalysis`, `Recommendations`, `CostComparison`, `Elasticity`, `SavedScenarios`, `HowWeDecide`, `FinalReport`.
  - `src/components/` — Reusable UI (`Sidebar`, `Header`, `StatCard`, `CostChart`, `TrafficChart`, `RecommendationCard`, `FinalRecommendationCard`, `ReportLoadingScreen`, `LandingIntro`, `ScrollCloudJourney`, `ProtectedRoute`, `EmptyState`, `AlertBanner`, `CloudLogo`).
  - `src/context/` — `AuthContext` (JWT session, login/signup/logout, `/api/auth/me` verification) and `WorkloadContext` (shared live analysis results, keyed per authenticated user to prevent cross-user leakage).
  - `src/services/api.js` — Central `fetch` client using `VITE_API_URL`, Bearer token injection, global `401` logout/redirect handling, FastAPI error parsing, and positional tuple-to-object normalization for Neon scenario rows.
  - `src/utils/formatters.js` — Indian Rupee formatting (preserving decimals when present, e.g. `₹752.50`), hour formatting, VM metadata, Reserved IaaS sizing helper, and five-option row mapper.
- **UX Highlights:** One-time minimal cloud intro animation, scroll-linked floating cloud journey, `prefers-reduced-motion` support, responsive mobile drawer, wheel-scroll protection on numeric inputs, and native A4 print / Save-as-PDF styles for the Final Recommendation Card.

#### Backend (`BACKEND/`)
- **Stack:** Python 3.13, FastAPI, Pydantic v2, `psycopg` v3, `bcrypt`, `PyJWT`, `email-validator`, `python-dotenv`, Uvicorn.
- **Responsibilities:**
  - `schema/workload.py` — Validates workload fields (`users > 0`, `storage_gb >= 0`, `data_out_gb >= 0`) and enforces mutual exclusivity between `traffic_template` and 24-value `traffic_curve`.
  - `schema/auth.py` — Validates signup/login payloads, trims names, lowercases emails, and enforces bcrypt's 72-byte UTF-8 password limit.
  - `services/recommendation.py` — Recommends **IaaS** vs. **PaaS** (`os_control_required`) and **Private Cloud** vs. **Public Cloud** (`data_on_campus`).
  - `services/cost_calculator.py` — Calculates all five monthly pricing options, storage/transfer charges, IaaS scaling (`simulate_instances()`), and one-at-a-time PaaS scaling (`simulate_paas_instances()`).
  - `services/elasticity.py` — Runs 24-hour simulations for Small/Medium/Large IaaS VMs and PaaS, flags `sla_breach` per hour, and builds `sla_breaches` summaries (`breach_hours`, `total_breach_hours`).
  - `services/auth.py` — Handles bcrypt hashing/verification, signed expiring JWT tokens, user CRUD, and the reusable `get_current_user` FastAPI dependency.
  - `services/scenario_manager.py` & `services/scenario_comparison.py` — Execute parameterized PostgreSQL queries scoped strictly to `user_id` for listing, viewing, creating, updating, deleting, and comparing scenarios.

#### Database (Neon PostgreSQL)
Configured in [`BACKEND/database.py`](BACKEND/database.py) via `create_tables()`:
- **`users` table:** `id` (`SERIAL PRIMARY KEY`), `name` (`VARCHAR(100)`), `email` (`VARCHAR(255) UNIQUE`), `hashed_password` (`TEXT`), `created_at` (`TIMESTAMP`).
- **`scenarios` table:** `id` (`SERIAL PRIMARY KEY`), `application_name`, `users`, `storage_gb`, `data_out_gb`, `os_control_required`, `data_on_campus`, `traffic_curve` (`JSONB`), `traffic_template`, `created_at`, plus `user_id` (`INTEGER REFERENCES users(id) ON DELETE CASCADE`) with index `idx_scenarios_user_id`.
- **Safe migration:** Uses `ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS user_id ...` so existing pre-auth rows are preserved with `user_id = NULL` and cannot be viewed or claimed by any authenticated user.

#### Hosting & Service Models

| Layer | Provider & Status | Hosting Provider Service Model | Why |
| :--- | :--- | :--- | :--- |
| Source Code & Collaboration | GitHub *(active)* | **SaaS** | Managed Git hosting and web interface |
| Database | Neon PostgreSQL *(active)* | **PaaS / Serverless DBaaS** | Managed PostgreSQL without OS or server maintenance |
| Backend Hosting | Render *(successfully deployed and live)* | **PaaS** | Runs the FastAPI web service without managing VMs |
| Frontend Hosting | Vercel *(successfully deployed and live)* | **PaaS** | Builds and serves the Vite static SPA globally |

> **Application vs. Hosting Service Model:** CloudWise itself is a **web application (SaaS-style advisory tool)** for end users, while its underlying cloud hosting components rely on **PaaS / managed database services** (Neon, Render, and Vercel) rather than raw IaaS virtual machines.

---

## 4. Proof of Zero Cost

| Service | Role | Free-Tier Plan | Status in Repository |
| :--- | :--- | :--- | :--- |
| **GitHub** | Public source code repository | Free tier | Remote configured (`github.com/cloud25-web/CloudWise`) |
| **Neon** | Serverless PostgreSQL database | Free tier | Active (`DATABASE_URL` configured locally, not committed) |
| **Render** | FastAPI backend hosting | Free web service tier | Active / Live (`https://cloudwise-backend-my0r.onrender.com/health`) |
| **Vercel** | React/Vite frontend hosting | Free Hobby tier | Active / Live (`https://cloudwise-iota.vercel.app`) |

All libraries used (`React`, `Vite`, `Tailwind CSS`, `Recharts`, `Lucide React`, `FastAPI`, `psycopg`, `bcrypt`, `PyJWT`, etc.) are open-source and free. CloudWise uses **CSS animations, `IntersectionObserver`, and browser print-to-PDF**—no paid animation or PDF APIs are used.

### Zero-Cost Declaration

> "No payment card was entered and no paid plan was started for the services used in this project. The application uses the free tiers of Render, Vercel and Neon."

---

## 5. Scaling to 800 Users

> **Important:** **No 800-user load test has been executed.** The section below is a theoretical scalability analysis based on the current architecture.

If all 800 students accessed CloudWise simultaneously:

1. **Frontend Traffic & Static Asset Delivery:** Hosted on Vercel, HTML/JS/CSS bundles are cached at the edge CDN, so static asset delivery scales comfortably without hitting the FastAPI backend.
2. **API Request Volume:** Each workload analysis triggers 5 concurrent `POST` requests from the browser (`/api/workload`, `/api/traffic`, `/api/recommend`, `/api/cost/compare`, `/api/elasticity`). If 800 users submit simultaneously, the backend could receive up to ~4,000 short-lived compute requests in a burst.
3. **Backend CPU & Memory Constraints:** Single-worker free-tier FastAPI containers have limited CPU and RAM. While recommendation, cost, and 24-hour elasticity loops are lightweight in Python, bcrypt password hashing during simultaneous logins/signups is intentionally CPU-heavy (by design for security) and would queue requests first.
4. **Database Connection Limits & Query Performance:** `database.py` currently opens and closes a new direct `psycopg.connect(DATABASE_URL)` connection per request without a connection pool. Simultaneous auth and scenario requests would quickly exhaust free-tier PostgreSQL connection limits or add TCP/TLS handshake latency—**this is the most likely first bottleneck.**
5. **Authentication Handling:** JWT verification itself is fast, but `get_current_user` queries the `users` table on every protected call. Combined with unpooled connections, heavy concurrent auth traffic increases DB load.
6. **Scenario CRUD & Comparison:** `scenarios.user_id` is already indexed (`idx_scenarios_user_id`), and `email` has a `UNIQUE` index on `users`, so individual lookups remain fast once connected. However, `POST /api/scenarios` writes and `GET /api/scenarios/compare/{id1}/{id2}` dual lookups still consume connections.

### Planned Improvements for 800+ Concurrent Users

- **Connection Pooling:** Introduce `psycopg_pool.ConnectionPool` or Neon's built-in pooled connection string (PgBouncer) to reuse connections safely.
- **Horizontal Backend Scaling:** Run multiple stateless FastAPI instances behind a load balancer (JWT tokens keep authentication stateless).
- **Caching:** Cache static reference data or read-heavy lookups (such as `/api/auth/me` or template curves) with short TTLs where appropriate.
- **Query Optimisation & Pagination:** Keep parameterized indexed queries and paginate `GET /api/scenarios` for large scenario lists.
- **Rate Limiting & Async Offloading:** Rate-limit auth endpoints and consider async database pools (`psycopg.AsyncConnectionPool`) to avoid blocking worker threads.
- **Autoscaling / Serverless Compute:** Use elastic autoscaling to add backend capacity during campus peak hours and scale down overnight—mirroring the exact elasticity trade-offs CloudWise simulates.

---

## 6. Setup and API

### Prerequisites

- **Python** 3.11+ *(tested locally with Python 3.13.14)*
- **Node.js** 18+ and **npm**
- **Neon PostgreSQL** database (or compatible PostgreSQL instance)
- **Git**

### Backend Setup

```bash
# 1. Clone the repository
git clone https://github.com/cloud25-web/CloudWise.git
cd CloudWise

# 2. Enter BACKEND and create a virtual environment
cd BACKEND
python3 -m venv venv
source venv/bin/activate        # macOS / Linux
# venv\Scripts\activate         # Windows (PowerShell/CMD)

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
cp .env.example .env
# Edit .env and set DATABASE_URL and a strong random JWT_SECRET_KEY:
# python -c "import secrets; print(secrets.token_urlsafe(48))"

# 5. Create / migrate database tables (idempotent, preserves existing scenarios)
python -c "from database import create_tables; create_tables()"

# 6. Start the FastAPI server
uvicorn main:app --reload
```

Backend runs at **`http://localhost:8000`**. Interactive Swagger documentation is available at **`http://localhost:8000/docs`**.

#### Running Backend Tests

```bash
cd BACKEND
python -m unittest discover -s tests -v
```

### Frontend Setup

```bash
# 1. From the project root, enter FRONTEND
cd FRONTEND

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Update VITE_API_URL if your backend runs on a different URL

# 4. Start the Vite development server
npm run dev
```

Frontend runs at **`http://localhost:5173`** *(configured CORS origins in `BACKEND/main.py`: `http://localhost:5173`, `https://cloudwise-iota.vercel.app`, and `https://cloudwise-6h2evq4ku-abcrandom.vercel.app`)*.

Additional frontend commands:

```bash
npm run lint     # Run oxlint
npm run build    # Build production bundle into FRONTEND/dist/
npm run preview  # Preview production build locally
```

### Environment Variables

Documented from [`BACKEND/.env.example`](BACKEND/.env.example) and [`FRONTEND/.env.example`](FRONTEND/.env.example). Never commit real `.env` files.

#### Backend (`BACKEND/.env`)

| Variable | Description | Example Placeholder |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string for Neon | `postgresql://username:password@host/database?sslmode=require` |
| `JWT_SECRET_KEY` | Random secret used to sign and verify JWT tokens | `replace-with-a-long-random-secret-key` |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime in minutes | `60` |

#### Frontend (`FRONTEND/.env`)

| Variable | Description | Example Placeholder |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL of the FastAPI backend | `http://localhost:8000` |

### API Documentation

All **18 endpoints** verified directly from [`BACKEND/main.py`](BACKEND/main.py):

| Method | Endpoint | Description | Authentication |
| :--- | :--- | :--- | :---: |
| `GET` | `/` | Welcome message | Public |
| `GET` | `/health` | Service health check (`status`, `project`, `problem`) | Public |
| `POST` | `/api/auth/signup` | Register a new user, hash password, return JWT (`201`; `409` on duplicate email) | Public |
| `POST` | `/api/auth/login` | Verify email/password and return JWT (`200`; `401` on invalid credentials) | Public |
| `GET` | `/api/auth/me` | Return the currently authenticated user's profile | **Bearer JWT** |
| `POST` | `/api/workload` | Validate and echo a workload payload | Public |
| `POST` | `/api/traffic` | Return the resolved 24-hour traffic curve (template or custom) | Public |
| `POST` | `/api/recommend/service` | Recommend service model (`IaaS` or `PaaS`) with reason | Public |
| `POST` | `/api/recommend/deployment` | Recommend deployment model (`Public Cloud` or `Private Cloud`) with reason | Public |
| `POST` | `/api/recommend` | Combined service and deployment model recommendation | Public |
| `POST` | `/api/cost/compare` | Calculate monthly cost across all five pricing models (`iaas_comparison`, `paas`, `saas`, `on_premise`) | Public |
| `POST` | `/api/elasticity` | Return 24-hour simulation for `small_vm`, `medium_vm`, `large_vm`, `paas`, and `sla_breaches` summary | Public |
| `POST` | `/api/scenarios` | Save a new scenario linked to the authenticated user | **Bearer JWT** |
| `GET` | `/api/scenarios` | List all saved scenarios belonging to the authenticated user | **Bearer JWT** |
| `GET` | `/api/scenarios/{scenario_id}` | Fetch one saved scenario owned by the authenticated user (`404` otherwise) | **Bearer JWT** |
| `GET` | `/api/scenarios/compare/{id1}/{id2}` | Compare monthly costs of two scenarios owned by the authenticated user (`404` otherwise) | **Bearer JWT** |
| `PUT` | `/api/scenarios/{scenario_id}` | Update an existing scenario owned by the authenticated user (`404` otherwise) | **Bearer JWT** |
| `DELETE` | `/api/scenarios/{scenario_id}` | Permanently delete a scenario owned by the authenticated user (`404` otherwise) | **Bearer JWT** |

> Protected endpoints require the HTTP header `Authorization: Bearer <access_token>`. Missing, malformed, or expired tokens return `401 Unauthorized`.

### Sample JSON Requests *(Fictional Example Data)*

**Signup (`POST /api/auth/signup`):**

```json
{
  "name": "Aarav Sharma",
  "email": "aarav.sharma@example.com",
  "password": "ExamplePassword123!"
}
```

**Login (`POST /api/auth/login`):**

```json
{
  "email": "aarav.sharma@example.com",
  "password": "ExamplePassword123!"
}
```

**Workload Analysis (`POST /api/recommend`, `/api/cost/compare`, `/api/elasticity`, `/api/scenarios`):**

*Provide either `traffic_template` (`"college_erp"` or `"food_delivery"`) **or** a 24-value `traffic_curve`, never both.*

```json
{
  "application_name": "Campus Portal Demo",
  "users": 500,
  "storage_gb": 100,
  "data_out_gb": 50,
  "os_control_required": true,
  "data_on_campus": false,
  "traffic_curve": null,
  "traffic_template": "college_erp"
}
```

### Verified Local Test Summary

Executed in this repository (not an 800-user load test):
- **Backend unit tests (`python -m unittest discover -s tests -v`):** `24/24` passed across `test_auth_and_ownership.py`, `test_paas_scaling.py`, and `test_sla_breaches.py`.
- **Frontend lint (`npm run lint`) & build (`npm run build`):** `0` errors (`2` Fast Refresh warnings on context hook exports), clean Vite production build.

---

## 7. Important Links

| Item | Link / Placeholder |
| :--- | :--- |
| **Live Frontend URL** | https://cloudwise-iota.vercel.app |
| **Backend Health URL** | https://cloudwise-backend-my0r.onrender.com/health |
| **GitHub Repository** | https://github.com/cloud25-web/CloudWise |
| **Demo Video** | `[ADD VIDEO LINK]` |
| **Architecture Diagram** | [PNG](docs/cloudwise-architecture.png) · [PDF](docs/cloudwise-architecture.pdf) · [Mermaid source](#editable-mermaid-source) |
| **Evaluator Test Login** | Dedicated evaluator credentials will be provided separately through the official hackathon submission form. |

---

## 8. Declaration

### AI Tools Used

**1. Google Antigravity — Frontend & Authentication Assistance**
- The overall frontend structure, layout planning, design direction, and visual choices were done by me.
- Antigravity assisted with frontend implementation, authentication integration, cloud loading and scroll-based floating cloud animations, and backend authentication.

**2. ChatGPT — Backend Guidance**
- I coded the backend using Python and FastAPI.
- I used ChatGPT for technical references, understanding concepts, debugging assistance, and guidance during backend development.
- I reviewed and tested the implementation while developing the application.
- Antigravity also assisted with implementing backend authentication.

**3. My Contribution**
- I planned the project architecture and functionality.
- I decided the application structure, UI design direction, and feature requirements.
- I worked on implementation, integration, testing, and debugging.
- I can explain the project's code, architecture, and functionality.

### Personal Declaration

> "This project is my own work, developed during the hackathon. I understand the implementation and can explain the code and architecture."

- **Confirmed by:** `[ADD CONFIRMATION / SIGNATURE — Drishti Singh, Roll No. 2500320100486]`
- **Date:** `[ADD SUBMISSION DATE]`
