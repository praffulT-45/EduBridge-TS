import { col } from '../db';

export const feedRepo = {
  // ─── Student Interests ────────────────────────────────────────────────
  findInterests(studentId: string, schoolId: string) {
    return col('student_interests').findOne({ student_id: studentId, school_id: schoolId });
  },

  findAllInterestsBySchool(schoolId: string) {
    return col('student_interests').find({ school_id: schoolId }).project({ interests: 1 }).toArray();
  },

  async upsertInterests(studentId: string, schoolId: string, interests: string[]) {
    await col('student_interests').updateOne(
      { student_id: studentId, school_id: schoolId },
      { $set: { interests, updated_at: new Date() }, $setOnInsert: { student_id: studentId, school_id: schoolId } },
      { upsert: true },
    );
  },

  async insertManyInterests(docs: any[]) {
    await col('student_interests').insertMany(docs);
  },

  // ─── Feed Items ───────────────────────────────────────────────────────
  findItemsBySchool(schoolId: string, limit = 20) {
    return col('feed_items').find({ school_id: schoolId }).sort({ created_at: -1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  findItemsByTags(schoolId: string, tags: string[], limit = 40) {
    return col('feed_items').find({ school_id: schoolId, tags: { $in: tags } }).sort({ created_at: -1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  findItemsExcluding(schoolId: string, excludeIds: string[], limit = 20) {
    return col('feed_items').find({ school_id: schoolId, item_id: { $nin: excludeIds } }).sort({ created_at: -1 }).limit(limit).project({ _id: 0 }).toArray();
  },

  findRecentTitles(schoolId: string, limit = 5) {
    return col('feed_items').find({ school_id: schoolId }).sort({ created_at: -1 }).limit(limit).project({ title: 1 }).toArray();
  },

  async insertManyItems(docs: any[]) {
    if (docs.length > 0) {
      await col('feed_items').insertMany(docs);
    }
  },

  // ─── Feed Interactions ────────────────────────────────────────────────
  findDismissedItems(studentId: string) {
    return col('feed_interactions').find({ student_id: studentId, action: 'dismissed' }).project({ item_id: 1 }).toArray();
  },

  findLikedSavedItems(studentId: string) {
    return col('feed_interactions').find({ student_id: studentId, action: { $in: ['liked', 'saved'] } }).project({ item_id: 1, action: 1 }).toArray();
  },

  async upsertInteraction(studentId: string, itemId: string, action: string) {
    await col('feed_interactions').updateOne(
      { student_id: studentId, item_id: itemId },
      { $set: { action, created_at: new Date() }, $setOnInsert: { student_id: studentId, item_id: itemId } },
      { upsert: true },
    );
  },
};
