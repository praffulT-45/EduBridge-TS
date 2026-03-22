import { col } from '../db';

export const userRepo = {
  findById(userId: string) {
    return col('users').findOne({ user_id: userId });
  },

  findByEmail(email: string) {
    return col('users').findOne({ email: email.toLowerCase() });
  },

  findBySchool(schoolId: string) {
    return col('users').find({ school_id: schoolId }).project({ _id: 0, password_hash: 0 }).toArray();
  },

  findStudentsBySchool(schoolId: string) {
    return col('users').find({ school_id: schoolId, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
  },

  findTeachersBySchool(schoolId: string) {
    return col('users').find({ school_id: schoolId, role: 'teacher' }).project({ _id: 0, password_hash: 0 }).toArray();
  },

  findChildrenOf(parentId: string) {
    return col('users').find({ parent_id: parentId, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
  },

  findChildIdsOf(parentId: string) {
    return col('users').find({ parent_id: parentId }).project({ user_id: 1 }).toArray();
  },

  findStudentInSchool(studentId: string, schoolId: string) {
    return col('users').findOne({ user_id: studentId, school_id: schoolId });
  },

  countByRole(schoolId: string, role: string) {
    return col('users').countDocuments({ school_id: schoolId, role });
  },

  countBySchool(schoolId: string) {
    return col('users').countDocuments({ school_id: schoolId });
  },

  findAllStudentsSlim() {
    return col('users').find({ role: 'student' }).project({ user_id: 1, school_id: 1 }).toArray();
  },

  findStudentIdsBySchool(schoolId: string) {
    return col('users').find({ school_id: schoolId, role: 'student' }).project({ _id: 0, user_id: 1 }).toArray();
  },

  async insertOne(doc: any) {
    await col('users').insertOne(doc);
  },

  async updateOne(userId: string, schoolId: string, update: Record<string, any>) {
    return col('users').updateOne({ user_id: userId, school_id: schoolId }, { $set: update });
  },

  async updateFields(userId: string, update: Record<string, any>) {
    return col('users').updateOne({ user_id: userId }, { $set: update });
  },

  async deleteOne(userId: string, schoolId: string) {
    return col('users').deleteOne({ user_id: userId, school_id: schoolId });
  },
};
