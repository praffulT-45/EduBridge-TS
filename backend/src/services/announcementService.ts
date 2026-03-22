import { announcementRepo } from '../repos/announcementRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const announcementService = {
  async create(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { title, content, priority, category } = data;
    if (!title || !content) throw new AppError(400, 'Title and content required');

    const annDoc = {
      ann_id: `ann_${shortId()}`,
      school_id: user.school_id,
      title,
      content,
      priority: priority || 'medium',
      category: category || 'general',
      date: new Date().toISOString(),
      author_id: user.user_id,
      author_name: user.name,
    };
    await announcementRepo.insertOne(annDoc);
    return clean(annDoc);
  },

  async update(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { ann_id, ...fields } = data;
    if (!ann_id) throw new AppError(400, 'ann_id required');

    const update: any = {};
    for (const key of ['title', 'content', 'priority', 'category']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await announcementRepo.updateOne(ann_id, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Announcement not found');
    return { message: 'Announcement updated' };
  },

  async delete(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { ann_id } = data;
    if (!ann_id) throw new AppError(400, 'ann_id required');

    const result = await announcementRepo.deleteOne(ann_id, user.school_id);
    if (result.deletedCount === 0) throw new AppError(404, 'Announcement not found');
    return { message: 'Announcement deleted' };
  },

  // Page data
  async getBySchool(schoolId: string) {
    return { announcements: await announcementRepo.findBySchool(schoolId) };
  },
};
