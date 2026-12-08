# Project Intelligence Report

## 1. Executive Summary

- **Repositories discovered:** 1 Git repository (`varadisthedev/TravelAdvisor`).
- **Repositories successfully audited:** 1.
- **Top three projects:** Not applicable; the workspace contains one repository with three independently runnable application components, not three projects.
- **Selection reasoning:** Tripzy is the only candidate and combines a React product, authenticated Express API, PostgreSQL persistence, a FastAPI/LightGBM service, AI-provider fallback, external-data caching, and deployment hardening.
- **Limitations:** No live deployment health check was performed. The current environment has no pytest installation in the ML virtualenv. Client production build and server type-check passed; client lint fails on existing issues. Model-quality metrics are documented in an ADR/training history, not reproduced during this audit.

## 2. Project Comparison Matrix

| Project | Primary Domain | Architectural Depth | Strongest Differentiator | Best Verified Metric | Score / 100 | Confidence |
|---|---|---|---|---|---:|---|
| Tripzy | AI travel planning and fare prediction | React SPA → Express API → PostgreSQL plus an internal FastAPI/LightGBM process | Windowed fare inference with precomputed feature artifacts, provider/key fallbacks, and server-side trust boundaries | Rail predictor loaded a LightGBM artifact with 741 stations and passed its direct integration check | 85 | High |

## 3. Individual Project Intelligence

### Tripzy

**Purpose:** Full-stack travel planning for individuals, couples, families, and groups. It generates personalized itineraries, predicts flight/rail/bus fares, stores bookings and search history, and exports or shares selected itinerary content.

**Architecture:** A React/Vite SPA calls a modular Express 5/TypeScript API through `/api/*`. The API authenticates users, validates request shapes with Zod, applies rate limits, persists relational data through Drizzle/PostgreSQL, and proxies external services. Fare requests continue over an internal loopback boundary to a FastAPI process that loads LightGBM artifacts once and returns date-window predictions. Itinerary generation fetches/caches hotel inventory, builds a constrained AI prompt, validates the generated structure, reattaches real hotel data, persists the result, and later applies saved selections when rendering PDFs.

**Technology stack:**

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, React Query, Recharts, Framer Motion.
- **Backend:** Node.js, Express 5, TypeScript, Zod, JWT, bcrypt, Helmet, CORS, Pino/Morgan, PDFKit.
- **Database and storage:** Neon PostgreSQL, Drizzle ORM, generated SQL migrations, JSONB itinerary/result fields, indexed hotel cache.
- **AI/ML/data:** Gemini REST primary, NVIDIA fallback, LightGBM flight/rail/bus models, Pandas/NumPy/scikit-learn, Parquet training data, joblib artifacts.
- **Infrastructure:** Docker, Render, Vercel rewrites, container boot migrations, co-located FastAPI and Express processes.
- **External integrations:** SerpApi Google Hotels, OpenWeatherMap, Resend, Google OAuth, GitHub OAuth.

**Engineering differentiators:**

1. **Internal ML service boundary:** FastAPI has no CORS surface and requires `X-Internal-API-Key`; Express normalizes and persists results before returning them to the browser. The service exposes flight, rail, and bus prediction windows with bounded Pydantic inputs.
2. **Inference-time optimization:** Flight historical features are precomputed as groupby maps at build/startup time and candidate rows are passed to one batched `model.predict()` call. Docker removes the raw Parquet after producing a small lookup artifact, reducing production memory pressure.
3. **AI reliability controls:** A reusable key waterfall classifies failures as exhausted, invalid, transient, or fatal; gates keys during cooldowns, supports model fallbacks, uses a circuit breaker, and can fall back from Gemini to NVIDIA.
4. **Real inventory and persistence:** SerpApi hotel results are normalized and cached in PostgreSQL for 24 hours. The AI selects from a supplied shortlist; server logic reattaches provider prices, ratings, photos, and booking links rather than trusting model-invented hotel data.
5. **Security and failure handling:** JWTs are pinned to HS256 on verification, OAuth uses verified provider emails and state cookies, JSON-only bodies form part of the CSRF posture, expensive routes are quota-limited, and PDF image fetching blocks private/IP-literal targets, DNS rebinding, redirects, non-images, timeouts, and oversized bodies.

**Quantitative evidence:**

- **DERIVED:** 39 route declarations across 12 server route files, counted with `rg` over `Backend/server/src`; aliases make some API capabilities available under both `/plan` and `/itinerary`.
- **DERIVED:** 8 PostgreSQL tables are declared in `Backend/server/src/db/schema.ts`.
- **VERIFIED:** Server `npm exec tsc -- --noEmit` completed successfully.
- **VERIFIED:** Client `npm run build` transformed 2,959 modules and completed a Vite production build.
- **VERIFIED:** `Backend/ml-microservice/test_rail_predictor.py` ran directly and passed; the loaded model reported 741 stations, validated aliases/errors, and generated a 7-day window with sane fare bounds.
- **DOCUMENTED:** The flight model is described as trained on approximately 1.66–1.67M Indian domestic flight rows and 1,336 routes. The ADR records test-set MAE ₹1,226.58, RMSE ₹1,656.12, and R² 0.8455; these were not independently reproduced here.
- **DOCUMENTED:** The flight ADR records an approximately 90 ms end-to-end optimized 30-day scan and bit-identical comparison with the naive implementation; no current benchmark command was available to reproduce it.
- **CONFIGURED, NOT VERIFIED:** Render Docker deployment, Vercel rewrites, Neon PostgreSQL, and a production API URL are present in configuration/documentation, but live availability was not tested.

**Maturity:** **Production-oriented system**, not a demonstrably operational production system. The repository has Docker deployment, health checks, boot-time migrations, structured error handling, security-focused recent commits, and multiple focused tests. The server type-check and client build pass. The client lint command fails on existing unused imports/variables, a synchronous-effect rule, and React Fast Refresh export rules. The ML virtualenv lacks pytest, although the focused rail test passes when executed directly. Remaining evidence gaps include reproducible model training/evaluation scripts, broader end-to-end tests, and live deployment verification. Some UI/dashboard data remains mocked or future-facing.

**Resume opportunities (facts, not polished bullets):**

- Built a React/Vite client and modular Express/TypeScript API with authenticated itinerary, booking, user-profile, hotel, weather, and fare workflows.
- Served three LightGBM fare subsystems through an internal FastAPI boundary with batched date-window inference and artifact-backed feature lookups.
- Implemented multi-provider AI failover with key cooldown gates, model fallback ordering, circuit breakers, request IDs, and structured usage metadata.
- Added PostgreSQL-backed 24-hour hotel caching and server-side reconciliation of AI choices with live SerpApi listings.
- Hardened PDF image ingestion against SSRF, DNS rebinding, redirects, private addresses, and unbounded response bodies.

**Evidence:**

- `Backend/server/src/index.ts:13-48` — middleware, trust-proxy, JSON cap, route mount, database startup.
- `Backend/server/src/routes/index.ts:9-31` — route composition and public share endpoints.
- `Backend/server/src/db/schema.ts:41-209` — relational entities, foreign keys, unique indexes, JSONB fields.
- `Backend/server/src/middlewares/rateLimit.middleware.ts:1-118` — route-specific budgets and per-user/IP keying.
- `Backend/server/src/services/ai/keyWaterfall.ts:1-220` — reusable classified-failure waterfall and cooldown gates.
- `Backend/server/src/services/ai/ai.service.ts:35-220` — circuit breakers, in-flight deduplication, model/key fallback orchestration.
- `Backend/server/src/features/hotels/hotels.service.ts:1-220` — SerpApi normalization, caching, and waterfall integration.
- `Backend/server/src/features/itinerary/itinerary.ai.service.ts:1-120,514-560` — constrained prompt and integrity validation.
- `Backend/server/src/features/itinerary/itinerary.service.ts:2099-2304` — hotel/fare orchestration and schema validation.
- `Backend/server/src/services/pdf/pdf.service.ts:30-190,247-270` — SSRF-safe image fetch and selection filtering.
- `Backend/ml-microservice/app/main.py:50-157` — authenticated FastAPI health and flight/rail/bus endpoints.
- `Backend/ml-microservice/app/predictor.py:1-198,233-279` — artifact loading, precomputed statistics, categorical alignment, batched prediction.
- `Backend/ml-microservice/app/rail_predictor.py:1-228` — station aliases, LightGBM category handling, date-window prediction.
- `Backend/ml-microservice/app/bus_predictor.py:1-392` — artifact-carried route/history/context feature pipeline.
- `Backend/Dockerfile:1-52` and `Backend/entrypoint.sh:1-42` — co-located services, build-time artifact precomputation, migrations, startup/shutdown.
- `knowledge/decisions/0003-flight-fare-ml-microservice.md` — model limitations, optimization rationale, and documented metrics.
- `knowledge/decisions/0005-hotel-search-and-itinerary-selections.md` — cache and selection design, including known regeneration gap.
- `knowledge/decisions/0006-security-hardening-pass.md` — security decisions and explicitly retained limitations.

**Score:** **85/100.** Architectural depth 22/25; technical differentiation 18/20; demonstrated scope 18/20; implementation quality/testing/reliability 11/15; practical completeness/deployment maturity 7/10; resume relevance/interview potential 9/10. The score rewards substantial custom inference, reliability, security, and data-flow work while reducing credit for lint failures, limited reproducible evaluation, mocked/future UI surfaces, and unverified deployment health.

## 4. Top Three — Deep Technical Findings

There are not three separate projects to rank. Tripzy is the sole candidate:

1. **Strongest engineering achievement:** It turns several trained fare artifacts into a usable product flow instead of merely embedding a model: validated requests enter Express, cross an authenticated internal FastAPI boundary, produce bounded travel-date windows, and are persisted per user.
2. **Most technically impressive architectural decision:** Precomputing flight lookup statistics and batching inference preserves the notebook feature contract while making API serving practical; the Docker build removes the large raw dataset from runtime.
3. **Best quantitative achievement:** The directly verified rail model covers 741 stations and passes a seven-day integration check. The stronger flight accuracy and latency figures are documented rather than independently reproduced.
4. **Most distinctive implementation detail:** The shared key-waterfall abstraction is provider-agnostic and classifies failures so quota exhaustion, invalid credentials, transient failures, and fatal request errors have different recovery behavior.
5. **Credible interview topic:** Explain how the system preserves model-training categorical levels and historical feature semantics while reducing memory and request-time cost.
6. **Strongest evidence:** `Backend/ml-microservice/app/predictor.py`, `feature_engineering.py`, `Backend/Dockerfile`, and ADR 0003.
7. **Limitation not to misrepresent:** The flight model predicts cheapest travel dates, not the booking lead time at which a traveler should purchase; the ADR explicitly says lead time was not a model feature.

## 5. Cross-Project Technology Profile

- **Most frequently used technologies:** TypeScript/Node.js/Express, React/Vite, PostgreSQL/Drizzle, Zod, Docker, Python/FastAPI, LightGBM.
- **Strongest backend evidence:** Feature-oriented route modules, authenticated CRUD, schema validation, rate limiting, database migrations, third-party proxying, PDF generation, and explicit error translation.
- **Strongest AI/ML evidence:** Three LightGBM-serving paths with distinct artifact contracts, categorical alignment, historical/context feature maps, aliases, fallback behavior, and windowed inference.
- **Strongest infrastructure/DevOps evidence:** Multi-process Docker image, build-time ML artifact reduction, boot-time migrations, health endpoints, graceful shutdown, and Render/Vercel configuration.
- **Strongest system-design evidence:** Separation of browser, API, database, external providers, and internal ML process; PostgreSQL cache sharing across instances; per-user quota protection for metered work.
- **Rare/distinctive technologies:** LightGBM native categorical inference, joblib artifact contracts, Pydantic/FastAPI internal service, PDFKit with DNS-pinned image fetching, and a reusable provider/key waterfall.

## 6. Final Recommendation

1. **Tripzy — select:** Best evidence of full-stack ownership plus original ML-serving, AI reliability, external-data reconciliation, security hardening, and deployment engineering in one coherent product.
2. **Alternative projects:** None are present in the accessible workspace. The frontend, Express API, and ML service should not be split into separate resume projects because they share one product and deployment boundary.
3. **Exclude from a competitive resume:** No separate project should be invented or ranked. Within Tripzy, avoid presenting mocked dashboard data, OAuth configuration, deployment URLs, or README metrics as verified operational impact.
4. **Evidence worth collecting before resume writing:** Reproduce the flight model evaluation and latency benchmark from a checked-in command; add a documented test command covering all focused tests; capture a dated live health check and deployment status; measure API/ML behavior under representative concurrent load; resolve client lint failures; and document the bus model's dataset size and evaluation metrics.
