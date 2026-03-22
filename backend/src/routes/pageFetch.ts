import { Router, Request, Response } from 'express';
import { authMiddleware } from '../auth';
import { AppError } from '../shared/errors';
import { wrapPage, wrapPageError } from '../shared/responseBuilder';
import { userService } from '../services/userService';
import { gradeService } from '../services/gradeService';
import { attendanceService } from '../services/attendanceService';
import { goalService } from '../services/goalService';
import { scheduleService } from '../services/scheduleService';
import { bookingService } from '../services/bookingService';
import { announcementService } from '../services/announcementService';
import { activityService } from '../services/activityService';
import { mentorService } from '../services/mentorService';
import { feedService } from '../services/feedService';
import { schoolRepo } from '../repos/schoolRepo';
import { userRepo } from '../repos/userRepo';
import type { PageRequest } from '@edubridge/aapi-models';

const router = Router();

router.post('/page/fetch', authMiddleware, async (req: Request, res: Response) => {
  const body = req.body as Partial<PageRequest> & { uri?: string };
  const uri = body.pageUri ?? body.uri;
  const params = body.params ?? {};
  const user = (req as any).user;

  if (!uri) return res.status(400).json(wrapPageError(400, 'pageUri is required'));

  try {
    const data = await resolvePageData(uri, user, params);
    res.json(wrapPage(uri, data, user));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapPageError(err.statusCode, err.message));
    console.error(`Page fetch error [${uri}]:`, err);
    res.status(500).json(wrapPageError(500, 'Failed to fetch page data'));
  }
});

router.post('/page/fetch/public', async (req: Request, res: Response) => {
  const body = req.body as Partial<PageRequest> & { uri?: string };
  const uri = body.pageUri ?? body.uri;

  if (!uri) return res.status(400).json(wrapPageError(400, 'pageUri is required'));

  try {
    const data = await resolvePublicPageData(uri);
    res.json(wrapPage(uri, data));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapPageError(err.statusCode, err.message));
    console.error(`Public page fetch error [${uri}]:`, err);
    res.status(500).json(wrapPageError(500, 'Failed to fetch page data'));
  }
});

async function resolvePublicPageData(uri: string) {
  switch (uri) {
    case 'schools':
      return { schools: await schoolRepo.findAll() };
    default:
      throw new AppError(404, `Unknown page: ${uri}`);
  }
}

async function resolvePageData(uri: string, user: any, params: Record<string, any>) {
  switch (uri) {
    // ─── Dashboards ───────────────────────────────────────────────────────
    case 'student/dashboard':
      return userService.getStudentDashboard(user);
    case 'teacher/dashboard':
      return userService.getTeacherDashboard(user);
    case 'parent/dashboard':
      return userService.getParentDashboard(user);
    case 'admin/dashboard':
      return userService.getAdminDashboard(user);

    // ─── Student pages ────────────────────────────────────────────────────
    case 'student/grades':
      return gradeService.getStudentGrades(user);
    case 'student/goals':
      return goalService.getStudentGoals(user);
    case 'student/schedule': {
      if (user.role !== 'student') throw new AppError(403, 'Student access only');
      const { slotRepo } = await import('../repos/slotRepo');
      return { slots: await slotRepo.findBySchool(user.school_id) };
    }

    // ─── Teacher pages ────────────────────────────────────────────────────
    case 'teacher/attendance':
      return attendanceService.getAttendancePage(user, params);
    case 'teacher/goals':
      return goalService.getTeacherGoals(user);
    case 'teacher/schedule':
      return scheduleService.getTeacherSchedule(user);

    // ─── Parent pages ─────────────────────────────────────────────────────
    case 'parent/schedule':
      return userService.getParentSchedule(user);
    case 'parent/announcements': {
      if (user.role !== 'parent') throw new AppError(403, 'Parent access only');
      return announcementService.getBySchool(user.school_id);
    }

    // ─── Admin pages ──────────────────────────────────────────────────────
    case 'admin/users': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      return { users: await userRepo.findBySchool(user.school_id) };
    }
    case 'admin/announcements': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      return announcementService.getBySchool(user.school_id);
    }
    case 'admin/activities': {
      if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
      return activityService.getBySchool(user.school_id);
    }

    // ─── Generic data pages ──────────────────────────────────────────────
    case 'grades':
      return gradeService.getGradesByQuery(user, params);
    case 'attendance':
      return attendanceService.getAttendanceByQuery(user, params);
    case 'goals':
      return goalService.getGoalsByQuery(user, params);
    case 'schedule/slots':
      return scheduleService.getSlotsByQuery(user, params);
    case 'bookings':
      return bookingService.getBookingsByQuery(user);
    case 'announcements':
      return announcementService.getBySchool(user.school_id);
    case 'activities':
      return activityService.getBySchool(user.school_id);
    case 'students': {
      if (!['teacher', 'admin'].includes(user.role)) throw new AppError(403, 'Access denied');
      return { students: await userRepo.findStudentsBySchool(user.school_id) };
    }
    case 'teachers':
      return { teachers: await userRepo.findTeachersBySchool(user.school_id) };

    // ─── Mentor pages (tier-gated) ──────────────────────────────────────
    case 'student/mentor/chat':
    case 'student/mentor/chat/messages':
    case 'student/mentor/dashboard':
    case 'teacher/mentor/overview':
    case 'teacher/mentor/student':
    // ─── Feed pages (tier-gated) ────────────────────────────────────────
    case 'student/feed': {
      const school = await schoolRepo.findById(user.school_id);
      switch (uri) {
        case 'student/mentor/chat':
          return mentorService.getChatPage(user, school);
        case 'student/mentor/chat/messages':
          return mentorService.getChatMessages(user, school, params);
        case 'student/mentor/dashboard':
          return mentorService.getStudentDashboard(user, school);
        case 'teacher/mentor/overview':
          return mentorService.getTeacherOverview(user, school);
        case 'teacher/mentor/student':
          return mentorService.getStudentAnalytics(user, school, params);
        case 'student/feed':
          return feedService.getStudentFeed(user, school);
        default:
          throw new AppError(404, `Unknown page: ${uri}`);
      }
    }

    default:
      throw new AppError(404, `Unknown page: ${uri}`);
  }
}

export default router;
