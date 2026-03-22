import { mentorRepo } from '../repos/mentorRepo';
import { createChatSession, sendMessage, listChatSessions, getSessionMessages } from '../mentor/chatEngine';
import { analyzeStudent, analyzeAllStudents } from '../mentor/analyticsEngine';
import { generateReport } from '../mentor/reportGenerator';
import { markNudgeRead, generateNudgesForStudent } from '../mentor/nudgeEngine';
import { AppError } from '../shared/errors';
import { requireRole, requireTierFeature } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const mentorService = {
  // ─── Actions ──────────────────────────────────────────────────────────
  async newSession(user: AuthUser, school: any, data: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorChat');
    return await createChatSession(user.user_id, user.school_id, data.title);
  },

  async sendChatMessage(user: AuthUser, school: any, data: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorChat');
    const { session_id, content } = data;
    if (!session_id || !content) throw new AppError(400, 'session_id and content required');

    const session = await mentorRepo.findSession(session_id, user.user_id);
    if (!session) throw new AppError(404, 'Chat session not found');

    const reply = await sendMessage(session_id, user.user_id, user.school_id, content);
    return { reply };
  },

  async generateReport(user: AuthUser, school: any, data: any) {
    requireRole(user, 'student', 'teacher');
    requireTierFeature(school, 'mentorReports');
    const targetId = user.role === 'teacher' ? data.student_id : user.user_id;
    if (!targetId) throw new AppError(400, 'student_id required');
    return await generateReport(targetId, user.school_id, data.report_type || 'on_demand');
  },

  async markNudgeRead(user: AuthUser, school: any, data: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorNudges');
    const { nudge_id } = data;
    if (!nudge_id) throw new AppError(400, 'nudge_id required');
    await markNudgeRead(nudge_id, user.user_id);
    return { message: 'Nudge marked as read' };
  },

  async generateNudges(user: AuthUser, school: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorNudges');
    const nudges = await generateNudgesForStudent(user.user_id, user.school_id);
    return { nudges };
  },

  // ─── Pages ────────────────────────────────────────────────────────────
  async getChatPage(user: AuthUser, school: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorChat');
    const sessions = await listChatSessions(user.user_id, user.school_id);
    return { sessions };
  },

  async getChatMessages(user: AuthUser, school: any, params: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorChat');
    const sessionId = params.session_id;
    if (!sessionId) throw new AppError(400, 'session_id required');
    const messages = await getSessionMessages(sessionId, user.user_id);
    return { messages };
  },

  async getStudentDashboard(user: AuthUser, school: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'mentorChat');
    const [analytics, nudges, latestReport] = await Promise.all([
      analyzeStudent(user.user_id, user.school_id),
      (await import('../mentor/nudgeEngine')).getUnreadNudges(user.user_id, user.school_id),
      mentorRepo.findLatestReport(user.user_id, user.school_id),
    ]);
    return { analytics, nudges, latest_report: latestReport };
  },

  async getTeacherOverview(user: AuthUser, school: any) {
    requireRole(user, 'teacher');
    requireTierFeature(school, 'advancedAnalytics');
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
  },

  async getStudentAnalytics(user: AuthUser, school: any, params: any) {
    requireRole(user, 'teacher');
    requireTierFeature(school, 'advancedAnalytics');
    const targetStudentId = params.student_id;
    if (!targetStudentId) throw new AppError(400, 'student_id required');
    const studentAnalytics = await analyzeStudent(targetStudentId, user.school_id);
    const studentReport = await mentorRepo.findLatestReport(targetStudentId, user.school_id);
    return { analytics: studentAnalytics, latest_report: studentReport };
  },
};
