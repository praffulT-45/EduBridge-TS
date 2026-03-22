import { Router, Request, Response } from 'express';
import { authMiddleware } from '../auth';
import { col } from '../db';
import { clean, getTierFeatures } from '../utils';
import type { ResponseWrapper, UserStateApiResponse, UserStateRequest, SessionResponse } from '@edubridge/aapi-models';

const router = Router();

function buildSession(user: any): SessionResponse {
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

router.post('/user/state', authMiddleware, async (req: Request, res: Response) => {
  const _body = req.body as UserStateRequest;
  const user = (req as any).user;

  try {
    const school = await col('schools').findOne({ school_id: user.school_id });
    const { _id, password_hash, ...userData } = user;

    const badges: Record<string, number> = {};

    switch (user.role) {
      case 'student': {
        const [activeGoals, unreadAnn, unreadNudges, chatSessions] = await Promise.all([
          col('goals').countDocuments({ student_id: user.user_id, status: { $ne: 'completed' } }),
          col('announcements').countDocuments({ school_id: user.school_id }),
          col('mentor_nudges').countDocuments({ student_id: user.user_id, is_read: false }),
          col('mentor_chat_sessions').countDocuments({ student_id: user.user_id }),
        ]);
        Object.assign(badges, { active_goals: activeGoals, announcements: unreadAnn, unread_nudges: unreadNudges, chat_sessions: chatSessions });
        break;
      }
      case 'teacher': {
        const today = new Date().toISOString().split('T')[0];
        const pendingAtt = await col('users').countDocuments({ school_id: user.school_id, role: 'student' });
        const markedAtt = await col('attendance').countDocuments({ school_id: user.school_id, date: today });
        const upcomingBookings = await col('bookings').countDocuments({ teacher_id: user.user_id, status: 'confirmed' });
        Object.assign(badges, { attendance_pending: Math.max(0, pendingAtt - markedAtt), upcoming_meetings: upcomingBookings });
        break;
      }
      case 'parent': {
        const children = await col('users').countDocuments({ parent_id: user.user_id, role: 'student' });
        const upcomingBookings = await col('bookings').countDocuments({ parent_id: user.user_id, status: 'confirmed' });
        Object.assign(badges, { children, upcoming_meetings: upcomingBookings });
        break;
      }
      case 'admin': {
        const totalUsers = await col('users').countDocuments({ school_id: user.school_id });
        const upcomingActivities = await col('activities').countDocuments({ school_id: user.school_id });
        Object.assign(badges, { total_users: totalUsers, upcoming_activities: upcomingActivities });
        break;
      }
    }

    const cleanedSchool = clean(school) as any;
    const tierFeatures = getTierFeatures(school);

    const response: UserStateApiResponse = {
      user: userData,
      school: cleanedSchool,
      badges,
      meta: {
        authenticated: true,
        tierFeatures,
      },
      ttl: 60_000,
    };

    const wrapper: ResponseWrapper<UserStateApiResponse> = {
      RESPONSE: response,
      SESSION: buildSession(user),
      STATUS_CODE: 200,
    };

    res.json(wrapper);
  } catch (err) {
    console.error('User state error:', err);
    const errorWrapper: ResponseWrapper<UserStateApiResponse> = {
      STATUS_CODE: 500,
      ERROR_MESSAGE: 'Failed to fetch user state',
    };
    res.status(500).json(errorWrapper);
  }
});

export default router;
