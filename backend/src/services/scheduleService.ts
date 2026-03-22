import { slotRepo } from '../repos/slotRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const scheduleService = {
  async createSlot(user: AuthUser, data: any) {
    requireRole(user, 'teacher');
    const { date, start_time, end_time, notes } = data;
    if (!date || !start_time || !end_time) throw new AppError(400, 'date, start_time, end_time required');

    const slotDoc = {
      slot_id: `slot_${shortId()}`,
      teacher_id: user.user_id,
      teacher_name: user.name,
      school_id: user.school_id,
      date,
      start_time,
      end_time,
      notes: notes || '',
      is_booked: false,
    };
    await slotRepo.insertOne(slotDoc);
    return clean(slotDoc);
  },

  async updateSlot(user: AuthUser, data: any) {
    requireRole(user, 'teacher');
    const { slot_id, ...fields } = data;
    if (!slot_id) throw new AppError(400, 'slot_id required');

    const update: any = {};
    for (const key of ['date', 'start_time', 'end_time', 'notes']) {
      if (fields[key] !== undefined) update[key] = fields[key];
    }
    if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

    const result = await slotRepo.updateOne(slot_id, user.user_id, update);
    if (result.matchedCount === 0) throw new AppError(404, 'Slot not found');
    return { message: 'Slot updated' };
  },

  async deleteSlot(user: AuthUser, data: any) {
    requireRole(user, 'teacher');
    const { slot_id } = data;
    if (!slot_id) throw new AppError(400, 'slot_id required');

    const slot = await slotRepo.findOne(slot_id, { teacher_id: user.user_id });
    if (!slot) throw new AppError(404, 'Slot not found');
    if ((slot as any).is_booked) throw new AppError(400, 'Cannot delete a booked slot');

    await slotRepo.deleteOne(slot_id);
    return { message: 'Slot deleted' };
  },

  // Page data
  async getTeacherSchedule(user: AuthUser) {
    const [slots, bookings] = await Promise.all([
      slotRepo.findByTeacher(user.user_id),
      (await import('../repos/bookingRepo')).bookingRepo.findByTeacher(user.user_id),
    ]);
    return { slots, bookings };
  },

  async getSlotsByQuery(user: AuthUser, params: any) {
    const query: any = { school_id: user.school_id };
    if (user.role === 'teacher') query.teacher_id = user.user_id;
    if (params.teacher_id) query.teacher_id = params.teacher_id;
    return { slots: await slotRepo.findByQuery(query) };
  },
};
