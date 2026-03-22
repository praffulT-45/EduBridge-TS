import { col } from '../db';

export const bookingRepo = {
  findByParent(parentId: string) {
    return col('bookings').find({ parent_id: parentId }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findByTeacher(teacherId: string) {
    return col('bookings').find({ teacher_id: teacherId, status: { $ne: 'cancelled' } }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findActiveByTeacher(teacherId: string, limit?: number) {
    const cursor = col('bookings').find({ teacher_id: teacherId, status: { $ne: 'cancelled' } }).sort({ date: 1 }).project({ _id: 0 });
    return limit ? cursor.limit(limit).toArray() : cursor.toArray();
  },

  findActiveByParent(parentId: string, limit?: number) {
    const cursor = col('bookings').find({ parent_id: parentId, status: { $ne: 'cancelled' } }).sort({ date: 1 }).project({ _id: 0 });
    return limit ? cursor.limit(limit).toArray() : cursor.toArray();
  },

  findByQuery(query: any) {
    return col('bookings').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findOne(bookingId: string, schoolId: string) {
    return col('bookings').findOne({ booking_id: bookingId, school_id: schoolId });
  },

  countActiveByTeacher(teacherId: string) {
    return col('bookings').countDocuments({ teacher_id: teacherId, status: 'confirmed' });
  },

  countActiveByParent(parentId: string) {
    return col('bookings').countDocuments({ parent_id: parentId, status: 'confirmed' });
  },

  async insertOne(doc: any) {
    await col('bookings').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('bookings').insertMany(docs);
  },

  async updateOne(bookingId: string, update: Record<string, any>) {
    return col('bookings').updateOne({ booking_id: bookingId }, { $set: update });
  },
};
