import { col } from '../db';

export const activityRepo = {
  findBySchool(schoolId: string) {
    return col('activities').find({ school_id: schoolId }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  },

  findUpcomingBySchool(schoolId: string, limit = 5) {
    return col('activities').find({ school_id: schoolId }).sort({ date: 1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  countBySchool(schoolId: string) {
    return col('activities').countDocuments({ school_id: schoolId });
  },

  async insertOne(doc: any) {
    await col('activities').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('activities').insertMany(docs);
  },

  async updateOne(activityId: string, schoolId: string, update: Record<string, any>) {
    return col('activities').updateOne({ activity_id: activityId, school_id: schoolId }, { $set: update });
  },

  async deleteOne(activityId: string, schoolId: string) {
    return col('activities').deleteOne({ activity_id: activityId, school_id: schoolId });
  },

  async incrementRsvp(activityId: string) {
    return col('activities').updateOne({ activity_id: activityId }, { $inc: { rsvp_count: 1 } });
  },

  // RSVP sub-collection
  findRsvp(activityId: string, userId: string) {
    return col('activity_rsvps').findOne({ activity_id: activityId, user_id: userId });
  },

  async insertRsvp(doc: any) {
    await col('activity_rsvps').insertOne(doc);
  },

  async deleteRsvps(activityId: string) {
    await col('activity_rsvps').deleteMany({ activity_id: activityId });
  },
};
