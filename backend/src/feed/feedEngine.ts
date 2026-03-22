import { feedRepo } from '../repos/feedRepo';

export async function getStudentInterests(studentId: string, schoolId: string) {
  const doc = await feedRepo.findInterests(studentId, schoolId);
  return (doc as any)?.interests || [];
}

export async function updateStudentInterests(studentId: string, schoolId: string, interests: string[]) {
  await feedRepo.upsertInterests(studentId, schoolId, interests);
}

export async function getPersonalizedFeed(studentId: string, schoolId: string, limit = 20) {
  const interests = await getStudentInterests(studentId, schoolId);

  const dismissed = await feedRepo.findDismissedItems(studentId);
  const dismissedIds = new Set(dismissed.map((d: any) => d.item_id));

  let items: any[];

  if (interests.length > 0) {
    items = await feedRepo.findItemsByTags(schoolId, interests, limit * 2);

    if (items.length < limit) {
      const existingIds = items.map((i: any) => i.item_id);
      const more = await feedRepo.findItemsExcluding(schoolId, existingIds, limit - items.length);
      items = [...items, ...more];
    }
  } else {
    items = await feedRepo.findItemsBySchool(schoolId, limit);
  }

  items = items.filter((i: any) => !dismissedIds.has(i.item_id));

  const liked = await feedRepo.findLikedSavedItems(studentId);
  const interactionMap = new Map(liked.map((l: any) => [l.item_id, l.action]));

  return items.slice(0, limit).map((item: any) => ({
    ...item,
    user_interaction: interactionMap.get(item.item_id) || null,
  }));
}

export async function recordFeedInteraction(
  studentId: string,
  itemId: string,
  action: 'viewed' | 'liked' | 'saved' | 'dismissed',
) {
  await feedRepo.upsertInteraction(studentId, itemId, action);
}
