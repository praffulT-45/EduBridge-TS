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
- JWT-based session with AsyncStorage persistence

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

---

## 7. Interest-Based Feed / Newsletter

- **Student interest profiles** — tag-based interests (20+ options: coding, robotics, art, sports, etc.)
- **Personalized feed** — content ranked by student interests with dismissed-item filtering
- **AI content generation** — LLM generates educational content recommendations (articles, videos, projects)
- **Interaction tracking** — view, like, save, dismiss actions per student
- **Admin-triggered refresh** — admins can generate new feed content for their school

---

## 8. Platform & Shared

- **Role-based tab navigation** — each role gets its own tab layout
- **Theming** — light / dark mode (persisted), school-driven brand colors, local brand presets
- **Pull-to-refresh** on all main dashboards
- **Multi-tenancy** — all queries scoped by school
- **Reusable UI components** — StatCard, GoalCard, AnnouncementCard, ProgressBar
- **Dual API layer** — legacy REST (`utils/api.ts`) + consolidated page/action pattern (`utils/AAPI.ts`) with synced auth tokens

---

## 9. Backend-Only (API exists, no UI yet)

- Grade entry / edit / delete by teachers and admins
- Activity RSVP for students and parents
- Announcement and activity update endpoints
- Teacher slot update / delete
- Goal edit / delete for teachers
