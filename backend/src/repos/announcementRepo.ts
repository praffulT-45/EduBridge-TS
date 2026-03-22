import { col } from '../db';

export const announcementRepo = {
  findBySchool(schoolId: string) {
    return col('announcements').find({ school_id: schoolId }).sort({ date: -1 }).project({ _id: 0 }).toArray();
  },

  findRecentBySchool(schoolId: string, limit = 5) {
    return col('announcements').find({ school_id: schoolId }).sort({ date: -1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  countBySchool(schoolId: string) {
    return col('announcements').countDocuments({ school_id: schoolId });
  },

  async insertOne(doc: any) {
    await col('announcements').insertOne(doc);
  },

  async insertMany(docs: any[]) {
    await col('announcements').insertMany(docs);
  },

  async updateOne(annId: string, schoolId: string, update: Record<string, any>) {
    return col('announcements').updateOne({ ann_id: annId, school_id: schoolId }, { $set: update });
  },

  async deleteOne(annId: string, schoolId: string) {
    return col('announcements').deleteOne({ ann_id: annId, school_id: schoolId });
  },
};
