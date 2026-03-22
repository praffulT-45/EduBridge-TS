import { Router, Request, Response } from 'express';
import { authMiddleware } from '../auth';
import { col } from '../db';
import { AppError } from '../utils';
import { listChatSessions, getSessionMessages } from '../mentor/chatEngine';
import { analyzeStudent, analyzeAllStudents } from '../mentor/analyticsEngine';
import { getUnreadNudges } from '../mentor/nudgeEngine';
import { getPersonalizedFeed, getStudentInterests } from '../feed/feedEngine';
import type { ResponseWrapper, PageResponse, PageRequest, SessionResponse } from '@edubridge/aapi-models';

const router = Router();

// ─── TTL presets (ms) ────────────────────────────────────────────────────────

interface TTLConfig { pageTTL: number; hardTTL: number; backTTL: number }

const TTL_DASHBOARD: TTLConfig = { pageTTL: 30_000, hardTTL: 120_000, backTTL: 15_000 };
const TTL_LIST:      TTLConfig = { pageTTL: 60_000, hardTTL: 300_000, backTTL: 30_000 };
const TTL_STATIC:    TTLConfig = { pageTTL: 600_000, hardTTL: 3_600_000, backTTL: 300_000 };

const PAGE_TTLS: Record<string, TTLConfig> = {
  'student/dashboard': TTL_DASHBOARD,
  'teacher/dashboard': TTL_DASHBOARD,
  'parent/dashboard':  TTL_DASHBOARD,
  'admin/dashboard':   TTL_DASHBOARD,
  'student/mentor/dashboard': TTL_DASHBOARD,
  'teacher/mentor/overview':  TTL_DASHBOARD,
  'schools': TTL_STATIC,
};

function ttlFor(uri: string): TTLConfig {
  return PAGE_TTLS[uri] ?? TTL_LIST;
}

// ─── Envelope helpers ────────────────────────────────────────────────────────

function buildSession(user: any): SessionResponse | undefined {
  if (!user) return undefined;
  return {
    userId: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.school_id,
    isLoggedIn: true,
    ts: Date.now(),
  };
}

function wrapPage(uri: string, domainData: Record<string, any>, user?: any): ResponseWrapper<PageResponse> {
  const ttl = ttlFor(uri);
  return {
    RESPONSE: {
      pageMeta: { pageUri: uri },
      pageData: { pageTTL: ttl.pageTTL, hardTTL: ttl.hardTTL, backTTL: ttl.backTTL, ...domainData },
    },
    SESSION: buildSession(user),
    STATUS_CODE: 200,
  };
}

function wrapError(statusCode: number, message: string): ResponseWrapper<PageResponse> {
  return { STATUS_CODE: statusCode, ERROR_MESSAGE: message };
}

// ─── Authenticated page fetch ────────────────────────────────────────────────
router.post('/page/fetch', authMiddleware, async (req: Request, res: Response) => {
  const body = req.body as Partial<PageRequest> & { uri?: string };
  const uri = body.pageUri ?? body.uri;
  const params = body.params ?? {};
  const user = (req as any).user;

  if (!uri) return res.status(400).json(wrapError(400, 'pageUri is required'));

  try {
    const data = await resolvePageData(uri, user, params);
    res.json(wrapPage(uri, data, user));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapError(err.statusCode, err.message));
    console.error(`Page fetch error [${uri}]:`, err);
    res.status(500).json(wrapError(500, 'Failed to fetch page data'));
  }
});

// ─── Public page fetch (no auth) ─────────────────────────────────────────────
router.post('/page/fetch/public', async (req: Request, res: Response) => {
  const body = req.body as Partial<PageRequest> & { uri?: string };
  const uri = body.pageUri ?? body.uri;
  const params = body.params ?? {};

  if (!uri) return res.status(400).json(wrapError(400, 'pageUri is required'));

  try {
    const data = await resolvePublicPageData(uri, params);
    res.json(wrapPage(uri, data));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapError(err.statusCode, err.message));
    console.error(`Public page fetch error [${uri}]:`, err);
    res.status(500).json(wrapError(500, 'Failed to fetch page data'));
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// PAGE RESOLVERS
// ═════════════════════════════════════════════════════════════════════════════

async function resolvePublicPageData(uri: string, _params: Record<string, any>) {
  switch (uri) {
    case 'schools': {
      const schools = await col('schools').find({}).project({ _id: 0 }).toArray();
      return { schools };
    }
    default:
      throw new AppError(404, `Unknown page: ${uri}`);
  }
}

async function resolvePageData(uri: string, user: any, params: Record<string, any>) {
  switch (uri) {

    // ─── Student Pages ─────────────────────────────────────────────────────
    case 'student/dashboard': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');

      const [grades, allAtt, goals, announcements] = await Promise.all([
        col('grades').find({ student_id: user.user_id }).project({ _id: 0 }).toArray(),
        col('attendance').find({ student_id: user.user_id }).project({ _id: 0 }).toArray(),
        col('goals').find({ student_id: user.user_id, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray(),
        col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray(),
      ]);

      const avgGrade = grades.length > 0
        ? grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length
        : 0;
      const presentCount = allAtt.filter(a => a.status === 'present').length;
      const attRate = allAtt.length > 0 ? (presentCount / allAtt.length) * 100 : 0;

      const today_schedule = [
        { time: '08:00', subject: 'Mathematics', room: 'Room 101', teacher: 'Dr. Emily Chen' },
        { time: '09:15', subject: 'Science', room: 'Lab 203', teacher: 'Mr. James Wilson' },
        { time: '10:30', subject: 'English', room: 'Room 105', teacher: 'Ms. Sarah Brown' },
        { time: '12:00', subject: 'Lunch Break', room: 'Cafeteria', teacher: '' },
        { time: '13:00', subject: 'History', room: 'Room 204', teacher: 'Mr. David Lee' },
        { time: '14:15', subject: 'Art', room: 'Art Studio', teacher: 'Ms. Lisa Park' },
      ];

      return {
        stats: {
          average_grade: Math.round(avgGrade * 10) / 10,
          attendance_rate: Math.round(attRate * 10) / 10,
          active_goals: goals.length,
        },
        today_schedule,
        recent_grades: grades.slice(-5).reverse(),
        active_goals: goals,
        recent_announcements: announcements,
      };
    }

    case 'student/grades': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const grades = await col('grades').find({ student_id: user.user_id, school_id: user.school_id }).project({ _id: 0 }).toArray();
      return { grades };
    }

    case 'student/goals': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const goals = await col('goals').find({ student_id: user.user_id, school_id: user.school_id }).project({ _id: 0 }).toArray();
      return { goals };
    }

    case 'student/schedule': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const slots = await col('schedule_slots').find({ school_id: user.school_id }).sort({ date: 1 }).project({ _id: 0 }).toArray();
      return { slots };
    }

    // ─── Teacher Pages ─────────────────────────────────────────────────────
    case 'teacher/dashboard': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');
      const today = new Date().toISOString().split('T')[0];

      const [students, todayAtt, activeGoals, bookings, announcements] = await Promise.all([
        col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray(),
        col('attendance').find({ school_id: user.school_id, date: today }).project({ _id: 0 }).toArray(),
        col('goals').find({ teacher_id: user.user_id, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray(),
        col('bookings').find({ teacher_id: user.user_id, status: { $ne: 'cancelled' } }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray(),
        col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray(),
      ]);

      return {
        stats: {
          total_students: students.length,
          today_attendance_count: todayAtt.filter(a => a.status === 'present').length,
          active_goals: activeGoals.length,
          upcoming_meetings: bookings.length,
        },
        students,
        recent_goals: activeGoals,
        upcoming_bookings: bookings,
        recent_announcements: announcements,
      };
    }

    case 'teacher/attendance': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');
      const today = new Date().toISOString().split('T')[0];
      const date = (params.date as string) || today;

      const [students, attendance] = await Promise.all([
        col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray(),
        col('attendance').find({ school_id: user.school_id, date }).project({ _id: 0 }).toArray(),
      ]);

      return { students, attendance, date };
    }

    case 'teacher/goals': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');

      const [goals, students] = await Promise.all([
        col('goals').find({ teacher_id: user.user_id, school_id: user.school_id }).project({ _id: 0 }).toArray(),
        col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray(),
      ]);

      return { goals, students };
    }

    case 'teacher/schedule': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');

      const [slots, bookings] = await Promise.all([
        col('schedule_slots').find({ teacher_id: user.user_id }).sort({ date: 1 }).project({ _id: 0 }).toArray(),
        col('bookings').find({ teacher_id: user.user_id, status: { $ne: 'cancelled' } }).sort({ date: 1 }).project({ _id: 0 }).toArray(),
      ]);

      return { slots, bookings };
    }

    // ─── Parent Pages ──────────────────────────────────────────────────────
    case 'parent/dashboard': {
      if (user.role !== 'parent') throw new AppError(403, 'Parent access only');

      const children = await col('users').find({ parent_id: user.user_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
      const childSummaries = [];

      for (const child of children) {
        const [grades, att, goals] = await Promise.all([
          col('grades').find({ student_id: child.user_id }).toArray(),
          col('attendance').find({ student_id: child.user_id }).toArray(),
          col('goals').find({ student_id: child.user_id, status: { $ne: 'completed' } }).toArray(),
        ]);

        const avgGrade = grades.length > 0
          ? grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length
          : 0;
        const presentCount = att.filter(a => a.status === 'present').length;
        const attRate = att.length > 0 ? (presentCount / att.length) * 100 : 0;

        childSummaries.push({
          user_id: child.user_id,
          name: child.name,
          avg_grade: Math.round(avgGrade * 10) / 10,
          attendance_rate: Math.round(attRate * 10) / 10,
          active_goals: goals.length,
        });
      }

      const [bookings, announcements] = await Promise.all([
        col('bookings').find({ parent_id: user.user_id, status: { $ne: 'cancelled' } }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray(),
        col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray(),
      ]);

      return { children: childSummaries, upcoming_bookings: bookings, recent_announcements: announcements };
    }

    case 'parent/schedule': {
      if (user.role !== 'parent') throw new AppError(403, 'Parent access only');

      const [children, slots, bookings] = await Promise.all([
        col('users').find({ parent_id: user.user_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray(),
        col('schedule_slots').find({ school_id: user.school_id, is_booked: false }).sort({ date: 1 }).project({ _id: 0 }).toArray(),
        col('bookings').find({ parent_id: user.user_id }).sort({ date: 1 }).project({ _id: 0 }).toArray(),
      ]);

      return { children, slots, bookings };
    }

    case 'parent/announcements': {
      if (user.role !== 'parent') throw new AppError(403, 'Parent access only');
      const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).project({ _id: 0 }).toArray();
      return { announcements };
    }

    // ─── Admin Pages ───────────────────────────────────────────────────────
    case 'admin/dashboard': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      const sid = user.school_id;
      const today = new Date().toISOString().split('T')[0];

      const [totalStudents, totalTeachers, totalParents, todayAtt, announcements, activities] = await Promise.all([
        col('users').countDocuments({ school_id: sid, role: 'student' }),
        col('users').countDocuments({ school_id: sid, role: 'teacher' }),
        col('users').countDocuments({ school_id: sid, role: 'parent' }),
        col('attendance').countDocuments({ school_id: sid, date: today, status: 'present' }),
        col('announcements').find({ school_id: sid }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray(),
        col('activities').find({ school_id: sid }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray(),
      ]);

      return {
        stats: { total_students: totalStudents, total_teachers: totalTeachers, total_parents: totalParents, today_attendance: todayAtt },
        recent_announcements: announcements,
        upcoming_activities: activities,
      };
    }

    case 'admin/users': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      const users = await col('users').find({ school_id: user.school_id }).project({ _id: 0, password_hash: 0 }).toArray();
      return { users };
    }

    case 'admin/announcements': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).project({ _id: 0 }).toArray();
      return { announcements };
    }

    case 'admin/activities': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      const activities = await col('activities').find({ school_id: user.school_id }).sort({ date: 1 }).project({ _id: 0 }).toArray();
      return { activities };
    }

    // ─── Generic data pages ────────────────────────────────────────────────
    case 'grades': {
      const studentId = (params.student_id as string) || (user.role === 'student' ? user.user_id : null);
      const query: any = { school_id: user.school_id };
      if (studentId) query.student_id = studentId;
      const grades = await col('grades').find(query).project({ _id: 0 }).toArray();
      return { grades };
    }

    case 'attendance': {
      const query: any = { school_id: user.school_id };
      if (user.role === 'student') query.student_id = user.user_id;
      if (params.student_id) query.student_id = params.student_id;
      if (params.date) query.date = params.date;
      const records = await col('attendance').find(query).sort({ date: -1 }).project({ _id: 0 }).toArray();
      return { records };
    }

    case 'goals': {
      const query: any = { school_id: user.school_id };
      if (user.role === 'student') query.student_id = user.user_id;
      else if (user.role === 'teacher') query.teacher_id = user.user_id;
      else if (user.role === 'parent') {
        const children = await col('users').find({ parent_id: user.user_id }).project({ user_id: 1 }).toArray();
        query.student_id = { $in: children.map(c => c.user_id) };
      }
      if (params.student_id) query.student_id = params.student_id;
      const goals = await col('goals').find(query).project({ _id: 0 }).toArray();
      return { goals };
    }

    case 'schedule/slots': {
      const query: any = { school_id: user.school_id };
      if (user.role === 'teacher') query.teacher_id = user.user_id;
      if (params.teacher_id) query.teacher_id = params.teacher_id;
      const slots = await col('schedule_slots').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
      return { slots };
    }

    case 'bookings': {
      const query: any = { school_id: user.school_id };
      if (user.role === 'parent') query.parent_id = user.user_id;
      else if (user.role === 'teacher') query.teacher_id = user.user_id;
      const bookings = await col('bookings').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
      return { bookings };
    }

    case 'announcements': {
      const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).project({ _id: 0 }).toArray();
      return { announcements };
    }

    case 'activities': {
      const activities = await col('activities').find({ school_id: user.school_id }).sort({ date: 1 }).project({ _id: 0 }).toArray();
      return { activities };
    }

    case 'students': {
      if (!['teacher', 'admin'].includes(user.role)) throw new AppError(403, 'Access denied');
      const students = await col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
      return { students };
    }

    case 'teachers': {
      const teachers = await col('users').find({ school_id: user.school_id, role: 'teacher' }).project({ _id: 0, password_hash: 0 }).toArray();
      return { teachers };
    }

    // ─── Mentor Pages ───────────────────────────────────────────────────
    case 'student/mentor/chat': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const sessions = await listChatSessions(user.user_id, user.school_id);
      return { sessions };
    }

    case 'student/mentor/chat/messages': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const sessionId = params.session_id;
      if (!sessionId) throw new AppError(400, 'session_id required');
      const messages = await getSessionMessages(sessionId, user.user_id);
      return { messages };
    }

    case 'student/mentor/dashboard': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const [analytics, nudges, latestReport] = await Promise.all([
        analyzeStudent(user.user_id, user.school_id),
        getUnreadNudges(user.user_id, user.school_id),
        col('mentor_reports')
          .find({ student_id: user.user_id, school_id: user.school_id })
          .sort({ generated_at: -1 })
          .limit(1)
          .project({ _id: 0 })
          .toArray()
          .then(r => r[0] || null),
      ]);
      return { analytics, nudges, latest_report: latestReport };
    }

    case 'teacher/mentor/overview': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');
      const allAnalytics = await analyzeAllStudents(user.school_id);
      const summary = {
        total: allAnalytics.length,
        high_risk: allAnalytics.filter(a => a.riskLevel === 'high').length,
        medium_risk: allAnalytics.filter(a => a.riskLevel === 'medium').length,
        low_risk: allAnalytics.filter(a => a.riskLevel === 'low').length,
        avg_grade: allAnalytics.length > 0
          ? Math.round(allAnalytics.reduce((s, a) => s + a.overallAverage, 0) / allAnalytics.length * 10) / 10
          : 0,
        avg_attendance: allAnalytics.length > 0
          ? Math.round(allAnalytics.reduce((s, a) => s + a.attendanceRate, 0) / allAnalytics.length * 10) / 10
          : 0,
      };
      return { students: allAnalytics, summary };
    }

    case 'teacher/mentor/student': {
      if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');
      const targetStudentId = params.student_id;
      if (!targetStudentId) throw new AppError(400, 'student_id required');
      const studentAnalytics = await analyzeStudent(targetStudentId, user.school_id);
      const studentReport = await col('mentor_reports')
        .find({ student_id: targetStudentId, school_id: user.school_id })
        .sort({ generated_at: -1 })
        .limit(1)
        .project({ _id: 0 })
        .toArray()
        .then(r => r[0] || null);
      return { analytics: studentAnalytics, latest_report: studentReport };
    }

    // ─── Feed Pages ─────────────────────────────────────────────────────
    case 'student/feed': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const [feedItems, interests] = await Promise.all([
        getPersonalizedFeed(user.user_id, user.school_id),
        getStudentInterests(user.user_id, user.school_id),
      ]);
      return { items: feedItems, interests };
    }

    default:
      throw new AppError(404, `Unknown page: ${uri}`);
  }
}

export default router;
