import { activityRepo } from '../repos/activityRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const activityService = {
  async create(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { title, description, date, location, category } = data;
    if (!title || !date) throw new AppError(400, 'Title and date required');

    const actDoc = {
      activity_id: `act_${shortId()}`,
      school_id: user.school_id,
      title,
      description: description || '',
      date,
      location: location || '',
      category: category || 'general',
      rsvp_count: 0,
    };
    await activityRepo.insertOne(actDoc);
    return clean(actDoc);
  },

  async update(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { activity_id, ...fields } = data;
    if (!activity_id) throw new AppError(400, 'activity_id required');

    const update: any = {};
    for (const key of ['title', 'description', 'date', 'location', 'category']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await activityRepo.updateOne(activity_id, user.school_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Activity not found');
    return { message: 'Activity updated' };
  },

  async delete(user: AuthUser, data: any) {
    requireRole(user, 'admin');
    const { activity_id } = data;
    if (!activity_id) throw new AppError(400, 'activity_id required');

    const result = await activityRepo.deleteOne(activity_id, user.school_id);
    if (result.deletedCount === 0) throw new AppError(404, 'Activity not found');
    await activityRepo.deleteRsvps(activity_id);
    return { message: 'Activity deleted' };
  },

  async rsvp(user: AuthUser, data: any) {
    if (!user) throw new AppError(401, 'Authentication required');
    const { activity_id } = data;
    if (!activity_id) throw new AppError(400, 'activity_id required');

    const existing = await activityRepo.findRsvp(activity_id, user.user_id);
    if (existing) throw new AppError(400, 'Already RSVPd');

    await activityRepo.insertRsvp({ activity_id, user_id: user.user_id, name: user.name });
    await activityRepo.incrementRsvp(activity_id);
    return { message: 'RSVP confirmed' };
  },

  // Page data
  async getBySchool(schoolId: string) {
    return { activities: await activityRepo.findBySchool(schoolId) };
  },
};
