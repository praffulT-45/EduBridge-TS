import { col } from '../db';

export const goalRepo = {
  findByStudent(studentId: string, schoolId: string) {
    return col('goals').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray();
  },

  findActiveByStudent(studentId: string, schoolId: string) {
    return col('goals').find({ student_id: studentId, school_id: schoolId, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray();
  },

  findByTeacher(teacherId: string, schoolId: string) {
    return col('goals').find({ teacher_id: teacherId, school_id: schoolId }).project({ _id: 0 }).toArray();
  },

  findActiveByTeacher(teacherId: string, schoolId: string) {
    return col('goals').find({ teacher_id: teacherId, school_id: schoolId, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray();
  },

  findByQuery(query: any) {
    return col('goals').find(query).project({ _id: 0 }).toArray();
  },

  findOne(goalId: string, schoolId: string) {
    return col('goals').findOne({ goal_id: goalId, school_id: schoolId });
  },

  countActive(studentId: string, schoolId: string) {
    return col('goals').countDocuments({ student_id: studentId, school_id: schoolId, status: { $ne: 'completed' } });
  },

  async insertOne(doc: any) {
    await col('goals').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('goals').insertMany(docs);
  },

  async updateOne(goalId: string, schoolId: string, update: Record<string, any>) {
    return col('goals').updateOne({ goal_id: goalId, school_id: schoolId }, { $set: update });
  },

  async deleteOne(goalId: string, schoolId: string) {
    return col('goals').deleteOne({ goal_id: goalId, school_id: schoolId });
  },
};
