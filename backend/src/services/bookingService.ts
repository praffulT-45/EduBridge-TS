import { bookingRepo } from '../repos/bookingRepo';
import { slotRepo } from '../repos/slotRepo';
import { userRepo } from '../repos/userRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import type { AuthUser } from '../shared/types';

export const bookingService = {
  async create(user: AuthUser, data: any) {
    requireRole(user, 'parent');
    const { slot_id, child_id, notes } = data;
    if (!slot_id) throw new AppError(400, 'slot_id required');

    const slot: any = await slotRepo.findOne(slot_id, { school_id: user.school_id });
    if (!slot) throw new AppError(404, 'Slot not found');
    if (slot.is_booked) throw new AppError(400, 'Slot already booked');

    const teacher: any = await userRepo.findById(slot.teacher_id);
    const child: any = child_id ? await userRepo.findById(child_id) : null;

    const bookingDoc = {
      booking_id: `booking_${shortId()}`,
      slot_id,
      teacher_id: slot.teacher_id,
      teacher_name: teacher?.name || 'Teacher',
      parent_id: user.user_id,
      parent_name: user.name,
      child_id: child_id || null,
      child_name: child?.name || null,
      school_id: user.school_id,
      date: slot.date,
      start_time: slot.start_time,
      end_time: slot.end_time,
      notes: notes || '',
      status: 'confirmed',
      created_at: new Date(),
    };
    await bookingRepo.insertOne(bookingDoc);
    await slotRepo.updateBySlotId(slot_id, { is_booked: true });
    return clean(bookingDoc);
  },

  async cancel(user: AuthUser, data: any) {
    if (!user) throw new AppError(401, 'Authentication required');
    const { booking_id } = data;
    if (!booking_id) throw new AppError(400, 'booking_id required');

    const booking: any = await bookingRepo.findOne(booking_id, user.school_id);
    if (!booking) throw new AppError(404, 'Booking not found');
    if (booking.parent_id !== user.user_id && booking.teacher_id !== user.user_id && user.role !== 'admin') {
      throw new AppError(403, 'Not authorized');
    }

    await bookingRepo.updateOne(booking_id, { status: 'cancelled' });
    await slotRepo.updateBySlotId(booking.slot_id, { is_booked: false });
    return { message: 'Booking cancelled' };
  },

  // Page data
  async getBookingsByQuery(user: AuthUser) {
    const query: any = { school_id: user.school_id };
    if (user.role === 'parent') query.parent_id = user.user_id;
    else if (user.role === 'teacher') query.teacher_id = user.user_id;
    return { bookings: await bookingRepo.findByQuery(query) };
  },
};
