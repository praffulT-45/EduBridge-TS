import { col } from '../db';
import { shortId } from '../utils';

export async function getStudentInterests(studentId: string, schoolId: string) {
  const doc = await col('student_interests').findOne({ student_id: studentId, school_id: schoolId });
  return doc?.interests || [];
}

export async function updateStudentInterests(studentId: string, schoolId: string, interests: string[]) {
  await col('student_interests').updateOne(
    { student_id: studentId, school_id: schoolId },
    {
      $set: {
        interests,
        updated_at: new Date(),
      },
      $setOnInsert: {
        student_id: studentId,
        school_id: schoolId,
      },
    },
    { upsert: true },
  );
}

export async function getPersonalizedFeed(studentId: string, schoolId: string, limit = 20) {
  const interests = await getStudentInterests(studentId, schoolId);

  const dismissed = await col('feed_interactions')
    .find({ student_id: studentId, action: 'dismissed' })
    .project({ item_id: 1 })
    .toArray();
  const dismissedIds = new Set(dismissed.map(d => d.item_id));

  let items: any[];

  if (interests.length > 0) {
    items = await col('feed_items')
      .find({
        school_id: schoolId,
        tags: { $in: interests },
      })
      .sort({ created_at: -1 })
      .limit(limit * 2)
      .project({ _id: 0 })
      .toArray();

    if (items.length < limit) {
      const existingIds = new Set(items.map(i => i.item_id));
      const more = await col('feed_items')
        .find({ school_id: schoolId, item_id: { $nin: Array.from(existingIds) } })
        .sort({ created_at: -1 })
        .limit(limit - items.length)
        .project({ _id: 0 })
        .toArray();
      items = [...items, ...more];
    }
  } else {
    items = await col('feed_items')
      .find({ school_id: schoolId })
      .sort({ created_at: -1 })
      .limit(limit)
      .project({ _id: 0 })
      .toArray();
  }

  items = items.filter(i => !dismissedIds.has(i.item_id));

  // Attach interaction status for this student
  const liked = await col('feed_interactions')
    .find({ student_id: studentId, action: { $in: ['liked', 'saved'] } })
    .project({ item_id: 1, action: 1 })
    .toArray();
  const interactionMap = new Map(liked.map(l => [l.item_id, l.action]));

  return items.slice(0, limit).map(item => ({
    ...item,
    user_interaction: interactionMap.get(item.item_id) || null,
  }));
}

export async function recordFeedInteraction(
  studentId: string,
  itemId: string,
  action: 'viewed' | 'liked' | 'saved' | 'dismissed',
) {
  await col('feed_interactions').updateOne(
    { student_id: studentId, item_id: itemId },
    {
      $set: { action, created_at: new Date() },
      $setOnInsert: { student_id: studentId, item_id: itemId },
    },
    { upsert: true },
  );
}
