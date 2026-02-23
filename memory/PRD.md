# EduBridge — Multi-Tenant Educational App PRD

## Problem Statement
Generate a complete MVP for a multi-tenant, white-labeled educational mobile app designed to bridge the communication and academic tracking gap between Students, Parents, Teachers, and School Management.

## Architecture

### Backend (FastAPI + MongoDB)
- Multi-tenant: each school = tenant with `school_id` scoping all data
- JWT authentication (email/password) + Google OAuth (Emergent-managed)
- Collections: schools, users, grades, attendance, goals, schedule_entries, schedule_slots, bookings, announcements, activities, activity_rsvps

### Frontend (Expo React Native)
- Expo Router file-based navigation
- ThemeContext: light/dark mode + injectable brand colors per school
- AuthContext: JWT token in AsyncStorage, role-based routing
- Role-based tab navigation (student, parent, teacher, admin)

## User Personas
- **Students** (Alex Johnson, Maya Patel): View grades, attendance, schedule, goals
- **Parents** (Robert Johnson): View child performance, book teacher meetings, see announcements
- **Teachers** (Dr. Emily Chen, Mr. James Wilson): Mark attendance, assign goals, manage availability
- **Admins** (Sarah Anderson): Create announcements, manage activities

## Core Requirements (Static)
1. Multi-tenant architecture (schools as tenants)
2. Role-based auth (student, parent, teacher, admin)
3. Academic tracking (grades + visual charts)
4. Attendance tracking (student/parent view + teacher marking)
5. Personal Goals Engine (teacher assigns, student tracks progress)
6. Smart Scheduling (teacher opens slots, parent books 1:1 meetings)
7. Announcements feed (admin creates, all roles view)
8. Activities with RSVP (admin creates, students RSVP)
9. Theme system (light/dark + injectable brand colors)
10. Demo data seeding

## What's Been Implemented (Feb 2026)

### Backend (server.py)
- ✅ POST /api/auth/login — JWT login
- ✅ POST /api/auth/register — Register with role + school selection
- ✅ POST /api/auth/google/callback — Google OAuth session processing
- ✅ GET /api/auth/me — Get current user
- ✅ GET /api/schools — List schools for tenant selection
- ✅ GET /api/dashboard/{role} — Role-specific aggregated dashboards
- ✅ GET/POST /api/grades — Grade tracking
- ✅ GET/POST /api/attendance — Attendance records + marking
- ✅ GET/POST/PUT /api/goals — Goals engine
- ✅ GET/POST /api/schedule/slots — Teacher availability
- ✅ GET/POST/PUT /api/bookings — Parent 1:1 meeting booking
- ✅ GET/POST/DELETE /api/announcements — School-wide announcements
- ✅ GET/POST /api/activities + /rsvp — School activities with RSVP
- ✅ POST /api/seed — Demo data seeding (2 schools, 9 users)
- ✅ POST /api/seed/reset — Clear all data

### Frontend
- ✅ ThemeContext: Light/Dark mode + 6 brand color presets
- ✅ AuthContext: JWT in AsyncStorage, Google OAuth, logout
- ✅ Login screen: Email/password + Google button + quick demo access
- ✅ Register screen: Role + school selection dropdowns
- ✅ Google callback screen: Handles OAuth session
- ✅ Student tabs: Dashboard, Grades, Schedule, Goals, Settings
- ✅ Parent tabs: Overview, Meetings, Updates, Settings
- ✅ Teacher tabs: Dashboard, Attendance, Goals, Schedule, Settings
- ✅ Admin tabs: Dashboard, Announcements, Activities, Settings
- ✅ All settings screens: theme toggle, brand color switcher, logout

## Demo Accounts (all password: pass123)
- Riverside Academy (Indigo #4F46E5):
  - alex@riverside.edu (student)
  - robert@riverside.edu (parent)
  - emily@riverside.edu (teacher)
  - sarah@riverside.edu (admin)
- Greenwood High (Emerald #059669):
  - lucas@greenwood.edu (student)
  - laura@greenwood.edu (teacher)
  - daniel@greenwood.edu (admin)

## Prioritized Backlog

### P0 (Complete)
- [x] Multi-tenant auth + role routing
- [x] All 4 role dashboards
- [x] Grades + attendance tracking
- [x] Goals engine
- [x] Scheduling + booking
- [x] Announcements + activities

### P1 (Next Phase)
- [ ] Push notifications for announcements
- [ ] School admin branding editor (upload logo, set custom colors)
- [ ] Attendance history chart (calendar heatmap)
- [ ] AI-powered goal recommendations
- [ ] In-app messaging (parent ↔ teacher)

### P2 (Future)
- [ ] Report card generation (PDF export)
- [ ] Homework tracker
- [ ] Fee payment integration (Stripe)
- [ ] School event calendar (iCal export)
- [ ] Multi-language support
- [ ] Student leaderboards / badges

## Next Tasks
1. Test all 4 role flows end-to-end
2. Add push notifications
3. Implement AI features (goal recommendations, performance insights)
4. Add school branding editor for admin
5. Add attendance calendar heatmap visualization
