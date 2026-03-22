import { col } from '../db';

export const attendanceRepo = {
  findByStudent(studentId: string, schoolId: string) {
    return col('attendance').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray();
  },

  findBySchoolAndDate(schoolId: string, date: string) {
    return col('attendance').find({ school_id: schoolId, date }).project({ _id: 0 }).toArray();
  },

  findByQuery(query: any) {
    return col('attendance').find(query).sort({ date: -1 }).project({ _id: 0 }).toArray();
  },

  findOne(studentId: string, date: string, schoolId: string) {
    return col('attendance').findOne({ student_id: studentId, date, school_id: schoolId });
  },

  countBySchoolAndDate(schoolId: string, date: string, status?: string) {
    const q: any = { school_id: schoolId, date };
    if (status) q.status = status;
    return col('attendance').countDocuments(q);
  },

  countBySchoolDate(schoolId: string, date: string) {
    return col('attendance').countDocuments({ school_id: schoolId, date });
  },

  async insertOne(doc: any) {
    await col('attendance').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('attendance').insertMany(docs);
  },

  async updateByAttId(attId: string, update: Record<string, any>) {
    return col('attendance').updateOne({ att_id: attId }, { $set: update });
  },
};
