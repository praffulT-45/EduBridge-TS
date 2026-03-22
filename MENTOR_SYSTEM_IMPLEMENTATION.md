# Mentor Agent System — Implementation Details

**Implementation Date:** March 22, 2026
**Project:** EduBridge-TS
**Scope:** AI Mentor Agent, Analytics & Reports, Interest-Based Feed

---

## 1. Architecture Summary

The system follows a layered architecture:

```
Frontend (Expo/RN)  →  Consolidated API (page/fetch, action/view)  →  Domain Engines  →  LLM Provider Layer  →  MongoDB
```

- **LLM calls** are abstracted behind a provider-agnostic interface (`LLMProvider`) so the system works with OpenAI, Anthropic, or Gemini by changing one env var.
- **All new routes** use the existing consolidated API pattern (`POST /api/page/fetch` for reads, `POST /api/action/view` for mutations) — no new REST endpoints were added.
- **Frontend screens** use `usePageFetch` and `useApiCall` hooks from `AAPI.ts`, with the auth token properly synced via `aapi.setToken()` in `AuthContext`.

---

## 2. New MongoDB Collections (7)

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| `mentor_chat_sessions` | Chat session metadata | `session_id`, `student_id`, `school_id`, `title`, `created_at`, `last_message_at` |
| `mentor_chat_messages` | Individual messages | `message_id`, `session_id`, `student_id`, `school_id`, `role` (user/assistant), `content`, `metadata`, `created_at` |
| `mentor_reports` | Generated academic reports | `report_id`, `student_id`, `school_id`, `report_type` (weekly/monthly/on_demand), `generated_at`, `data` (structured JSON), `summary` (LLM text) |
| `mentor_nudges` | Contextual notifications | `nudge_id`, `student_id`, `school_id`, `type` (progress_check/goal_reminder/attendance_alert/encouragement), `content`, `is_read`, `created_at` |
| `student_interests` | Student hobby/interest tags | `student_id`, `school_id`, `interests[]`, `updated_at` |
| `feed_items` | Content feed items | `item_id`, `school_id`, `title`, `description`, `url`, `image_url`, `category`, `tags[]`, `source` (ai_generated/admin_curated), `created_at` |
| `feed_interactions` | Student feed interactions | `student_id`, `item_id`, `action` (viewed/liked/saved/dismissed), `created_at` |

All collections are included in seed and reset operations (both legacy and consolidated).

---

## 3. New Backend Files (16)

### LLM Layer (`backend/src/llm/`)

| File | Lines | Exports | Approach |
|------|-------|---------|----------|
| `provider.ts` | 55 | `LLMProvider` interface, `LLMMessage`, `LLMOptions`, `getProvider()`, `resetProvider()` | Singleton factory pattern. Reads `LLM_PROVIDER` env var, lazily instantiates the correct adapter. Supports `complete()` (non-streaming) and `stream()` (AsyncGenerator). |
| `providers/openai.ts` | 88 | `OpenAIProvider` | Uses native `fetch` against `https://api.openai.com/v1/chat/completions`. Streaming uses SSE parsing with `data: [DONE]` sentinel. Default model: `gpt-4o-mini`. |
| `providers/anthropic.ts` | 109 | `AnthropicProvider` | Formats system messages separately (Anthropic API requirement). Uses `x-api-key` header, `anthropic-version: 2023-06-01`. Streaming parses `content_block_delta` events. Default model: `claude-3-5-haiku-latest`. |
| `providers/gemini.ts` | 114 | `GeminiProvider` | Uses `systemInstruction` for system messages, maps `assistant` → `model` role. Streaming uses `streamGenerateContent?alt=sse`. Default model: `gemini-2.0-flash`. |
| `prompts/mentor.ts` | 138 | `buildMentorSystemPrompt()`, `buildReportPrompt()`, `buildFeedGenerationPrompt()` | Template functions with slot injection. Mentor prompt includes student name, grades (per-subject), goals (with overdue detection), attendance rate, strengths/weaknesses, and school announcements. |

### Mentor Engine (`backend/src/mentor/`)

| File | Lines | Exports | Approach |
|------|-------|---------|----------|
| `contextBuilder.ts` | 69 | `StudentContext`, `buildStudentContext()`, `buildChatMessages()` | Loads grades, goals, attendance, announcements from MongoDB in parallel. Assembles a system prompt + last 20 chat messages + the new user message into an `LLMMessage[]` array. |
| `chatEngine.ts` | 85 | `createChatSession()`, `listChatSessions()`, `getSessionMessages()`, `sendMessage()` | `sendMessage()` saves user message → builds context → calls `provider.complete()` → saves assistant message → auto-titles session from first message. |
| `analyticsEngine.ts` | 141 | `GradeTrend`, `StudentAnalytics`, `analyzeStudent()`, `analyzeAllStudents()` | Computes per-subject grade trends (improving/declining/stable using half-split comparison), peer percentile (compares student avg against all school peers), risk level (derived from attendance < 75%, overdue goals, declining trends, avg < 60%). |
| `reportGenerator.ts` | 78 | `generateReport()` | Calls `analyzeStudent()` for structured data, then `provider.complete()` with `buildReportPrompt()` to generate narrative. Falls back to `buildFallbackSummary()` if LLM call fails. Stores both structured `data` and LLM `summary`. |
| `nudgeEngine.ts` | 108 | `NudgeType`, `generateNudgesForStudent()`, `getUnreadNudges()`, `markNudgeRead()` | Rule-based triggers: overdue goals, stalled goals (< 50% with < 7 days left), low attendance (< 80%), high recent grades (encouragement). 24-hour dedup per nudge type to prevent spam. |

### Feed System (`backend/src/feed/`)

| File | Lines | Exports | Approach |
|------|-------|---------|----------|
| `feedEngine.ts` | 95 | `getStudentInterests()`, `updateStudentInterests()`, `getPersonalizedFeed()`, `recordFeedInteraction()` | Personalization: queries items matching student interest tags first, fills remaining from general items, excludes dismissed items, attaches interaction status (liked/saved) per item. |
| `feedGenerator.ts` | 81 | `generateFeedItems()` | Calls LLM with `buildFeedGenerationPrompt()` to generate 5 content items per run. Parses JSON response, validates structure, inserts into `feed_items`. Falls back to empty array on parse failure. |

### Scheduler (`backend/src/scheduler.ts`)

| Lines | Exports | Approach |
|-------|---------|----------|
| 92 | `startScheduler()`, `stopScheduler()` | Uses `setInterval` (no external dependency). Daily nudge generation for all students, weekly report generation, bi-daily feed refresh per school. Runs initial nudge scan 5 seconds after startup. |

---

## 4. New API Routes (13)

### Page Fetch URIs (6 new)

| URI | Role | Returns |
|-----|------|---------|
| `student/mentor/chat` | student | `{ sessions }` — list of chat sessions |
| `student/mentor/chat/messages` | student | `{ messages }` — messages for a session (param: `session_id`) |
| `student/mentor/dashboard` | student | `{ analytics, nudges, latest_report }` — full mentor dashboard data |
| `teacher/mentor/overview` | teacher | `{ students, summary }` — all students' analytics with risk counts |
| `teacher/mentor/student` | teacher | `{ analytics, latest_report }` — single student detail (param: `student_id`) |
| `student/feed` | student | `{ items, interests }` — personalized feed + current interests |

### Action/View Actions (8 new)

| Action | Role | Purpose |
|--------|------|---------|
| `mentor/chat/new_session` | student | Create new chat session |
| `mentor/chat/send` | student | Send message, receive LLM reply |
| `mentor/report/generate` | student, teacher | Generate on-demand academic report |
| `mentor/nudge/read` | student | Mark a nudge as read |
| `mentor/nudge/generate` | student | Trigger nudge generation for self |
| `student/interests/update` | student | Update interest tags |
| `feed/interact` | student | Record like/save/dismiss on feed item |
| `feed/generate` | admin | Trigger LLM to generate new feed content |

---

## 5. New Frontend Screens (3)

### `frontend/app/(student)/mentor.tsx` (423 lines)

Three sub-views managed by local state (`ViewMode`):

1. **DashboardView** — Performance stats (avg grade, attendance, percentile), subject trend badges (improving/declining/stable), risk alerts, nudge notification cards (dismissible), latest report preview, "Generate Fresh Report" button.
2. **ChatListView** — Session list sorted by `last_message_at`, "New Chat" creation, empty state with CTA.
3. **ChatView** — Message bubbles (user=brand color, assistant=surface), TextInput with send button, typing indicator during LLM response, keyboard-avoiding layout.

### `frontend/app/(student)/feed.tsx` (224 lines)

- Interest picker modal (20 tag options) shown on first visit or via header button.
- Card-based feed with category icons (hobby/academic/skill/project/inspiration), AI badge for generated content, tag chips, like/save/dismiss/open actions.
- Personalized by student interests; dismissed items filtered out on refetch.

### `frontend/app/(teacher)/mentor.tsx` (309 lines)

Two sub-views:

1. **OverviewView** — Summary cards (total students, avg grade, high risk count), risk-level filter chips (all/high/medium/low), student list with colored risk dots, meta stats per student.
2. **StudentDetailView** — Full analytics display (grades, attendance, percentile), goal stats (completed/active/overdue), subject trends, strengths/weaknesses, latest report, "Generate Report" button.

---

## 6. Modified Files (8)

| File | Changes |
|------|---------|
| `backend/src/config.ts` | Added `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL` env vars |
| `backend/src/server.ts` | Imported/called `startScheduler()` on startup; extended seed/reset collection lists with 7 new collections; added seed data for `student_interests` (3 students) and `feed_items` (5 items) |
| `backend/src/routes/pageFetch.ts` | Added imports from mentor/feed engines; 6 new cases in `resolvePageData` switch |
| `backend/src/routes/actionView.ts` | Added imports from mentor/feed engines; 8 new cases in `resolveAction` switch; extended seed/reset collection lists; added seed data |
| `backend/src/routes/userState.ts` | Extended student badges with `unread_nudges` and `chat_sessions` counts (parallel queries) |
| `frontend/utils/AAPI.ts` | Added 6 new `PageURI` constants and 8 new `Action` constants |
| `frontend/contexts/AuthContext.tsx` | Imported `aapi` singleton; added `aapi.setToken()` calls in `loadStored()`, `saveAuth()`, and `logout()` |
| `frontend/app/(student)/_layout.tsx` | Replaced Schedule/Goals tabs with Mentor (Brain icon) and Discover (Rss icon); Schedule/Goals moved to `href: null` (hidden but accessible) |
| `frontend/app/(teacher)/_layout.tsx` | Replaced Goals tab with Mentor (Brain icon); Goals moved to `href: null` |

---

## 7. Key Design Decisions

### LLM Provider Abstraction
- **Why:** The plan called for a pluggable, provider-agnostic interface. All three providers (OpenAI, Anthropic, Gemini) use native `fetch` — no SDK dependencies added. This keeps the dependency footprint minimal and avoids SDK version lock-in.
- **Streaming:** Each provider implements an `AsyncGenerator<string>` for streaming, though the current chat endpoint uses `complete()` (non-streaming) for simplicity. Streaming can be enabled by switching to SSE on the Express side.

### Analytics Risk Scoring
- **Algorithm:** Risk level is computed from a count of risk factors:
  - Attendance < 75% → risk factor
  - Any overdue goals → risk factor
  - Any subject with declining trend → risk factor
  - Overall average < 60% → risk factor
  - 0 factors = low, 1-2 = medium, 3+ = high
- **Peer percentile:** Computed as the percentage of school peers with a lower overall average. Simple but effective for the MVP.

### Nudge Deduplication
- **24-hour window:** Before inserting nudges, the engine checks if the same `type` was already created in the last 24 hours for the same student. This prevents notification fatigue.

### Feed Personalization
- **Two-pass query:** First fetches items matching student interest tags, then backfills with general items if the interest-matched set is too small. Dismissed items are excluded entirely.

### Scheduler
- **`setInterval` over `node-cron`:** Avoids adding a dependency. The plan mentioned `node-cron`, but `setInterval` achieves the same result for three recurring jobs without any package install.

### Tab Layout Changes
- **Student:** Schedule and Goals tabs are hidden (`href: null`) but routes still exist — they remain navigable via deep links or programmatic navigation. Mentor and Discover take their tab bar slots.
- **Teacher:** Goals is hidden, Mentor takes its slot.

### Auth Token Sync
- **Critical fix:** `aapi.setToken()` is now called in three places: session restore from AsyncStorage, successful login/register, and logout. This ensures all `usePageFetch`/`useApiCall` hooks have a valid Bearer token.

---

## 8. Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `LLM_PROVIDER` | `openai` | LLM provider: `openai`, `anthropic`, or `gemini` |
| `LLM_API_KEY` | (empty) | API key for the chosen provider |
| `LLM_MODEL` | (per provider) | Override model name; defaults: `gpt-4o-mini`, `claude-3-5-haiku-latest`, `gemini-2.0-flash` |

---

## 9. Seed Data Added

### `student_interests` (3 records)
- Alex Johnson: coding, mathematics, robotics, gaming
- Maya Patel: reading, art, writing, music
- Noah Williams: sports, science, photography

### `feed_items` (5 records)
- "Build Your First Robot with Arduino" (project, tags: robotics/coding/science)
- "The Math Behind Music: Exploring Patterns" (academic, tags: mathematics/music/science)
- "Creative Writing Workshop: Short Story Masterclass" (skill, tags: writing/reading/art)
- "Physics of Sports: Why Curved Balls Curve" (hobby, tags: sports/science/physics)
- "Learn Python: 30-Day Challenge for Students" (skill, tags: coding/mathematics/science)

---

## 10. File Tree (New Files Only)

```
backend/src/
├── config.ts                          (modified)
├── scheduler.ts                       (new, 92 lines)
├── server.ts                          (modified)
├── llm/
│   ├── provider.ts                    (new, 55 lines)
│   ├── providers/
│   │   ├── openai.ts                  (new, 88 lines)
│   │   ├── anthropic.ts              (new, 109 lines)
│   │   └── gemini.ts                  (new, 114 lines)
│   └── prompts/
│       └── mentor.ts                  (new, 138 lines)
├── mentor/
│   ├── chatEngine.ts                  (new, 85 lines)
│   ├── contextBuilder.ts             (new, 69 lines)
│   ├── analyticsEngine.ts            (new, 141 lines)
│   ├── reportGenerator.ts            (new, 78 lines)
│   └── nudgeEngine.ts                (new, 108 lines)
├── feed/
│   ├── feedEngine.ts                  (new, 95 lines)
│   └── feedGenerator.ts              (new, 81 lines)
└── routes/
    ├── pageFetch.ts                   (modified)
    ├── actionView.ts                  (modified)
    └── userState.ts                   (modified)

frontend/
├── contexts/
│   └── AuthContext.tsx                (modified)
├── utils/
│   └── AAPI.ts                       (modified)
└── app/
    ├── (student)/
    │   ├── _layout.tsx               (modified)
    │   ├── mentor.tsx                 (new, 423 lines)
    │   └── feed.tsx                   (new, 224 lines)
    └── (teacher)/
        ├── _layout.tsx               (modified)
        └── mentor.tsx                 (new, 309 lines)
```

**Total new code:** ~2,640 lines across 16 new files
**Total modified files:** 8 existing files
