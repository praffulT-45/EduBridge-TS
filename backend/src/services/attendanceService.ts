import { attendanceRepo } from '../repos/attendanceRepo';
import { userRepo } from '../repos/userRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const attendanceService = {
  async mark(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { student_id, date, status } = data;
    if (!student_id || !date || !status) throw new AppError(400, 'student_id, date, and status required');

    const student: any = await userRepo.findStudentInSchool(student_id, user.school_id);
    if (!student) throw new AppError(404, 'Student not found');

    const existing: any = await attendanceRepo.findOne(student_id, date, user.school_id);
    if (existing) {
      await attendanceRepo.updateByAttId(existing.att_id, { status, marked_by: user.user_id });
      return { message: 'Attendance updated', att_id: existing.att_id };
    }

    const attDoc = {
      att_id: `att_${shortId()}`,
      student_id,
      student_name: student.name,
      school_id: user.school_id,
      date,
      status,
      marked_by: user.user_id,
    };
    await attendanceRepo.insertOne(attDoc);
    return clean(attDoc);
  },

  async markBulk(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { records } = data;
    if (!Array.isArray(records) || records.length === 0) throw new AppError(400, 'records array required');

    const results = [];
    for (const { student_id, date, status } of records) {
      if (!student_id || !date || !status) continue;

      const student: any = await userRepo.findStudentInSchool(student_id, user.school_id);
      if (!student) continue;

      const existing: any = await attendanceRepo.findOne(student_id, date, user.school_id);
      if (existing) {
        await attendanceRepo.updateByAttId(existing.att_id, { status, marked_by: user.user_id });
        results.push({ student_id, att_id: existing.att_id, updated: true });
      } else {
        const attDoc = {
          att_id: `att_${shortId()}`,
          student_id,
          student_name: student.name,
          school_id: user.school_id,
          date,
          status,
          marked_by: user.user_id,
        };
        await attendanceRepo.insertOne(attDoc);
        results.push({ student_id, att_id: attDoc.att_id, created: true });
      }
    }
    return { message: `Processed ${results.length} records`, results };
  },

  // Page data
  async getAttendancePage(user: AuthUser, params: any) {
    requireRole(user, 'teacher', 'admin');
    const today = new Date().toISOString().split('T')[0];
    const date = (params.date as string) || today;

    const [students, attendance] = await Promise.all([
      userRepo.findStudentsBySchool(user.school_id),
      attendanceRepo.findBySchoolAndDate(user.school_id, date),
    ]);

    return { students, attendance, date };
  },

  async getAttendanceByQuery(user: AuthUser, params: any) {
    const query: any = { school_id: user.school_id };
    if (user.role === 'student') query.student_id = user.user_id;
    if (params.student_id) query.student_id = params.student_id;
    if (params.date) query.date = params.date;
    return { records: await attendanceRepo.findByQuery(query) };
  },
};
