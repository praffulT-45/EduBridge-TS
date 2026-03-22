# EduBridge — Product Roadmap

> Building on the existing multi-role school portal (Student, Teacher, Parent, Admin) with **AI-powered mentor agents** and **personalized content feeds** to transform EduBridge from a school management tool into an intelligent learning companion.

---

## Current State (v1.5 — Consolidated Architecture)

### Completed

- Authentication & role-based onboarding (email, Google OAuth, JWT + MMKV)
- Student: Dashboard, Grades, Schedule, Goals, AI Mentor (Chat + Analytics), Discover Feed, Settings
- Teacher: Dashboard, Attendance (bulk), Goals, Schedule/Availability, Mentor Overview (analytics + reports), Settings
- Parent: Dashboard, Meetings, Announcements, Settings
- Admin: User Management, Announcements, Activities, Feed Generation, Settings
- AI Mentor Agent System: provider-agnostic LLM (OpenAI/Anthropic/Gemini), context-aware chat, analytics engine, report generator, nudge engine, scheduled jobs
- Interest-based Feed: student profiles, AI content generation, interaction tracking
- Three-endpoint API consolidation (`page/fetch`, `action/view`, `user/state`)
- Shared TypeScript models library (`@edubridge/aapi-models`) with type-safe action contracts
- Redux Toolkit store with auth slice, UI slice, and session middleware
- Multi-tenancy with subscription tiers (Basic / AI+ / Ultimate) and feature gating
- TTL-based page caching with soft/hard/back TTL
- MMKV persistence, Lucide v1 icons, ESLint 9, Expo SDK 54

---

## Phase 1 — Foundation & Data Layer (v2.0)

> Prerequisite infrastructure for advanced agent capabilities.

| Item | Details | Status |
|------|---------|--------|
| **Task / Assignment Model** | Teachers can create assignments with title, description, subject, due date, rubric, attachments, and assigned students/classes. Students can submit work and track status (pending -> submitted -> reviewed -> graded). | Not started |
| **Learning Activity Logging** | Track granular student interactions — assignment submissions, grade changes, goal progress updates, attendance streaks, time-on-task estimates. Stored as an append-only event log per student. | Not started |
| **Student Interest / Hobby Profile** | Onboarding step + settings page where students select interests, hobbies, career aspirations, and preferred content types (video, article, podcast, interactive). | Partial — interests exist, career/content-type prefs not yet |
| **Notification Infrastructure** | In-app notification system with badge counts, push notification support (Expo Push), and an email digest option. Required for agent-generated alerts and reports. | Not started |
| **Resource Library Model** | Curated resource entries (URL, title, description, subject tags, difficulty level, content type). Teachers and admins can add resources; the agent can suggest from this pool + external sources. | Not started |

---

## Phase 2 — Advanced Student Mentor (v2.5)

> Expanding the AI mentor from chat into a full academic coaching system.

### 2.1 Enhanced Mentoring Capabilities

| Capability | What It Does | Status |
|------------|--------------|--------|
| **Task Guidance & Help** | When a student is stuck on an assignment, the mentor explains concepts, breaks down the problem, suggests approaches — without giving direct answers. Uses the assignment rubric and subject context. | Requires assignments model |
| **Regular Check-ins** | Proactive daily/weekly nudges: "How's your Science project going?", "You have 2 assignments due this week — want to plan your time?" Configurable frequency per student. | Partial — nudge engine exists, needs scheduling UI |
| **Progress Evaluation** | Analyzes grade trends, goal completion rates, attendance patterns, and submission timeliness to build a holistic "learning health" score. | Partial — analytics engine exists, needs health score model |
| **Resource Suggestions** | Recommends study materials, videos, practice problems, and reading based on the student's current assignments, weak subjects, and learning style. Draws from the Resource Library + curated external sources. | Requires resource library |
| **Study Plan Generation** | Creates personalized weekly study plans based on upcoming deadlines, identified weak areas, and the student's available time. Adjusts dynamically as progress is made. | Not started |
| **Motivational Nudges** | Celebrates streaks (attendance, submission, goal progress), sends encouragement during exam periods, and gently flags declining engagement before it becomes a problem. | Partial — nudge engine active |

### 2.2 Analytical Reports (Student-facing)

| Report | Content | Status |
|--------|---------|--------|
| **Weekly Performance Summary** | Grades received, assignments completed, goals progressed, attendance record, mentor's observations. | Partial — report generator exists |
| **Subject Strength Map** | Visual breakdown of performance across subjects — highlights strengths and areas needing attention. | Backend analytics ready, needs UI |
| **Peer Comparison Insights** | Anonymized, percentile-based comparison — "You're in the top 30% for Math this month" — no individual student data exposed. | Backend ready, needs student-facing UI |
| **Goal Progress Report** | Completion rate, time-to-complete trends, suggested next goals based on trajectory. | Not started |
| **Monthly Learning Journey** | Narrative summary of the month — improvements, challenges overcome, consistency metrics, and forward-looking recommendations. | Not started |

### 2.3 Additional Student Features

| Feature | Why It Helps |
|---------|--------------|
| **Exam Prep Mode** | Detects upcoming exams from the schedule and switches to focused revision mode — generates practice questions, flashcard sets, and revision timetables. |
| **Weak Topic Drill-Down** | Identifies specific topics (not just subjects) where the student struggles based on grade patterns and generates targeted micro-lessons. |
| **Learning Style Adaptation** | Over time, learns whether the student responds better to visual, textual, or interactive content and adjusts resource suggestions accordingly. |
| **Confidence Tracker** | Before and after self-assessments on assignments — helps the mentor calibrate how the student feels vs. how they perform. |
| **Collaboration Suggestions** | Identifies classmates with complementary strengths and suggests study group formations (opt-in, privacy-respecting). |
| **Career / Interest Mapping** | Connects academic performance and interests to potential career paths and extracurricular opportunities. |
| **Parent Digest Sync** | Sends a summarized, student-approved version of the weekly report to parents — keeping them informed without overwhelming them. |

---

## Phase 3 — Teacher Mentor Agent (v3.0)

> An AI assistant that helps teachers be more effective mentors themselves.

| Capability | What It Does | Status |
|------------|--------------|--------|
| **Class Performance Dashboard** | AI-generated insights across all students — identifies at-risk students, class-wide weak topics, and grade distribution anomalies. | Partial — teacher analytics overview exists |
| **Early Warning System** | Flags students showing declining trends (grades dropping, attendance slipping, goals stalling) before they become critical. Provides suggested intervention actions. | Backend risk detection exists, needs proactive alerts |
| **Assignment Analytics** | After grading, shows which questions/sections students struggled with most, average completion time, and common mistakes — helping teachers refine future assignments. | Requires assignments model |
| **Personalized Student Briefing** | Before parent-teacher meetings or check-ins, generates a concise student briefing: strengths, concerns, recent trajectory, and suggested talking points. | Not started |
| **Resource Effectiveness Tracking** | Tracks which recommended resources students actually engage with and correlates with performance improvement — helps teachers curate better material. | Requires resource library |
| **Workload Balancer** | Analyzes assignment load across subjects for a class and warns if students are being overloaded in a given week. | Requires assignments model |
| **Feedback Assistant** | Helps teachers write constructive, personalized feedback on assignments — drafts comments based on the rubric, student history, and common patterns. | Requires assignments model |

---

## Phase 4 — Advanced Feed & Newsletter (v3.5)

> Personalized content discovery that keeps students curious and engaged beyond the classroom.

### 4.1 Enhanced Feed

| Feature | Details | Status |
|---------|---------|--------|
| **Personalized Feed** | A scrollable feed of articles, videos, podcasts, events, and projects tailored to each student's declared interests and browsing behavior. | Implemented (basic) |
| **Interest Graph** | Builds a dynamic interest profile from explicit selections + implicit signals (what they click, save, share). Evolves over time. | Partial — explicit selections only |
| **Content Sources** | Curated educational content, age-appropriate news, hobbyist communities, local events, competitions, scholarships, and online courses. Admin-approved source whitelist. | AI-generated only, no external sources yet |
| **Save & Collections** | Students can save items to personal collections, organized by topic. Useful for building a personal knowledge base. | Save action exists, no collections UI |
| **Social Discovery** | "Students like you also enjoyed..." — anonymized, interest-based recommendations. | Not started |
| **Content Ratings** | Students can rate content (helpful / not helpful), which improves future recommendations. | Not started |

### 4.2 Personalized Newsletter

| Feature | Details |
|---------|---------|
| **Weekly Digest Email** | Auto-generated newsletter with: top picks from the feed, upcoming events matching interests, new resources in favorite subjects. |
| **Academic + Interest Blend** | Mixes academic resources (relevant to current coursework) with pure interest content. |
| **Student-Controlled Preferences** | Students choose frequency (daily / weekly / monthly), topics to include/exclude, and preferred content types. |
| **Achievement Highlights** | Includes personal wins — "You completed 3 goals this week!" — reinforcing positive behavior alongside content discovery. |

---

## Phase 5 — Platform Intelligence & Ecosystem (v4.0+)

> Long-term vision for a fully intelligent education platform.

| Feature | Details |
|---------|---------|
| **Unified Agent Memory** | All agents share a student context graph — the mentor knows what the feed agent suggested, and vice versa. No duplicate recommendations or contradictory advice. |
| **Admin Analytics Console** | School-wide AI insights: aggregate learning trends, resource utilization, agent engagement metrics, and ROI dashboards for administrators. |
| **Custom Agent Personas** | Schools can customize the mentor's tone, strictness level, and focus areas to match their educational philosophy. |
| **Multi-Language Support** | Mentor and feed agents operate in the student's preferred language with culturally relevant content. |
| **Offline Mode** | Cached study plans, saved resources, and pre-generated reports available without connectivity. |
| **API / Integration Layer** | LMS integrations (Google Classroom, Canvas), content provider APIs, and webhooks for third-party tools. |
| **Privacy & Consent Framework** | Granular consent controls — students and parents control what data the agents can access, what reports are shared, and opt-out at any level. |
| **Real-time Collaboration** | WebSocket-based live features — collaborative study rooms, real-time assignment feedback, live class Q&A. |

---

## Technical Architecture (High-Level)

```
┌──────────────────────────────────────────────────┐
│                   Frontend (Expo)                 │
│  ┌────────────┐ ┌────────────┐ ┌───────────────┐ │
│  │  Mentor UI │ │  Feed UI   │ │  Reports UI   │ │
│  └─────┬──────┘ └─────┬──────┘ └──────┬────────┘ │
│        │              │               │           │
│  ┌─────┴──────────────┴───────────────┴─────────┐ │
│  │            Redux Store (RTK)                  │ │
│  │  AuthSlice │ UISlice │ SessionMiddleware      │ │
│  └─────────────────────┬────────────────────────┘ │
│                        │                          │
│  ┌─────────────────────┴────────────────────────┐ │
│  │  AAPI Client (page/fetch, action/view,       │ │
│  │  user/state) + TTL Cache + Hooks             │ │
│  └─────────────────────┬────────────────────────┘ │
└────────────────────────┼──────────────────────────┘
                         │  REST (3 endpoints)
┌────────────────────────┼──────────────────────────┐
│                  Backend (Express)                 │
│  ┌─────────────────────┴─────────────────────────┐│
│  │     Route Layer (pageFetch, actionView,       ││
│  │     userState) + Auth + RBAC + Tier Gating    ││
│  └─────────┬───────────┬───────────────┬─────────┘│
│  ┌─────────┴─────┐ ┌───┴──────┐ ┌─────┴────────┐ │
│  │  Mentor Agent │ │  Feed    │ │  Analytics   │ │
│  │  (Chat/Report │ │  Agent   │ │  Engine      │ │
│  │   /Nudge)     │ │          │ │              │ │
│  └───────┬───────┘ └────┬─────┘ └──────┬───────┘ │
│          └──────────────┴──────────────┘          │
│                         │                         │
│  ┌──────────────────────┴────────────────────────┐│
│  │           LLM Provider (Pluggable)            ││
│  │    OpenAI │ Anthropic │ Google Gemini         ││
│  └───────────────────────────────────────────────┘│
│                         │                         │
│  ┌──────────────────────┴────────────────────────┐│
│  │                  MongoDB                      ││
│  │  users, schools, grades, attendance, goals,   ││
│  │  schedule_slots, bookings, announcements,     ││
│  │  activities, activity_rsvps,                  ││
│  │  mentor_chat_sessions, mentor_chat_messages,  ││
│  │  mentor_reports, mentor_nudges,               ││
│  │  student_interests, feed_items,               ││
│  │  feed_interactions                            ││
│  └───────────────────────────────────────────────┘│
│                                                    │
│  ┌────────────────────────────────────────────────┐│
│  │  Shared: @edubridge/aapi-models (TS lib)      ││
│  │  ActionType, ActionMap, UserRole, TenantTier, ││
│  │  ResponseWrapper, PageRequest/Response, etc.  ││
│  └────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────┘
```

---

## New Collections Needed

| Collection | Purpose | Phase |
|------------|---------|-------|
| `assignments` | Teacher-created tasks with rubrics, due dates, and submissions | 2.0 |
| `submissions` | Student assignment submissions with status and feedback | 2.0 |
| `learning_events` | Append-only log of all student learning activities | 2.0 |
| `resources` | Curated learning resources with tags and difficulty levels | 2.0 |
| `notifications` | In-app and push notification queue | 2.0 |
| `agent_memory` | Long-term agent memory — student patterns, preferences, insights | 2.5 |
| `study_plans` | Generated study plans per student with schedule + topics | 2.5 |
| `newsletters` | Generated newsletter content per student | 3.5 |
| `feed_collections` | Student-curated saved-item collections | 3.5 |

---

## Milestones & Rough Timeline

| Phase | Target | Key Deliverable |
|-------|--------|-----------------|
| **v2.0** — Foundation | +4 weeks | Assignment system, event logging, notification infra, resource library |
| **v2.5** — Advanced Mentor | +6 weeks | Study plans, health scores, exam prep, enhanced reports |
| **v3.0** — Teacher Agent | +4 weeks | Student briefings, early warnings, feedback assistant |
| **v3.5** — Advanced Feed | +3 weeks | Collections, social discovery, newsletter, interest graph |
| **v4.0+** — Platform Intelligence | Ongoing | Unified memory, admin analytics, integrations, i18n, offline |

> Timelines are relative to the start of each phase and assume a small team (2-3 devs).

---

## Guiding Principles

1. **Help, don't replace** — The mentor guides students toward answers, never hands them solutions.
2. **Privacy by design** — All peer comparisons are anonymized. Students and parents control data sharing. No individual student data is ever exposed to peers.
3. **Teacher in the loop** — The AI augments teachers, it doesn't bypass them. Teachers can review, override, and configure agent behavior for their students.
4. **Progressive disclosure** — Start simple (nudges, basic reports), unlock complexity as the student engages more.
5. **Content safety** — All AI-generated content and external feed items go through age-appropriate content filtering. Admin-approved source whitelists for the feed.
6. **Transparent AI** — Students can see why the mentor made a suggestion ("Based on your last 3 Math grades..."). No black-box recommendations.
