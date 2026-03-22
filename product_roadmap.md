# EduBridge — Product Roadmap

> Building on the existing multi-role school portal (Student, Teacher, Parent, Admin) with **AI-powered mentor agents** and **personalized content feeds** to transform EduBridge from a school management tool into an intelligent learning companion.

---

## Current State (v1 — MVP)

- Authentication & role-based onboarding
- Student: Dashboard, Grades, Schedule, Goals, Settings
- Teacher: Dashboard, Attendance, Goals, Schedule/Availability, Settings
- Parent: Dashboard, Meetings, Announcements, Settings
- Admin: User Management, Announcements, Activities, Settings
- Platform: Theming, multi-tenancy, dual API layer, seed data

---

## Phase 1 — Foundation & Data Layer (v1.1)

> Prerequisite infrastructure for the AI agents.

| Item | Details |
|------|---------|
| **Task / Assignment Model** | Teachers can create assignments with title, description, subject, due date, rubric, attachments, and assigned students/classes. Students can submit work and track status (pending → submitted → reviewed → graded). |
| **Learning Activity Logging** | Track granular student interactions — assignment submissions, grade changes, goal progress updates, attendance streaks, time-on-task estimates. Stored as an append-only event log per student. |
| **Student Interest / Hobby Profile** | Onboarding step + settings page where students select interests, hobbies, career aspirations, and preferred content types (video, article, podcast, interactive). |
| **Notification Infrastructure** | In-app notification system with badge counts, push notification support (Expo Push), and an email digest option. Required for agent-generated alerts and reports. |
| **Resource Library Model** | Curated resource entries (URL, title, description, subject tags, difficulty level, content type). Teachers and admins can add resources; the agent can suggest from this pool + external sources. |

---

## Phase 2 — Student Mentor Agent (v2.0)

> An AI-powered mentor that acts as a personal academic coach for every student.

### 2.1 Core Mentoring Capabilities

| Capability | What It Does |
|------------|--------------|
| **Task Guidance & Help** | When a student is stuck on an assignment, the mentor explains concepts, breaks down the problem, suggests approaches — without giving direct answers. Uses the assignment rubric and subject context. |
| **Regular Check-ins** | Proactive daily/weekly nudges: "How's your Science project going?", "You have 2 assignments due this week — want to plan your time?" Configurable frequency per student. |
| **Progress Evaluation** | Analyzes grade trends, goal completion rates, attendance patterns, and submission timeliness to build a holistic "learning health" score. |
| **Resource Suggestions** | Recommends study materials, videos, practice problems, and reading based on the student's current assignments, weak subjects, and learning style. Draws from the Resource Library + curated external sources. |
| **Study Plan Generation** | Creates personalized weekly study plans based on upcoming deadlines, identified weak areas, and the student's available time. Adjusts dynamically as progress is made. |
| **Motivational Nudges** | Celebrates streaks (attendance, submission, goal progress), sends encouragement during exam periods, and gently flags declining engagement before it becomes a problem. |

### 2.2 Analytical Reports (Student-facing)

| Report | Content |
|--------|---------|
| **Weekly Performance Summary** | Grades received, assignments completed, goals progressed, attendance record, mentor's observations. |
| **Subject Strength Map** | Visual breakdown of performance across subjects — highlights strengths and areas needing attention. |
| **Peer Comparison Insights** | Anonymized, percentile-based comparison — "You're in the top 30% for Math this month" — no individual student data exposed. Shows class averages vs. student's performance. |
| **Goal Progress Report** | Completion rate, time-to-complete trends, suggested next goals based on trajectory. |
| **Monthly Learning Journey** | Narrative summary of the month — improvements, challenges overcome, consistency metrics, and forward-looking recommendations. |

### 2.3 Additional Student-Helping Features

| Feature | Why It Helps |
|---------|--------------|
| **Exam Prep Mode** | Detects upcoming exams from the schedule and switches to focused revision mode — generates practice questions, flashcard sets, and revision timetables. |
| **Weak Topic Drill-Down** | Identifies specific topics (not just subjects) where the student struggles based on grade patterns and generates targeted micro-lessons. |
| **Learning Style Adaptation** | Over time, learns whether the student responds better to visual, textual, or interactive content and adjusts resource suggestions accordingly. |
| **Confidence Tracker** | Before and after self-assessments on assignments — helps the mentor calibrate how the student feels vs. how they perform, surfacing imposter syndrome or overconfidence. |
| **Collaboration Suggestions** | Identifies classmates with complementary strengths and suggests study group formations (opt-in, privacy-respecting). |
| **Career / Interest Mapping** | Connects academic performance and interests to potential career paths and extracurricular opportunities. |
| **Parent Digest Sync** | Sends a summarized, student-approved version of the weekly report to parents — keeping them informed without overwhelming them. |

---

## Phase 3 — Teacher Mentor Agent (v2.5)

> An AI assistant that helps teachers be more effective mentors themselves.

| Capability | What It Does |
|------------|--------------|
| **Class Performance Dashboard** | AI-generated insights across all students — identifies at-risk students, class-wide weak topics, and grade distribution anomalies. |
| **Early Warning System** | Flags students showing declining trends (grades dropping, attendance slipping, goals stalling) before they become critical. Provides suggested intervention actions. |
| **Assignment Analytics** | After grading, shows which questions/sections students struggled with most, average completion time, and common mistakes — helping teachers refine future assignments. |
| **Personalized Student Briefing** | Before parent-teacher meetings or check-ins, generates a concise student briefing: strengths, concerns, recent trajectory, and suggested talking points. |
| **Resource Effectiveness Tracking** | Tracks which recommended resources students actually engage with and correlates with performance improvement — helps teachers curate better material. |
| **Workload Balancer** | Analyzes assignment load across subjects for a class and warns if students are being overloaded in a given week. |
| **Feedback Assistant** | Helps teachers write constructive, personalized feedback on assignments — drafts comments based on the rubric, student history, and common patterns. |

---

## Phase 4 — Interest-Based Feed & Newsletter Agent (v3.0)

> Personalized content discovery that keeps students curious and engaged beyond the classroom.

### 4.1 Hobby / Interest Feed

| Feature | Details |
|---------|---------|
| **Personalized Feed** | A scrollable feed of articles, videos, podcasts, events, and projects tailored to each student's declared interests and browsing behavior. |
| **Interest Graph** | Builds a dynamic interest profile from explicit selections + implicit signals (what they click, save, share). Evolves over time. |
| **Content Sources** | Curated educational content, age-appropriate news, hobbyist communities, local events, competitions, scholarships, and online courses. Admin-approved source whitelist. |
| **Save & Collections** | Students can save items to personal collections, organized by topic. Useful for building a personal knowledge base. |
| **Social Discovery** | "Students like you also enjoyed..." — anonymized, interest-based recommendations that help students discover new hobbies and peer communities. |
| **Content Ratings** | Students can rate content (helpful / not helpful), which improves future recommendations and helps admins curate the source list. |

### 4.2 Personalized Newsletter

| Feature | Details |
|---------|---------|
| **Weekly Digest Email** | Auto-generated newsletter with: top picks from the feed, upcoming events matching interests, new resources in favorite subjects, and a "try something new" wildcard suggestion. |
| **Academic + Interest Blend** | Mixes academic resources (relevant to current coursework) with pure interest content — so the newsletter feels helpful, not just homework. |
| **Student-Controlled Preferences** | Students choose frequency (daily / weekly / monthly), topics to include/exclude, and preferred content types. |
| **Achievement Highlights** | Includes personal wins — "You completed 3 goals this week!" — reinforcing positive behavior alongside content discovery. |

---

## Phase 5 — Platform Intelligence & Ecosystem (v3.5+)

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

---

## Technical Architecture (High-Level)

```
┌──────────────────────────────────────────────────┐
│                   Frontend (Expo)                 │
│  ┌────────────┐ ┌────────────┐ ┌───────────────┐ │
│  │  Mentor UI │ │  Feed UI   │ │  Reports UI   │ │
│  └─────┬──────┘ └─────┬──────┘ └──────┬────────┘ │
│        │              │               │           │
│        └──────────────┴───────────────┘           │
│                       │                           │
└───────────────────────┼───────────────────────────┘
                        │  REST / WebSocket
┌───────────────────────┼───────────────────────────┐
│                  Backend (Express)                 │
│  ┌────────────────────┴─────────────────────────┐ │
│  │              Agent Orchestrator               │ │
│  │  ┌──────────┐ ┌───────────┐ ┌─────────────┐  │ │
│  │  │  Mentor  │ │   Feed    │ │  Analytics   │  │ │
│  │  │  Agent   │ │   Agent   │ │   Engine     │  │ │
│  │  └────┬─────┘ └─────┬─────┘ └──────┬──────┘  │ │
│  │       │             │              │          │ │
│  │       └─────────────┴──────────────┘          │ │
│  │                     │                         │ │
│  │        ┌────────────┴────────────┐            │ │
│  │        │     LLM Provider        │            │ │
│  │        │  (OpenAI / Anthropic /  │            │ │
│  │        │   Gemini — existing)    │            │ │
│  │        └─────────────────────────┘            │ │
│  └───────────────────────────────────────────────┘ │
│                       │                            │
│  ┌────────────────────┴─────────────────────────┐  │
│  │               MongoDB                        │  │
│  │  users, tasks, events_log, interests,        │  │
│  │  resources, agent_memory, feed_items,        │  │
│  │  reports, notifications                      │  │
│  └──────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────┘
```

---

## New Collections (MongoDB)

| Collection | Purpose |
|------------|---------|
| `assignments` | Teacher-created tasks with rubrics, due dates, and submissions |
| `submissions` | Student assignment submissions with status and feedback |
| `learning_events` | Append-only log of all student learning activities |
| `student_interests` | Interest profiles, hobby selections, career aspirations |
| `resources` | Curated learning resources with tags and difficulty levels |
| `agent_conversations` | Mentor chat history per student (context window) |
| `agent_memory` | Long-term agent memory — student patterns, preferences, insights |
| `feed_items` | Content items for the interest feed with metadata |
| `feed_interactions` | Student interactions with feed content (views, saves, ratings) |
| `reports` | Generated analytical reports (weekly, monthly) |
| `notifications` | In-app and push notification queue |
| `newsletters` | Generated newsletter content per student |

---

## Milestones & Rough Timeline

| Phase | Target | Key Deliverable |
|-------|--------|-----------------|
| **v1.1** — Foundation | +4 weeks | Assignment system, event logging, interest profiles, notification infra |
| **v2.0** — Student Mentor | +8 weeks | AI mentor chat, check-ins, progress reports, resource suggestions |
| **v2.5** — Teacher Mentor | +4 weeks | Class insights, early warnings, feedback assistant |
| **v3.0** — Feed & Newsletter | +4 weeks | Personalized feed, weekly digest, interest graph |
| **v3.5+** — Platform Intelligence | Ongoing | Unified memory, admin analytics, integrations, i18n |

> Timelines are relative to the start of each phase and assume a small team (2-3 devs).

---

## Guiding Principles

1. **Help, don't replace** — The mentor guides students toward answers, never hands them solutions.
2. **Privacy by design** — All peer comparisons are anonymized. Students and parents control data sharing. No individual student data is ever exposed to peers.
3. **Teacher in the loop** — The AI augments teachers, it doesn't bypass them. Teachers can review, override, and configure agent behavior for their students.
4. **Progressive disclosure** — Start simple (nudges, basic reports), unlock complexity as the student engages more.
5. **Content safety** — All AI-generated content and external feed items go through age-appropriate content filtering. Admin-approved source whitelists for the feed.
6. **Transparent AI** — Students can see why the mentor made a suggestion ("Based on your last 3 Math grades..."). No black-box recommendations.
