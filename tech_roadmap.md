# EduBridge — Technology Roadmap

> Comprehensive technical inventory and forward-looking architecture plan.

---

## Current Technology Stack

### Frontend

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| **Framework** | React Native | 0.81.5 | Cross-platform mobile/web UI |
| **Meta-framework** | Expo SDK | 54 | Build toolchain, OTA updates, native module management |
| **Navigation** | expo-router | 6.0.22 | File-based routing (app directory) |
| | @react-navigation/native | 7.1.6 | Navigation core |
| | @react-navigation/bottom-tabs | 7.3.10 | Role-based tab layouts |
| | @react-navigation/native-stack | 7.3.10 | Stack navigation |
| **State Management** | @reduxjs/toolkit | 2.11.2 | Global state (auth, UI, middleware) |
| | react-redux | 9.2.0 | React bindings for Redux |
| **Persistence** | react-native-mmkv | 4.3.0 | Synchronous key-value storage (replaces AsyncStorage) |
| **UI / Icons** | lucide-react-native | 1.0.0-rc.1 | Icon library (v1 release candidate) |
| | expo-blur | 15.0.8 | Blur effects |
| | expo-image | 3.0.11 | Optimized image component |
| | react-native-svg | 15.12.1 | SVG rendering |
| **Animation** | react-native-reanimated | 4.1.1 | High-performance animations |
| | react-native-gesture-handler | 2.28.0 | Gesture system |
| **Platform** | react-native-safe-area-context | 5.6.0 | Safe area insets |
| | react-native-screens | 4.16.0 | Native screen optimization |
| | react-native-web | 0.21.0 | Web support |
| | react-native-webview | 13.15.0 | WebView component |
| | react-native-worklets | 0.5.1 | JS worklet threads |
| | react-native-nitro-modules | 0.35.2 | Native module bridge |
| **Expo Modules** | expo-constants | 18.0.13 | App constants |
| | expo-font | 14.0.11 | Font loading |
| | expo-haptics | 15.0.8 | Haptic feedback |
| | expo-linking | 8.0.11 | Deep linking |
| | expo-splash-screen | 31.0.13 | Splash screen management |
| | expo-status-bar | 3.0.9 | Status bar control |
| | expo-symbols | 1.0.8 | SF Symbols |
| | expo-system-ui | 6.0.9 | System UI controls |
| | expo-web-browser | 15.0.10 | In-app browser (OAuth) |
| **Language** | TypeScript | 5.9.3 | Type-safe JavaScript |
| **Linting** | ESLint | 9.25.0 | Flat config with TS/React rules |
| | eslint-config-expo | 10.0.0 | Expo-specific lint rules |
| **Bundler** | Metro | (Expo default) | React Native bundler with FileStore cache |
| **Package Manager** | Yarn | 1.22.22 | Dependency management |

### Backend

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| **Runtime** | Node.js | (system) | Server runtime |
| **Framework** | Express | 5.2.1 | HTTP server (v5) |
| **Database** | MongoDB | (external) | Document store |
| | Mongoose | 9.2.1 | ODM + native collection access |
| **Auth** | jsonwebtoken | 9.0.3 | JWT creation and verification |
| | bcryptjs | 3.0.3 | Password hashing |
| **Config** | dotenv | 17.3.1 | Environment variable management |
| **CORS** | cors | 2.8.6 | Cross-origin resource sharing |
| **IDs** | uuid | 13.0.0 | UUID generation |
| **Language** | TypeScript | 5.9.3 | Type-safe JavaScript |
| **Dev** | ts-node | 10.9.2 | Direct TS execution |

### Shared Library

| Package | Purpose |
|---------|---------|
| `@edubridge/aapi-models` | Shared TypeScript contracts — `ActionType`, `ActionMap`, `ResponseWrapper`, `PageRequest/Response`, `UserProfile`, `SchoolProfile`, `UserRole`, `TenantType`, `TenantTier`, `TierFeatures`, `TenantSubscription`, and all action request/response interfaces |

### AI / LLM

| Provider | Integration | Purpose |
|----------|------------|---------|
| OpenAI | HTTP fetch (no SDK) | Mentor chat, report generation, feed content |
| Anthropic | HTTP fetch | Alternative LLM provider |
| Google Gemini | HTTP fetch | Alternative LLM provider |
| Provider-agnostic interface | `LLMProvider` abstraction | Pluggable — switch providers via env config |

### Infrastructure Patterns

| Pattern | Implementation |
|---------|---------------|
| **API consolidation** | 3 endpoints: `page/fetch`, `action/view`, `user/state` |
| **Type-safe actions** | `ActionType` enum -> `ActionMap` -> typed request/response per action |
| **TTL page caching** | Client-side `PageCache` with `softTtl`, `hardTtl`, `backTtl` |
| **Redux middleware** | Session middleware for 401 handling, brand sync, auto user-state refresh |
| **Subscription tiers** | `Basic` / `AI+` / `Ultimate` with `TIER_FEATURES` feature flags |
| **RBAC** | `UserRole` enum with `requireRole()` middleware on backend |
| **Scheduled jobs** | `setInterval`-based: daily nudges, weekly reports, bi-daily feed refresh |
| **Monorepo sharing** | `tsconfig.json` path aliases (`@edubridge/aapi-models`) linking `libs/` |

---

## Technical Debt & Improvements

| Area | Current State | Target | Priority |
|------|--------------|--------|----------|
| **Database ODM** | Raw `mongoose.connection.collection()` calls everywhere | Proper Mongoose schemas/models with validation | High |
| **Testing** | No test infrastructure | Jest + React Native Testing Library (frontend), Supertest (backend) | High |
| **CI/CD** | None | GitHub Actions — lint, typecheck, test, build | High |
| **Error boundaries** | None on frontend | React error boundary components per route group | Medium |
| **API validation** | Manual validation in route handlers | Zod schemas for all request payloads | Medium |
| **Logging** | `console.log` | Structured logging (Pino/Winston) with request IDs | Medium |
| **Database migrations** | Seed script only | Migration framework for schema changes | Medium |
| **Rate limiting** | None | Express rate limiter on auth and action endpoints | Medium |
| **Monitoring** | None | Health checks, uptime monitoring, error tracking (Sentry) | Low |
| **WebSocket** | Not implemented | Socket.io for real-time features (chat, notifications) | Low |

---

## Near-Term Technology Additions (v2.0–v2.5)

| Technology | Purpose | Why |
|-----------|---------|-----|
| **Zod** | Runtime schema validation | Type-safe request validation shared with TS types |
| **Expo Notifications** | Push notifications | Required for nudges, alerts, and reminders |
| **React Native Testing Library** | Frontend tests | Component and hook testing |
| **Jest** | Test runner | Unit and integration tests |
| **Supertest** | API testing | Backend endpoint testing |
| **GitHub Actions** | CI/CD | Automated lint, typecheck, test, build |
| **Sentry** (`@sentry/react-native`) | Error tracking | Crash reporting and performance monitoring |

---

## Medium-Term Technology Additions (v3.0–v3.5)

| Technology | Purpose | Why |
|-----------|---------|-----|
| **Socket.io** | Real-time communication | Live chat, notifications, collaborative features |
| **Bull / BullMQ** | Job queue | Replace `setInterval` scheduler with reliable Redis-backed queue |
| **Redis** | Caching + queues | Server-side cache, rate limiting, session store, job queues |
| **Nodemailer / Resend** | Email | Newsletter digests, notification emails, parent reports |
| **React Native Skia** | Advanced graphics | Charts, data visualizations for analytics dashboards |
| **Mongoose schemas** | Proper ODM | Replace raw collection access with validated schemas |
| **Pino** | Structured logging | JSON logging with request correlation |

---

## Long-Term Technology Additions (v4.0+)

| Technology | Purpose | Why |
|-----------|---------|-----|
| **LangChain / LlamaIndex** | Agent orchestration | Multi-step agent workflows, tool use, RAG |
| **Vector DB (Pinecone/Qdrant)** | Semantic search | Resource recommendations, agent memory retrieval |
| **i18n (expo-localization)** | Internationalization | Multi-language support for mentor and UI |
| **Offline-first (WatermelonDB)** | Offline data | Study plans, saved resources available without connectivity |
| **GraphQL (optional)** | Flexible querying | Admin analytics, complex data relationships |
| **Terraform / Pulumi** | IaC | Reproducible cloud infrastructure |
| **Docker + K8s** | Containerization | Production deployment, scaling |
| **S3 / CloudFront** | File storage | Assignment attachments, resource files, images |

---

## Suggested Additional Features

### High Impact / Near-Term

| Feature | Description | Effort |
|---------|-------------|--------|
| **Assignment & Submission System** | Full CRUD for teachers to create assignments, students to submit, teachers to grade with rubric-based scoring. Unlocks the entire advanced mentor flow. | Large |
| **Push Notifications** | Expo Push for nudges, reminders, grade alerts, booking confirmations. In-app notification center with badge counts. | Medium |
| **Student Report Cards (PDF)** | Generate downloadable PDF report cards from grade data + mentor analytics. Parents and admins can access. | Medium |
| **Attendance Streaks & Gamification** | Track consecutive attendance days, goal completions, assignment streaks. Award badges and display on profile. | Small |
| **Quick Grade Entry** | Teacher can bulk-enter grades for a class/subject in a spreadsheet-like grid UI. | Medium |
| **Chat Message Streaming** | Stream mentor responses token-by-token for a ChatGPT-like UX instead of waiting for full response. | Medium |

### Medium Impact / Medium-Term

| Feature | Description | Effort |
|---------|-------------|--------|
| **Timetable Builder (Admin)** | Visual drag-and-drop schedule builder for admins to create class timetables. Auto-populates student/teacher schedules. | Large |
| **Parent-Teacher Chat** | Direct messaging between parents and teachers (non-AI), with read receipts and notification. | Medium |
| **Resource Library** | Teachers and admins upload/curate learning resources (links, PDFs, videos) tagged by subject and difficulty. Mentor agent can recommend from this pool. | Medium |
| **Student Portfolio** | Students build a digital portfolio of their best work, achievements, and reflections. Shareable link for college applications. | Medium |
| **Exam Schedule & Countdown** | Dedicated exam calendar with countdown timers, auto-triggered exam prep mode in mentor. | Small |
| **Custom Dashboards** | Let users pin/reorder dashboard widgets. Admin can configure default dashboard per role. | Medium |
| **Multi-School Admin** | Super-admin role that manages multiple schools from a single account. School-switching UI. | Large |

### Differentiators / Long-Term

| Feature | Description | Effort |
|---------|-------------|--------|
| **Voice Mentor** | Students can talk to the mentor via voice (speech-to-text -> LLM -> text-to-speech). | Large |
| **AR Science Labs** | Augmented reality experiments for science subjects using the device camera. | Very Large |
| **Peer Tutoring Marketplace** | Students strong in a subject can opt-in to help weaker students. Mentor matches tutors with tutees. | Large |
| **Adaptive Learning Paths** | AI builds a custom curriculum path per student that adapts as they learn, skipping mastered topics and spending more time on weak areas. | Very Large |
| **Parent Learning Portal** | Short courses for parents on supporting their child's education — study habits, digital wellness, communication tips. | Medium |
| **School Comparison Dashboard** | For district administrators — compare performance metrics across schools (anonymized). | Large |
| **Blockchain Credentials** | Verifiable digital certificates for course completions, achievements, and skills. | Large |
| **Accessibility Suite** | Screen reader optimization, high contrast mode, dyslexia-friendly fonts, text-to-speech for all content. | Medium |

---

## Architecture Decision Records

| Decision | Chosen | Rationale |
|----------|--------|-----------|
| API pattern | 3-endpoint consolidation | Reduces client complexity, enables server-driven UI, inspired by sm-karza-ui AAPI pattern |
| State management | Redux Toolkit | Predictable state, middleware for cross-cutting concerns, devtools, scales with app complexity |
| Persistence | MMKV | Synchronous reads (no async waterfall on startup), 30x faster than AsyncStorage |
| Shared models | TS path aliases to `libs/` | No publish step, immediate type safety across frontend/backend, monorepo-friendly |
| LLM integration | Direct HTTP fetch | No SDK bloat, full control over request/response, easy to add new providers |
| Auth | JWT + MMKV | Stateless auth, no server session store needed, instant hydration on app launch |
| Icons | Lucide | Tree-shakable, consistent design, React Native support, actively maintained |
| Tier gating | `TIER_FEATURES` config object | Feature flags without external service dependency, easy to extend |

---

*Last updated: March 22, 2026*
