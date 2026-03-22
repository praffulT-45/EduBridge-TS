import { gradeRepo } from '../repos/gradeRepo';
import { userRepo } from '../repos/userRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const gradeService = {
  async create(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { student_id, subject, score, max_score, grade_type, term } = data;
    if (!student_id || !subject || score === undefined) throw new AppError(400, 'student_id, subject, and score are required');

    const student = await userRepo.findStudentInSchool(student_id, user.school_id);
    if (!student) throw new AppError(404, 'Student not found');

    const gradeDoc = {
      grade_id: `grade_${shortId()}`,
      student_id,
      student_name: (student as any).name,
      teacher_id: user.user_id,
      school_id: user.school_id,
      subject,
      score: Number(score),
      max_score: max_score || 100,
      grade_type: grade_type || 'assessment',
      term: term || 'Term 1',
      created_at: new Date(),
    };
    await gradeRepo.insertOne(gradeDoc);
    return clean(gradeDoc);
  },

  async update(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { grade_id, ...fields } = data;
    if (!grade_id) throw new AppError(400, 'grade_id required');

    const update: any = {};
    for (const key of ['subject', 'score', 'max_score', 'grade_type', 'term']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await gradeRepo.updateOne(grade_id, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Grade not found');
    return { message: 'Grade updated' };
  },

  async delete(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { grade_id } = data;
    if (!grade_id) throw new AppError(400, 'grade_id required');

    const result = await gradeRepo.deleteOne(grade_id, user.school_id);
    if (result.deletedCount === 0) throw new AppError(404, 'Grade not found');
    return { message: 'Grade deleted' };
  },

  // Page data
  async getStudentGrades(user: AuthUser) {
    return { grades: await gradeRepo.findByStudent(user.user_id, user.school_id) };
  },

  async getGradesByQuery(user: AuthUser, params: any) {
    const studentId = params.student_id || (user.role === 'student' ? user.user_id : null);
    const query: any = { school_id: user.school_id };
    if (studentId) query.student_id = studentId;
    return { grades: await gradeRepo.findByQuery(query) };
  },

  async getSchoolGrades(user: AuthUser) {
    requireRole(user, 'teacher', 'admin');
    return gradeRepo.findBySchool(user.school_id);
  },
};
