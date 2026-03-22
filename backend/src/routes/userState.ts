import { Router, Request, Response } from 'express';
import { authMiddleware } from '../auth';
import { col } from '../db';
import { clean } from '../utils';

const router = Router();

/**
 * Returns the current user's session state: user profile, school info, and role-specific metadata.
 * Called on app launch to restore/validate the session.
 */
router.post('/user/state', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;

  try {
    const school = await col('schools').findOne({ school_id: user.school_id });
    const { _id, password_hash, ...userData } = user;

    const state: any = {
      user: userData,
      school: clean(school),
      authenticated: true,
    };

    // Role-specific summary counts for app chrome (badges, indicators)
    switch (user.role) {
      case 'student': {
        const [activeGoals, unreadAnn, unreadNudges, chatSessions] = await Promise.all([
          col('goals').countDocuments({ student_id: user.user_id, status: { $ne: 'completed' } }),
          col('announcements').countDocuments({ school_id: user.school_id }),
          col('mentor_nudges').countDocuments({ student_id: user.user_id, is_read: false }),
          col('mentor_chat_sessions').countDocuments({ student_id: user.user_id }),
        ]);
        state.badges = { active_goals: activeGoals, announcements: unreadAnn, unread_nudges: unreadNudges, chat_sessions: chatSessions };
        break;
      }
      case 'teacher': {
        const today = new Date().toISOString().split('T')[0];
        const pendingAtt = await col('users').countDocuments({ school_id: user.school_id, role: 'student' });
        const markedAtt = await col('attendance').countDocuments({ school_id: user.school_id, date: today });
        const upcomingBookings = await col('bookings').countDocuments({ teacher_id: user.user_id, status: 'confirmed' });
        state.badges = {
          attendance_pending: Math.max(0, pendingAtt - markedAtt),
          upcoming_meetings: upcomingBookings,
        };
        break;
      }
      case 'parent': {
        const children = await col('users').countDocuments({ parent_id: user.user_id, role: 'student' });
        const upcomingBookings = await col('bookings').countDocuments({ parent_id: user.user_id, status: 'confirmed' });
        state.badges = { children, upcoming_meetings: upcomingBookings };
        break;
      }
      case 'admin': {
        const totalUsers = await col('users').countDocuments({ school_id: user.school_id });
        const upcomingActivities = await col('activities').countDocuments({ school_id: user.school_id });
        state.badges = { total_users: totalUsers, upcoming_activities: upcomingActivities };
        break;
      }
    }

    res.json(state);
  } catch (err) {
    console.error('User state error:', err);
    res.status(500).json({ detail: 'Failed to fetch user state' });
  }
});

export default router;
