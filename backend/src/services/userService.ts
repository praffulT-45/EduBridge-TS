import { userRepo } from '../repos/userRepo';
import { schoolRepo } from '../repos/schoolRepo';
import { goalRepo } from '../repos/goalRepo';
import { announcementRepo } from '../repos/announcementRepo';
import { mentorRepo } from '../repos/mentorRepo';
import { attendanceRepo } from '../repos/attendanceRepo';
import { bookingRepo } from '../repos/bookingRepo';
import { activityRepo } from '../repos/activityRepo';
import { gradeRepo } from '../repos/gradeRepo';
import { hashPassword } from '../auth';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole, getTierFeatures, requireTenantCapacity } from '../shared/guards';
import type { AuthUser } from '../shared/types';
import type { UserStateApiResponse } from '@edubridge/aapi-models';

export const userService = {
  // ─── Admin user CRUD ──────────────────────────────────────────────────
  async create(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { email, password, name, role, subject, parent_id } = data;
    if (!email || !password || !name || !role) throw new AppError(400, 'email, password, name, role required');

    const existing = await userRepo.findByEmail(email);
    if (existing) throw new AppError(400, 'Email already registered');

    if (role === 'student' || role === 'teacher') {
      const school = await schoolRepo.findById(user.school_id);
      const limitKey = role === 'student' ? 'maxStudents' as const : 'maxTeachers' as const;
      const currentCount = await userRepo.countByRole(user.school_id, role);
      requireTenantCapacity(school, currentCount, limitKey);
    }

    const userId = `user_${shortId()}`;
    const userDoc = {
      user_id: userId,
      email: email.toLowerCase(),
      name,
      role,
      school_id: user.school_id,
      subject: subject || null,
      parent_id: parent_id || null,
      password_hash: hashPassword(password),
      picture: null,
      created_at: new Date(),
    };
    await userRepo.insertOne(userDoc);
    const { _id, password_hash: _ph, ...result } = userDoc as any;
    return result;
  },

  async update(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { user_id: targetId, ...fields } = data;
    if (!targetId) throw new AppError(400, 'user_id required');

    const update: any = {};
    for (const key of ['name', 'email', 'role', 'subject', 'parent_id']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await userRepo.updateOne(targetId, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'User not found');
    return { message: 'User updated' };
  },

  async delete(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { user_id: targetId } = data;
    if (!targetId) throw new AppError(400, 'user_id required');
    if (targetId === user.user_id) throw new AppError(400, 'Cannot delete yourself');

    const result = await userRepo.deleteOne(targetId, user.school_id);
    if (result.deletedCount === 0) throw new AppError(404, 'User not found');
    return { message: 'User deleted' };
  },

  // ─── User State ───────────────────────────────────────────────────────
  async getState(user: AuthUser): Promise<UserStateApiResponse> {
    const school = await schoolRepo.findById(user.school_id);
    const { _id, password_hash, ...userData } = user as any;

    const badges: Record<string, number> = {};

    switch (user.role) {
      case 'student': {
        const [activeGoals, unreadAnn, unreadNudges, chatSessions] = await Promise.all([
          goalRepo.countActive(user.user_id, user.school_id),
          announcementRepo.countBySchool(user.school_id),
          mentorRepo.countUnreadNudges(user.user_id),
          mentorRepo.countSessions(user.user_id),
        ]);
        Object.assign(badges, { active_goals: activeGoals, announcements: unreadAnn, unread_nudges: unreadNudges, chat_sessions: chatSessions });
        break;
      }
      case 'teacher': {
        const today = new Date().toISOString().split('T')[0];
        const pendingAtt = await userRepo.countByRole(user.school_id, 'student');
        const markedAtt = await attendanceRepo.countBySchoolDate(user.school_id, today);
        const upcomingBookings = await bookingRepo.countActiveByTeacher(user.user_id);
        Object.assign(badges, { attendance_pending: Math.max(0, pendingAtt - markedAtt), upcoming_meetings: upcomingBookings });
        break;
      }
      case 'parent': {
        const children = await userRepo.countByRole(user.school_id, 'student'); // children linked to parent
        const childCount = (await userRepo.findChildIdsOf(user.user_id)).length;
        const upcomingBookings = await bookingRepo.countActiveByParent(user.user_id);
        Object.assign(badges, { children: childCount, upcoming_meetings: upcomingBookings });
        break;
      }
      case 'admin': {
        const totalUsers = await userRepo.countBySchool(user.school_id);
        const upcomingActivities = await activityRepo.countBySchool(user.school_id);
        Object.assign(badges, { total_users: totalUsers, upcoming_activities: upcomingActivities });
        break;
      }
    }

    const cleanedSchool = clean(school) as any;
    const tierFeatures = getTierFeatures(school);

    return {
      user: userData,
      school: cleanedSchool,
      badges,
      meta: { authenticated: true, tierFeatures },
      ttl: 60_000,
    };
  },

  // ─── Page data ────────────────────────────────────────────────────────
  async getStudentDashboard(user: AuthUser) {
    if (user.role !== 'student') throw new AppError(403, 'Student access only');

    const [grades, allAtt, goals, announcements] = await Promise.all([
      gradeRepo.findByStudent(user.user_id, user.school_id),
      attendanceRepo.findByStudent(user.user_id, user.school_id),
      goalRepo.findActiveByStudent(user.user_id, user.school_id),
      announcementRepo.findRecentBySchool(user.school_id, 5),
    ]);

    const avgGrade = grades.length > 0
      ? grades.reduce((s: number, g: any) => s + (g.score / g.max_score) * 100, 0) / grades.length
      : 0;
    const presentCount = allAtt.filter((a: any) => a.status === 'present').length;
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
  },

  async getTeacherDashboard(user: AuthUser) {
    if (user.role !== 'teacher') throw new AppError(403, 'Teacher access only');
    const today = new Date().toISOString().split('T')[0];

    const [students, todayAtt, activeGoals, bookings, announcements] = await Promise.all([
      userRepo.findStudentsBySchool(user.school_id),
      attendanceRepo.findBySchoolAndDate(user.school_id, today),
      goalRepo.findActiveByTeacher(user.user_id, user.school_id),
      bookingRepo.findActiveByTeacher(user.user_id, 5),
      announcementRepo.findRecentBySchool(user.school_id, 5),
    ]);

    return {
      stats: {
        total_students: students.length,
        today_attendance_count: todayAtt.filter((a: any) => a.status === 'present').length,
        active_goals: activeGoals.length,
        upcoming_meetings: bookings.length,
      },
      students,
      recent_goals: activeGoals,
      upcoming_bookings: bookings,
      recent_announcements: announcements,
    };
  },

  async getParentDashboard(user: AuthUser) {
    if (user.role !== 'parent') throw new AppError(403, 'Parent access only');

    const children: any[] = await userRepo.findChildrenOf(user.user_id);
    const childSummaries = [];

    for (const child of children) {
      const [grades, att, goals] = await Promise.all([
        gradeRepo.findByStudent(child.user_id, user.school_id),
        attendanceRepo.findByStudent(child.user_id, user.school_id),
        goalRepo.findActiveByStudent(child.user_id, user.school_id),
      ]);

      const avgGrade = grades.length > 0
        ? grades.reduce((s: number, g: any) => s + (g.score / g.max_score) * 100, 0) / grades.length
        : 0;
      const presentCount = att.filter((a: any) => a.status === 'present').length;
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
      bookingRepo.findActiveByParent(user.user_id, 5),
      announcementRepo.findRecentBySchool(user.school_id, 5),
    ]);

    return { children: childSummaries, upcoming_bookings: bookings, recent_announcements: announcements };
  },

  async getAdminDashboard(user: AuthUser) {
    if (user.role !== 'admin') throw new AppError(403, 'Admin access only');
    const sid = user.school_id;
    const today = new Date().toISOString().split('T')[0];

    const [totalStudents, totalTeachers, totalParents, todayAtt, announcements, activities] = await Promise.all([
      userRepo.countByRole(sid, 'student'),
      userRepo.countByRole(sid, 'teacher'),
      userRepo.countByRole(sid, 'parent'),
      attendanceRepo.countBySchoolAndDate(sid, today, 'present'),
      announcementRepo.findRecentBySchool(sid, 5),
      activityRepo.findUpcomingBySchool(sid, 5),
    ]);

    return {
      stats: { total_students: totalStudents, total_teachers: totalTeachers, total_parents: totalParents, today_attendance: todayAtt },
      recent_announcements: announcements,
      upcoming_activities: activities,
    };
  },

  async getParentSchedule(user: AuthUser) {
    if (user.role !== 'parent') throw new AppError(403, 'Parent access only');
    const [children, slots, bookings] = await Promise.all([
      userRepo.findChildrenOf(user.user_id),
      (await import('../repos/slotRepo')).slotRepo.findAvailableBySchool(user.school_id),
      bookingRepo.findByParent(user.user_id),
    ]);
    return { children, slots, bookings };
  },
};
