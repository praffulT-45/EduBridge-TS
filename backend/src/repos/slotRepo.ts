import { col } from '../db';

export const slotRepo = {
  findByTeacher(teacherId: string) {
    return col('schedule_slots').find({ teacher_id: teacherId }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findBySchool(schoolId: string) {
    return col('schedule_slots').find({ school_id: schoolId }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findAvailableBySchool(schoolId: string) {
    return col('schedule_slots').find({ school_id: schoolId, is_booked: false }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findByQuery(query: any) {
    return col('schedule_slots').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findOne(slotId: string, filter?: Record<string, any>) {
    return col('schedule_slots').findOne({ slot_id: slotId, ...filter });
  },

  async insertOne(doc: any) {
    await col('schedule_slots').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('schedule_slots').insertMany(docs);
  },

  async updateOne(slotId: string, teacherId: string, update: Record<string, any>) {
    return col('schedule_slots').updateOne({ slot_id: slotId, teacher_id: teacherId }, { $set: update });
  },

  async updateBySlotId(slotId: string, update: Record<string, any>) {
    return col('schedule_slots').updateOne({ slot_id: slotId }, { $set: update });
  },

  async deleteOne(slotId: string) {
    return col('schedule_slots').deleteOne({ slot_id: slotId });
  },
};
