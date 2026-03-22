import { updateStudentInterests, recordFeedInteraction, getPersonalizedFeed, getStudentInterests } from '../feed/feedEngine';
import { generateFeedItems } from '../feed/feedGenerator';
import { AppError } from '../shared/errors';
import { requireRole, requireTierFeature } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const feedService = {
  // ─── Actions ──────────────────────────────────────────────────────────
  async updateInterests(user: AuthUser, data: any) {
    requireRole(user, 'student');
    const { interests } = data;
    if (!Array.isArray(interests)) throw new AppError(400, 'interests array required');
    await updateStudentInterests(user.user_id, user.school_id, interests);
    return { message: 'Interests updated' };
  },

  async interact(user: AuthUser, data: any) {
    requireRole(user, 'student');
    const { item_id, action: feedAction } = data;
    if (!item_id || !feedAction) throw new AppError(400, 'item_id and action required');
    if (!['viewed', 'liked', 'saved', 'dismissed'].includes(feedAction)) {
      throw new AppError(400, 'Invalid action');
    }
    await recordFeedInteraction(user.user_id, item_id, feedAction);
    return { message: 'Interaction recorded' };
  },

  async generate(user: AuthUser, school: any, data: any) {
    requireRole(user, 'admin');
    requireTierFeature(school, 'aiFeedGeneration');
    const items = await generateFeedItems(user.school_id, data.interests, data.subjects);
    return { items, count: items.length };
  },

  // ─── Pages ────────────────────────────────────────────────────────────
  async getStudentFeed(user: AuthUser, school: any) {
    requireRole(user, 'student');
    requireTierFeature(school, 'aiFeedGeneration');
    const [feedItems, interests] = await Promise.all([
      getPersonalizedFeed(user.user_id, user.school_id),
      getStudentInterests(user.user_id, user.school_id),
    ]);
    return { items: feedItems, interests };
  },
};
