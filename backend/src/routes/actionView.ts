import { Router, Request, Response } from 'express';
import { optionalAuthMiddleware } from '../auth';
import { AppError } from '../shared/errors';
import { wrapAction, wrapActionError } from '../shared/responseBuilder';
import { schoolRepo } from '../repos/schoolRepo';
import { authService } from '../services/authService';
import { gradeService } from '../services/gradeService';
import { attendanceService } from '../services/attendanceService';
import { goalService } from '../services/goalService';
import { scheduleService } from '../services/scheduleService';
import { bookingService } from '../services/bookingService';
import { announcementService } from '../services/announcementService';
import { activityService } from '../services/activityService';
import { userService } from '../services/userService';
import { mentorService } from '../services/mentorService';
import { feedService } from '../services/feedService';
import { seedService } from '../services/seedService';
import type { ActionPageRequest, ActionTypeValue } from '@edubridge/aapi-models';

const router = Router();

router.post('/action/view', optionalAuthMiddleware, async (req: Request, res: Response) => {
  const body = req.body as Partial<ActionPageRequest> & { action?: string };
  const action: ActionTypeValue | undefined = body.actionRequestContext?.type ?? (body.action as ActionTypeValue | undefined);
  const data = body.data ?? {};
  const user = (req as any).user;

  if (!action) return res.status(400).json(wrapActionError(400, 'action is required'));

  try {
    const school = user ? await schoolRepo.findById(user.school_id) : null;
    const result = await resolveAction(action, data, user, school);
    res.json(wrapAction(result, user));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapActionError(err.statusCode, err.message));
    console.error(`Action error [${action}]:`, err);
    res.status(500).json(wrapActionError(500, 'Action failed'));
  }
});

async function resolveAction(action: ActionTypeValue, data: any, user: any, school: any) {
  switch (action) {
    // ─── Auth ─────────────────────────────────────────────────────────────
    case 'auth/login':
      return { data: await authService.login(data) };
    case 'auth/register':
      return { data: await authService.register(data) };
    case 'auth/google_callback':
      return { data: await authService.googleCallback(data) };

    // ─── Grades ───────────────────────────────────────────────────────────
    case 'grade/create':
      return { data: await gradeService.create(user, data) };
    case 'grade/update':
      return { data: await gradeService.update(user, data) };
    case 'grade/delete':
      return { data: await gradeService.delete(user, data) };

    // ─── Attendance ───────────────────────────────────────────────────────
    case 'attendance/mark':
      return { data: await attendanceService.mark(user, data) };
    case 'attendance/mark_bulk':
      return { data: await attendanceService.markBulk(user, data) };

    // ─── Goals ────────────────────────────────────────────────────────────
    case 'goal/create':
      return { data: await goalService.create(user, data) };
    case 'goal/update':
      return { data: await goalService.update(user, data) };
    case 'goal/update_progress':
      return { data: await goalService.updateProgress(user, data) };
    case 'goal/delete':
      return { data: await goalService.delete(user, data) };

    // ─── Schedule Slots ───────────────────────────────────────────────────
    case 'slot/create':
      return { data: await scheduleService.createSlot(user, data) };
    case 'slot/update':
      return { data: await scheduleService.updateSlot(user, data) };
    case 'slot/delete':
      return { data: await scheduleService.deleteSlot(user, data) };

    // ─── Bookings ─────────────────────────────────────────────────────────
    case 'booking/create':
      return { data: await bookingService.create(user, data) };
    case 'booking/cancel':
      return { data: await bookingService.cancel(user, data) };

    // ─── Announcements ────────────────────────────────────────────────────
    case 'announcement/create':
      return { data: await announcementService.create(user, data) };
    case 'announcement/update':
      return { data: await announcementService.update(user, data) };
    case 'announcement/delete':
      return { data: await announcementService.delete(user, data) };

    // ─── Activities ───────────────────────────────────────────────────────
    case 'activity/create':
      return { data: await activityService.create(user, data) };
    case 'activity/update':
      return { data: await activityService.update(user, data) };
    case 'activity/delete':
      return { data: await activityService.delete(user, data) };
    case 'activity/rsvp':
      return { data: await activityService.rsvp(user, data) };

    // ─── User Management ──────────────────────────────────────────────────
    case 'user/create':
      return { data: await userService.create(user, data) };
    case 'user/update':
      return { data: await userService.update(user, data) };
    case 'user/delete':
      return { data: await userService.delete(user, data) };

    // ─── Mentor Chat ──────────────────────────────────────────────────────
    case 'mentor/chat/new_session':
      return { data: await mentorService.newSession(user, school, data) };
    case 'mentor/chat/send':
      return { data: await mentorService.sendChatMessage(user, school, data) };

    // ─── Mentor Reports & Nudges ──────────────────────────────────────────
    case 'mentor/report/generate':
      return { data: await mentorService.generateReport(user, school, data) };
    case 'mentor/nudge/read':
      return { data: await mentorService.markNudgeRead(user, school, data) };
    case 'mentor/nudge/generate':
      return { data: await mentorService.generateNudges(user, school) };

    // ─── Feed ─────────────────────────────────────────────────────────────
    case 'student/interests/update':
      return { data: await feedService.updateInterests(user, data) };
    case 'feed/interact':
      return { data: await feedService.interact(user, data) };
    case 'feed/generate':
      return { data: await feedService.generate(user, school, data) };

    // ─── Data Management ──────────────────────────────────────────────────
    case 'data/seed':
      return { data: await seedService.seed(user) };
    case 'data/reset':
      return { data: await seedService.reset(user) };

    default:
      throw new AppError(404, `Unknown action: ${action}`);
  }
}

export default router;
