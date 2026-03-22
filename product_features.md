# EduBridge — Product Features

> Multi-role school portal built with Expo (React Native) + Express + MongoDB.
> Roles: **Student**, **Teacher**, **Parent**, **Admin**.

---

## 1. Authentication & Onboarding

- Email / password login and registration
- Role-based registration with school picker
- Google Sign-In (web OAuth flow)
- Quick demo logins (pre-seeded credentials)
- Load Demo Data (seed / reset)
- JWT-based session with MMKV persistence (synchronous, high-performance)
- Redux-managed auth state with auto-hydration on app launch

---

## 2. Student

| Feature | Details |
|---------|---------|
| **Dashboard** | Average grade %, attendance %, active goal count, today's schedule, recent grades, active goals, recent announcements |
| **Grades** | Full grade list, subject averages, letter-grade mapping, visual bar chart |
| **AI Mentor — Chat** | Real-time chat with AI academic advisor, context-aware responses based on grades/goals/attendance, multi-session support, auto-titled sessions |
| **AI Mentor — Dashboard** | Performance trends per subject, peer percentile ranking, strength/weakness analysis, risk alerts, nudge notifications, on-demand report generation |
| **Discover Feed** | Interest-based personalized content feed, hobby/academic/skill/project categories, like/save/dismiss interactions, interest picker onboarding |
| **Schedule** | Today's timetable with weekday selector |
| **Goals** | View active / completed goals, update progress (preset percentages) |
| **Settings** | Profile info, school details, theme toggle (light/dark), brand color presets, logout |

---

## 3. Teacher

| Feature | Details |
|---------|---------|
| **Dashboard** | Student roster preview, stats, upcoming bookings, announcements |
| **Attendance** | Mark attendance in bulk for students (present / absent / late) |
| **Mentor Overview** | All-student analytics with risk indicators (red/yellow/green), class-wide averages, filter by risk level, per-student drill-down with grade trends, goal stats, and report generation |
| **Goals** | View goals, create goals for individual students (title, description, target date, category) |
| **Schedule / Availability** | View booked vs available slots, create new availability slots |
| **Settings** | Profile, school, theme, logout |

---

## 4. Parent

| Feature | Details |
|---------|---------|
| **Dashboard** | Per-child summaries (avg grade, attendance %, active goals), upcoming bookings, announcements |
| **Meetings** | Browse teacher availability, book meetings (select child + notes), cancel bookings |
| **Announcements** | Search and filter announcements by category |
| **Settings** | Profile, school, theme, logout |

---

## 5. Admin

| Feature | Details |
|---------|---------|
| **Dashboard** | School-wide counts (students, teachers, etc.), recent announcements, upcoming activities, quick-action buttons |
| **User Management** | List, search, filter by role, create / update / delete users |
| **Announcements** | List, create, delete announcements (with priority and category) |
| **Activities** | List, create activities with RSVP tracking |
| **Feed Management** | Trigger AI generation of new feed content for the school |
| **Settings** | Profile, school, theme, logout |

---

## 6. AI Mentor Agent System

- **Provider-agnostic LLM layer** — pluggable adapters for OpenAI, Anthropic, and Google Gemini
- **Context-aware chat** — loads student grades, goals, attendance, and announcements into every conversation
- **System prompts** — specialized templates for mentoring, reporting, and content generation
- **Analytics engine** — computes grade trends, attendance rates, peer percentile, strength/weakness maps, and risk levels
- **Report generator** — LLM-powered narrative academic reports (weekly, monthly, on-demand) with structured data
- **Nudge engine** — automated contextual notifications (overdue goals, attendance alerts, encouragement)
- **Scheduled jobs** — daily nudge scans, weekly report generation, bi-daily feed refresh
- **Tier-gated access** — mentor chat, AI feed generation, and report features are gated by the school's subscription tier (Basic / AI+ / Ultimate)

---

## 7. Interest-Based Feed / Newsletter

- **Student interest profiles** — tag-based interests (20+ options: coding, robotics, art, sports, etc.)
- **Personalized feed** — content ranked by student interests with dismissed-item filtering
- **AI content generation** — LLM generates educational content recommendations (articles, videos, projects)
- **Interaction tracking** — view, like, save, dismiss actions per student
- **Admin-triggered refresh** — admins can generate new feed content for their school

---

## 8. Platform & Shared Infrastructure

### API Architecture
- **Three-endpoint consolidation** — all client-server communication flows through `/api/page/fetch`, `/api/action/view`, `/api/user/state`
- **Shared TypeScript models** (`@edubridge/aapi-models`) consumed by both frontend and backend via path aliases
- **Type-safe action dispatch** — `ActionType` enum with `ActionMap` mapping each action to typed request/response contracts
- **ResponseWrapper envelope** — all responses wrapped with session, metadata, and structured error handling
- **TTL-based page caching** — `softTtl`, `hardTtl`, `backTtl` for intelligent client-side cache invalidation

### State Management
- **Redux Toolkit store** with typed hooks (`useAppDispatch`, `useAppSelector`)
- **Auth slice** — session hydration from MMKV, login/register/googleLogin/fetchUserState thunks, MMKV persistence sync
- **UI slice** — theme mode, brand colors, toast system, global/page loading states
- **Session middleware** — auto-logout on 401, brand color sync on auth, auto-refresh user state post-login
- **AuthContext facade** — backward-compatible Context API layer over Redux for existing consumers

### Multi-Tenancy & RBAC
- **Role-based navigation** — each role gets its own tab layout and screen set
- **Tenant-scoped data** — all database queries scoped by school
- **Subscription tiers** — Basic, AI+, Ultimate with feature gating via `TIER_FEATURES` config
- **UserRole / TenantType / TenantTier** — shared enums consumed across frontend and backend

### Frontend Platform
- **Theming** — light / dark / system mode (persisted in MMKV), school-driven brand colors with contrast calculation
- **MMKV storage** — synchronous, high-performance key-value persistence replacing AsyncStorage
- **Lucide icons** — v1 icon library (1.0.0-rc.1)
- **Pull-to-refresh** on all main dashboards
- **Reusable UI components** — StatCard, GoalCard, AnnouncementCard, ProgressBar
- **ESLint 9** flat config with TypeScript and React rules

---

## 9. Backend-Only (API exists, no UI yet)

- Grade entry / edit / delete by teachers and admins
- Activity RSVP for students and parents
- Announcement and activity update endpoints
- Teacher slot update / delete
- Goal edit / delete for teachers
