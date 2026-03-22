import { goalRepo } from '../repos/goalRepo';
import { userRepo } from '../repos/userRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole, requireOwnership } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const goalService = {
  async create(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { student_id, title, description, target_date, category } = data;
    if (!student_id || !title) throw new AppError(400, 'student_id and title required');

    const student: any = await userRepo.findStudentInSchool(student_id, user.school_id);
    if (!student) throw new AppError(404, 'Student not found');

    const goalDoc = {
      goal_id: `goal_${shortId()}`,
      student_id,
      student_name: student.name,
      teacher_id: user.user_id,
      teacher_name: user.name,
      school_id: user.school_id,
      title,
      description: description || '',
      target_date: target_date || null,
      category: category || 'academic',
      status: 'in_progress',
      progress: 0,
      created_at: new Date(),
    };
    await goalRepo.insertOne(goalDoc);
    return clean(goalDoc);
  },

  async update(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin', 'student');
    const { goal_id, ...fields } = data;
    if (!goal_id) throw new AppError(400, 'goal_id required');

    // IDOR fix: students can only update their own goals
    if (user.role === 'student') {
      const goal: any = await goalRepo.findOne(goal_id, user.school_id);
      if (!goal) throw new AppError(404, 'Goal not found');
      requireOwnership(user, goal.student_id);
    }

    const update: any = {};
    for (const key of ['title', 'description', 'target_date', 'category', 'status', 'progress']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await goalRepo.updateOne(goal_id, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Goal not found');
    return { message: 'Goal updated' };
  },

  async updateProgress(user: AuthUser, data: any) {
    if (!user) throw new AppError(401, 'Authentication required');
    const { goal_id, progress, status } = data;
    if (!goal_id) throw new AppError(400, 'goal_id required');

    // IDOR fix: students can only update progress on their own goals
    if (user.role === 'student') {
      const goal: any = await goalRepo.findOne(goal_id, user.school_id);
      if (!goal) throw new AppError(404, 'Goal not found');
      requireOwnership(user, goal.student_id);
    }

    const update: any = {};
    if (progress !== undefined) update.progress = Math.min(100, Math.max(0, Number(progress)));
    if (status) update.status = status;
    if (update.progress === 100 && !status) update.status = 'completed';
    if (Object.keys(update).length === 0) throw new AppError(400, 'Provide progress or status');

    const result = await goalRepo.updateOne(goal_id, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Goal not found');
    return { message: 'Goal updated' };
  },

  async delete(user: AuthUser, data: any) {
    requireRole(user, 'teacher', 'admin');
    const { goal_id } = data;
    if (!goal_id) throw new AppError(400, 'goal_id required');

    const result = await goalRepo.deleteOne(goal_id, user.school_id);
    if (result.deletedCount === 0) throw new AppError(404, 'Goal not found');
    return { message: 'Goal deleted' };
  },

  // Page data
  async getStudentGoals(user: AuthUser) {
    return { goals: await goalRepo.findByStudent(user.user_id, user.school_id) };
  },

  async getTeacherGoals(user: AuthUser) {
    const [goals, students] = await Promise.all([
      goalRepo.findByTeacher(user.user_id, user.school_id),
      userRepo.findStudentsBySchool(user.school_id),
    ]);
    return { goals, students };
  },

  async getGoalsByQuery(user: AuthUser, params: any) {
    const query: any = { school_id: user.school_id };
    if (user.role === 'student') query.student_id = user.user_id;
    else if (user.role === 'teacher') query.teacher_id = user.user_id;
    else if (user.role === 'parent') {
      const children = await userRepo.findChildIdsOf(user.user_id);
      query.student_id = { $in: children.map((c: any) => c.user_id) };
    }
    if (params.student_id) query.student_id = params.student_id;
    return { goals: await goalRepo.findByQuery(query) };
  },
};
