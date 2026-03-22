import { col } from '../db';

export const gradeRepo = {
  findByStudent(studentId: string, schoolId: string) {
    return col('grades').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray();
  },

  findByStudentSorted(studentId: string, schoolId: string) {
    return col('grades').find({ student_id: studentId, school_id: schoolId }).sort({ created_at: 1 }).project({ _id: 0 }).toArray();
  },

  findRecentByStudent(studentId: string, schoolId: string, limit = 5) {
    return col('grades').find({ student_id: studentId, school_id: schoolId }).sort({ created_at: -1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  findBySchool(schoolId: string) {
    return col('grades').find({ school_id: schoolId }).project({ _id: 0 }).toArray();
  },

  findByQuery(query: any) {
    return col('grades').find(query).project({ _id: 0 }).toArray();
  },

  async insertOne(doc: any) {
    await col('grades').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('grades').insertMany(docs);
  },

  async updateOne(gradeId: string, schoolId: string, update: Record<string, any>) {
    return col('grades').updateOne({ grade_id: gradeId, school_id: schoolId }, { $set: update });
  },

  async deleteOne(gradeId: string, schoolId: string) {
    return col('grades').deleteOne({ grade_id: gradeId, school_id: schoolId });
  },
};
