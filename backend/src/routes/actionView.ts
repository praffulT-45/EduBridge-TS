import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { optionalAuthMiddleware, hashPassword, verifyPassword, createToken } from '../auth';
import { col } from '../db';
import { shortId, clean, AppError, requireRole, requireTierFeature } from '../utils';
import { createChatSession, sendMessage } from '../mentor/chatEngine';
import { generateReport } from '../mentor/reportGenerator';
import { markNudgeRead, generateNudgesForStudent } from '../mentor/nudgeEngine';
import { updateStudentInterests, recordFeedInteraction } from '../feed/feedEngine';
import { generateFeedItems } from '../feed/feedGenerator';
import type { ResponseWrapper, ActionPageResponse, ActionPageRequest, SessionResponse, ActionTypeValue } from '@edubridge/aapi-models';
import { TenantType, TenantTier } from '@edubridge/aapi-models';

const router = Router();

// ─── Envelope helpers ────────────────────────────────────────────────────────

function buildSession(user: any): SessionResponse | undefined {
  if (!user) return undefined;
  return {
    userId: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.school_id,
    isLoggedIn: true,
    ts: Date.now(),
  };
}

function wrapAction(result: any, user?: any): ResponseWrapper<ActionPageResponse> {
  return {
    RESPONSE: { actionSuccess: true, data: result.data ?? result },
    SESSION: buildSession(user),
    STATUS_CODE: 200,
  };
}

function wrapActionError(statusCode: number, message: string): ResponseWrapper<ActionPageResponse> {
  return {
    RESPONSE: { actionSuccess: false, errorMessage: message },
    STATUS_CODE: statusCode,
    ERROR_MESSAGE: message,
  };
}

router.post('/action/view', optionalAuthMiddleware, async (req: Request, res: Response) => {
  const body = req.body as Partial<ActionPageRequest> & { action?: string };
  const action: ActionTypeValue | undefined = body.actionRequestContext?.type ?? (body.action as ActionTypeValue | undefined);
  const data = body.data ?? {};
  const user = (req as any).user;

  if (!action) return res.status(400).json(wrapActionError(400, 'action is required'));

  try {
    const school = user ? await col('schools').findOne({ school_id: user.school_id }) : null;
    const result = await resolveAction(action, data, user, school);
    res.json(wrapAction(result, user));
  } catch (err: any) {
    if (err instanceof AppError) return res.status(err.statusCode).json(wrapActionError(err.statusCode, err.message));
    console.error(`Action error [${action}]:`, err);
    res.status(500).json(wrapActionError(500, 'Action failed'));
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// ACTION RESOLVERS
// ═════════════════════════════════════════════════════════════════════════════

async function resolveAction(action: ActionTypeValue, data: any, user: any, school: any) {
  switch (action) {

    // ─── Auth (public) ───────────────────────────────────────────────────
    case 'auth/login': {
      const { email, password } = data;
      if (!email || !password) throw new AppError(400, 'Email and password required');

      const found = await col('users').findOne({ email: email.toLowerCase() });
      if (!found) throw new AppError(401, 'Invalid credentials');
      if (!verifyPassword(password, found.password_hash)) throw new AppError(401, 'Invalid credentials');

      const school = await col('schools').findOne({ school_id: found.school_id });
      const token = createToken(found.user_id, found.role, found.school_id);
      const { _id, password_hash, ...userData } = found;

      return { data: { access_token: token, user: userData, school: clean(school) } };
    }

    case 'auth/register': {
      const { email, password, name, role, school_id } = data;
      if (!email || !password || !name || !role || !school_id) throw new AppError(400, 'All fields required');
      if (!['student', 'parent', 'teacher', 'admin'].includes(role)) throw new AppError(400, 'Invalid role');

      const existing = await col('users').findOne({ email: email.toLowerCase() });
      if (existing) throw new AppError(400, 'Email already registered');

      const school = await col('schools').findOne({ school_id });
      if (!school) throw new AppError(400, 'School not found');

      const userId = `user_${shortId()}`;
      const userDoc = {
        user_id: userId,
        email: email.toLowerCase(),
        name,
        role,
        school_id,
        subject: data.subject || null,
        parent_id: data.parent_id || null,
        password_hash: hashPassword(password),
        picture: null,
        created_at: new Date(),
      };
      await col('users').insertOne(userDoc);

      const token = createToken(userId, role, school_id);
      const { _id, password_hash: _ph, ...userData } = userDoc as any;

      return { data: { access_token: token, user: userData, school: clean(school) } };
    }

    case 'auth/google_callback': {
      const { credential: rawCredential, session_id, school_id: targetSchoolId } = data;
      const credential = rawCredential ?? session_id;
      if (!credential) throw new AppError(400, 'Google credential required');

      const parts = credential.split('.');
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      const email = payload.email;
      const name = payload.name || email.split('@')[0];
      const picture = payload.picture || null;

      let found: any = await col('users').findOne({ email: email.toLowerCase() });
      let school: any = null;

      if (found) {
        school = await col('schools').findOne({ school_id: found.school_id });
        if (picture) await col('users').updateOne({ user_id: found.user_id }, { $set: { picture } });
      } else {
        const sid = targetSchoolId || 'school_riverside';
        school = await col('schools').findOne({ school_id: sid });
        if (!school) throw new AppError(400, 'School not found');

        const userId = `user_${shortId()}`;
        found = {
          user_id: userId,
          email: email.toLowerCase(),
          name,
          role: 'student',
          school_id: sid,
          subject: null,
          parent_id: null,
          password_hash: hashPassword(uuidv4()),
          picture,
          created_at: new Date(),
        };
        await col('users').insertOne(found);
      }

      const token = createToken(found.user_id, found.role, found.school_id);
      const { _id, password_hash: _ph, ...userData } = found;

      return { data: { access_token: token, user: userData, school: clean(school) } };
    }

    // ─── Grades ──────────────────────────────────────────────────────────
    case 'grade/create': {
      requireRole(user, 'teacher', 'admin');
      const { student_id, subject, score, max_score, grade_type, term } = data;
      if (!student_id || !subject || score === undefined) throw new AppError(400, 'student_id, subject, and score are required');

      const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
      if (!student) throw new AppError(404, 'Student not found');

      const gradeDoc = {
        grade_id: `grade_${shortId()}`,
        student_id,
        student_name: student.name,
        teacher_id: user.user_id,
        school_id: user.school_id,
        subject,
        score: Number(score),
        max_score: max_score || 100,
        grade_type: grade_type || 'assessment',
        term: term || 'Term 1',
        created_at: new Date(),
      };
      await col('grades').insertOne(gradeDoc);
      return { data: clean(gradeDoc) };
    }

    case 'grade/update': {
      requireRole(user, 'teacher', 'admin');
      const { grade_id, ...fields } = data;
      if (!grade_id) throw new AppError(400, 'grade_id required');

      const update: any = {};
      for (const key of ['subject', 'score', 'max_score', 'grade_type', 'term']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('grades').updateOne({ grade_id, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Grade not found');
      return { data: { message: 'Grade updated' } };
    }

    case 'grade/delete': {
      requireRole(user, 'teacher', 'admin');
      const { grade_id } = data;
      if (!grade_id) throw new AppError(400, 'grade_id required');

      const result = await col('grades').deleteOne({ grade_id, school_id: user.school_id });
      if (result.deletedCount === 0) throw new AppError(404, 'Grade not found');
      return { data: { message: 'Grade deleted' } };
    }

    // ─── Attendance ──────────────────────────────────────────────────────
    case 'attendance/mark': {
      requireRole(user, 'teacher', 'admin');
      const { student_id, date, status } = data;
      if (!student_id || !date || !status) throw new AppError(400, 'student_id, date, and status required');

      const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
      if (!student) throw new AppError(404, 'Student not found');

      const existing = await col('attendance').findOne({ student_id, date, school_id: user.school_id });
      if (existing) {
        await col('attendance').updateOne({ att_id: existing.att_id }, { $set: { status, marked_by: user.user_id } });
        return { data: { message: 'Attendance updated', att_id: existing.att_id } };
      }

      const attDoc = {
        att_id: `att_${shortId()}`,
        student_id,
        student_name: student.name,
        school_id: user.school_id,
        date,
        status,
        marked_by: user.user_id,
      };
      await col('attendance').insertOne(attDoc);
      return { data: clean(attDoc) };
    }

    case 'attendance/mark_bulk': {
      requireRole(user, 'teacher', 'admin');
      const { records } = data;
      if (!Array.isArray(records) || records.length === 0) throw new AppError(400, 'records array required');

      const results = [];
      for (const { student_id, date, status } of records) {
        if (!student_id || !date || !status) continue;

        const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
        if (!student) continue;

        const existing = await col('attendance').findOne({ student_id, date, school_id: user.school_id });
        if (existing) {
          await col('attendance').updateOne({ att_id: existing.att_id }, { $set: { status, marked_by: user.user_id } });
          results.push({ student_id, att_id: existing.att_id, updated: true });
        } else {
          const attDoc = {
            att_id: `att_${shortId()}`,
            student_id,
            student_name: student.name,
            school_id: user.school_id,
            date,
            status,
            marked_by: user.user_id,
          };
          await col('attendance').insertOne(attDoc);
          results.push({ student_id, att_id: attDoc.att_id, created: true });
        }
      }
      return { data: { message: `Processed ${results.length} records`, results } };
    }

    // ─── Goals ───────────────────────────────────────────────────────────
    case 'goal/create': {
      requireRole(user, 'teacher', 'admin');
      const { student_id, title, description, target_date, category } = data;
      if (!student_id || !title) throw new AppError(400, 'student_id and title required');

      const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
      if (!student) throw new AppError(404, 'Student not found');

      const goalDoc = {
        goal_id: `goal_${shortId()}`,
        student_id,
        student_name: student.name,
        teacher_id: user.user_id,
        teacher_name: user.name,
        school_id: user.school_id,
        title,
        description: description || '',
        target_date: target_date || null,
        category: category || 'academic',
        status: 'in_progress',
        progress: 0,
        created_at: new Date(),
      };
      await col('goals').insertOne(goalDoc);
      return { data: clean(goalDoc) };
    }

    case 'goal/update': {
      requireRole(user, 'teacher', 'admin', 'student');
      const { goal_id, ...fields } = data;
      if (!goal_id) throw new AppError(400, 'goal_id required');

      const update: any = {};
      for (const key of ['title', 'description', 'target_date', 'category', 'status', 'progress']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('goals').updateOne({ goal_id, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Goal not found');
      return { data: { message: 'Goal updated' } };
    }

    case 'goal/update_progress': {
      if (!user) throw new AppError(401, 'Authentication required');
      const { goal_id, progress, status } = data;
      if (!goal_id) throw new AppError(400, 'goal_id required');

      const update: any = {};
      if (progress !== undefined) update.progress = Math.min(100, Math.max(0, Number(progress)));
      if (status) update.status = status;
      if (update.progress === 100 && !status) update.status = 'completed';
      if (Object.keys(update).length === 0) throw new AppError(400, 'Provide progress or status');

      const result = await col('goals').updateOne({ goal_id, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Goal not found');
      return { data: { message: 'Goal updated' } };
    }

    case 'goal/delete': {
      requireRole(user, 'teacher', 'admin');
      const { goal_id } = data;
      if (!goal_id) throw new AppError(400, 'goal_id required');

      const result = await col('goals').deleteOne({ goal_id, school_id: user.school_id });
      if (result.deletedCount === 0) throw new AppError(404, 'Goal not found');
      return { data: { message: 'Goal deleted' } };
    }

    // ─── Schedule Slots ──────────────────────────────────────────────────
    case 'slot/create': {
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
      await col('schedule_slots').insertOne(slotDoc);
      return { data: clean(slotDoc) };
    }

    case 'slot/update': {
      requireRole(user, 'teacher');
      const { slot_id, ...fields } = data;
      if (!slot_id) throw new AppError(400, 'slot_id required');

      const update: any = {};
      for (const key of ['date', 'start_time', 'end_time', 'notes']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('schedule_slots').updateOne({ slot_id, teacher_id: user.user_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Slot not found');
      return { data: { message: 'Slot updated' } };
    }

    case 'slot/delete': {
      requireRole(user, 'teacher');
      const { slot_id } = data;
      if (!slot_id) throw new AppError(400, 'slot_id required');

      const slot = await col('schedule_slots').findOne({ slot_id, teacher_id: user.user_id });
      if (!slot) throw new AppError(404, 'Slot not found');
      if (slot.is_booked) throw new AppError(400, 'Cannot delete a booked slot');

      await col('schedule_slots').deleteOne({ slot_id });
      return { data: { message: 'Slot deleted' } };
    }

    // ─── Bookings ────────────────────────────────────────────────────────
    case 'booking/create': {
      requireRole(user, 'parent');
      const { slot_id, child_id, notes } = data;
      if (!slot_id) throw new AppError(400, 'slot_id required');

      const slot = await col('schedule_slots').findOne({ slot_id, school_id: user.school_id });
      if (!slot) throw new AppError(404, 'Slot not found');
      if (slot.is_booked) throw new AppError(400, 'Slot already booked');

      const teacher = await col('users').findOne({ user_id: slot.teacher_id });
      const child = child_id ? await col('users').findOne({ user_id: child_id }) : null;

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
      await col('bookings').insertOne(bookingDoc);
      await col('schedule_slots').updateOne({ slot_id }, { $set: { is_booked: true } });
      return { data: clean(bookingDoc) };
    }

    case 'booking/cancel': {
      if (!user) throw new AppError(401, 'Authentication required');
      const { booking_id } = data;
      if (!booking_id) throw new AppError(400, 'booking_id required');

      const booking = await col('bookings').findOne({ booking_id, school_id: user.school_id });
      if (!booking) throw new AppError(404, 'Booking not found');
      if (booking.parent_id !== user.user_id && booking.teacher_id !== user.user_id && user.role !== 'admin') {
        throw new AppError(403, 'Not authorized');
      }

      await col('bookings').updateOne({ booking_id }, { $set: { status: 'cancelled' } });
      await col('schedule_slots').updateOne({ slot_id: booking.slot_id }, { $set: { is_booked: false } });
      return { data: { message: 'Booking cancelled' } };
    }

    // ─── Announcements ───────────────────────────────────────────────────
    case 'announcement/create': {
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
      await col('announcements').insertOne(annDoc);
      return { data: clean(annDoc) };
    }

    case 'announcement/update': {
      requireRole(user, 'admin');
      const { ann_id, ...fields } = data;
      if (!ann_id) throw new AppError(400, 'ann_id required');

      const update: any = {};
      for (const key of ['title', 'content', 'priority', 'category']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('announcements').updateOne({ ann_id, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Announcement not found');
      return { data: { message: 'Announcement updated' } };
    }

    case 'announcement/delete': {
      requireRole(user, 'admin');
      const { ann_id } = data;
      if (!ann_id) throw new AppError(400, 'ann_id required');

      const result = await col('announcements').deleteOne({ ann_id, school_id: user.school_id });
      if (result.deletedCount === 0) throw new AppError(404, 'Announcement not found');
      return { data: { message: 'Announcement deleted' } };
    }

    // ─── Activities ──────────────────────────────────────────────────────
    case 'activity/create': {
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
      await col('activities').insertOne(actDoc);
      return { data: clean(actDoc) };
    }

    case 'activity/update': {
      requireRole(user, 'admin');
      const { activity_id, ...fields } = data;
      if (!activity_id) throw new AppError(400, 'activity_id required');

      const update: any = {};
      for (const key of ['title', 'description', 'date', 'location', 'category']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('activities').updateOne({ activity_id, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'Activity not found');
      return { data: { message: 'Activity updated' } };
    }

    case 'activity/delete': {
      requireRole(user, 'admin');
      const { activity_id } = data;
      if (!activity_id) throw new AppError(400, 'activity_id required');

      const result = await col('activities').deleteOne({ activity_id, school_id: user.school_id });
      if (result.deletedCount === 0) throw new AppError(404, 'Activity not found');
      await col('activity_rsvps').deleteMany({ activity_id });
      return { data: { message: 'Activity deleted' } };
    }

    case 'activity/rsvp': {
      if (!user) throw new AppError(401, 'Authentication required');
      const { activity_id } = data;
      if (!activity_id) throw new AppError(400, 'activity_id required');

      const existing = await col('activity_rsvps').findOne({ activity_id, user_id: user.user_id });
      if (existing) throw new AppError(400, 'Already RSVPd');

      await col('activity_rsvps').insertOne({ activity_id, user_id: user.user_id, name: user.name });
      await col('activities').updateOne({ activity_id }, { $inc: { rsvp_count: 1 } });
      return { data: { message: 'RSVP confirmed' } };
    }

    // ─── User Management ─────────────────────────────────────────────────
    case 'user/create': {
      requireRole(user, 'admin');
      const { email, password, name, role, subject, parent_id } = data;
      if (!email || !password || !name || !role) throw new AppError(400, 'email, password, name, role required');

      const existing = await col('users').findOne({ email: email.toLowerCase() });
      if (existing) throw new AppError(400, 'Email already registered');

      const userId = `user_${shortId()}`;
      const userDoc = {
        user_id: userId,
        email: email.toLowerCase(),
        name,
        role,
        school_id: user.school_id,
        subject: subject || null,
        parent_id: parent_id || null,
        password_hash: hashPassword(password),
        picture: null,
        created_at: new Date(),
      };
      await col('users').insertOne(userDoc);
      const { _id, password_hash: _ph, ...result } = userDoc as any;
      return { data: result };
    }

    case 'user/update': {
      requireRole(user, 'admin');
      const { user_id: targetId, ...fields } = data;
      if (!targetId) throw new AppError(400, 'user_id required');

      const update: any = {};
      for (const key of ['name', 'email', 'role', 'subject', 'parent_id']) {
        if (fields[key] !== undefined) update[key] = fields[key];
      }
      if (Object.keys(update).length === 0) throw new AppError(400, 'No fields to update');

      const result = await col('users').updateOne({ user_id: targetId, school_id: user.school_id }, { $set: update });
      if (result.matchedCount === 0) throw new AppError(404, 'User not found');
      return { data: { message: 'User updated' } };
    }

    case 'user/delete': {
      requireRole(user, 'admin');
      const { user_id: targetId } = data;
      if (!targetId) throw new AppError(400, 'user_id required');
      if (targetId === user.user_id) throw new AppError(400, 'Cannot delete yourself');

      const result = await col('users').deleteOne({ user_id: targetId, school_id: user.school_id });
      if (result.deletedCount === 0) throw new AppError(404, 'User not found');
      return { data: { message: 'User deleted' } };
    }

    // ─── Mentor Chat ─────────────────────────────────────────────────────
    case 'mentor/chat/new_session': {
      requireRole(user, 'student');
      requireTierFeature(school, 'mentorChat');
      const session = await createChatSession(user.user_id, user.school_id, data.title);
      return { data: session };
    }

    case 'mentor/chat/send': {
      requireRole(user, 'student');
      requireTierFeature(school, 'mentorChat');
      const { session_id, content } = data;
      if (!session_id || !content) throw new AppError(400, 'session_id and content required');

      const session = await col('mentor_chat_sessions').findOne({
        session_id,
        student_id: user.user_id,
      });
      if (!session) throw new AppError(404, 'Chat session not found');

      const reply = await sendMessage(session_id, user.user_id, user.school_id, content);
      return { data: { reply } };
    }

    // ─── Mentor Reports & Nudges ──────────────────────────────────────────
    case 'mentor/report/generate': {
      requireRole(user, 'student', 'teacher');
      requireTierFeature(school, 'mentorReports');
      const targetId = user.role === 'teacher' ? data.student_id : user.user_id;
      if (!targetId) throw new AppError(400, 'student_id required');

      const report = await generateReport(targetId, user.school_id, data.report_type || 'on_demand');
      return { data: report };
    }

    case 'mentor/nudge/read': {
      requireRole(user, 'student');
      requireTierFeature(school, 'mentorNudges');
      const { nudge_id } = data;
      if (!nudge_id) throw new AppError(400, 'nudge_id required');
      await markNudgeRead(nudge_id, user.user_id);
      return { data: { message: 'Nudge marked as read' } };
    }

    case 'mentor/nudge/generate': {
      requireRole(user, 'student');
      requireTierFeature(school, 'mentorNudges');
      const nudges = await generateNudgesForStudent(user.user_id, user.school_id);
      return { data: { nudges } };
    }

    // ─── Student Feed & Interests ─────────────────────────────────────────
    case 'student/interests/update': {
      requireRole(user, 'student');
      const { interests } = data;
      if (!Array.isArray(interests)) throw new AppError(400, 'interests array required');
      await updateStudentInterests(user.user_id, user.school_id, interests);
      return { data: { message: 'Interests updated' } };
    }

    case 'feed/interact': {
      requireRole(user, 'student');
      const { item_id, action: feedAction } = data;
      if (!item_id || !feedAction) throw new AppError(400, 'item_id and action required');
      if (!['viewed', 'liked', 'saved', 'dismissed'].includes(feedAction)) {
        throw new AppError(400, 'Invalid action');
      }
      await recordFeedInteraction(user.user_id, item_id, feedAction);
      return { data: { message: 'Interaction recorded' } };
    }

    case 'feed/generate': {
      requireRole(user, 'admin');
      requireTierFeature(school, 'aiFeedGeneration');
      const items = await generateFeedItems(user.school_id, data.interests, data.subjects);
      return { data: { items, count: items.length } };
    }

    // ─── Data Management ─────────────────────────────────────────────────
    case 'data/seed': {
      return await seedDemoData();
    }

    case 'data/reset': {
      const collections = ['schools', 'users', 'grades', 'attendance', 'goals', 'schedule_slots', 'bookings', 'announcements', 'activities', 'activity_rsvps', 'mentor_chat_sessions', 'mentor_chat_messages', 'mentor_reports', 'mentor_nudges', 'student_interests', 'feed_items', 'feed_interactions'];
      for (const c of collections) {
        try { await col(c).drop(); } catch {}
      }
      return { data: { message: 'All data cleared' } };
    }

    default:
      throw new AppError(404, `Unknown action: ${action}`);
  }
}

async function seedDemoData() {
  const collections = ['schools', 'users', 'grades', 'attendance', 'goals', 'schedule_slots', 'bookings', 'announcements', 'activities', 'activity_rsvps', 'mentor_chat_sessions', 'mentor_chat_messages', 'mentor_reports', 'mentor_nudges', 'student_interests', 'feed_items', 'feed_interactions'];
  for (const c of collections) {
    try { await col(c).drop(); } catch {}
  }

  await col('schools').insertOne({
    school_id: 'school_riverside',
    name: 'Riverside Academy',
    short_name: 'RA',
    brand_primary: '#4F46E5',
    brand_secondary: '#818CF8',
    logo_url: null,
    address: '123 Education Lane, Springfield',
    tenantType: TenantType.SCHOOL,
    subscription: {
      tier: TenantTier.AI_PLUS,
      startsAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 86_400_000).toISOString(),
      autoRenew: true,
    },
  });

  const pw = hashPassword('pass123');
  const users = [
    { user_id: 'user_alex', email: 'alex@riverside.edu', name: 'Alex Johnson', role: 'student', school_id: 'school_riverside', subject: 'Mathematics', parent_id: 'user_robert', password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_maya', email: 'maya@riverside.edu', name: 'Maya Patel', role: 'student', school_id: 'school_riverside', subject: null, parent_id: 'user_robert', password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_noah', email: 'noah@riverside.edu', name: 'Noah Williams', role: 'student', school_id: 'school_riverside', subject: null, parent_id: null, password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_robert', email: 'robert@riverside.edu', name: 'Robert Johnson', role: 'parent', school_id: 'school_riverside', subject: null, parent_id: null, password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_emily', email: 'emily@riverside.edu', name: 'Dr. Emily Chen', role: 'teacher', school_id: 'school_riverside', subject: 'Mathematics', parent_id: null, password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_james', email: 'james@riverside.edu', name: 'Mr. James Wilson', role: 'teacher', school_id: 'school_riverside', subject: 'Science', parent_id: null, password_hash: pw, picture: null, created_at: new Date() },
    { user_id: 'user_sarah', email: 'sarah@riverside.edu', name: 'Sarah Anderson', role: 'admin', school_id: 'school_riverside', subject: null, parent_id: null, password_hash: pw, picture: null, created_at: new Date() },
  ];
  await col('users').insertMany(users);

  const now = new Date();
  const grades = [
    { grade_id: 'grade_1', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_emily', school_id: 'school_riverside', subject: 'Mathematics', score: 88, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
    { grade_id: 'grade_2', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_james', school_id: 'school_riverside', subject: 'Science', score: 79, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
    { grade_id: 'grade_3', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_emily', school_id: 'school_riverside', subject: 'English', score: 92, max_score: 100, grade_type: 'assessment', term: 'Term 1', created_at: now },
    { grade_id: 'grade_4', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_james', school_id: 'school_riverside', subject: 'History', score: 85, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
    { grade_id: 'grade_5', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_emily', school_id: 'school_riverside', subject: 'Art', score: 95, max_score: 100, grade_type: 'project', term: 'Term 1', created_at: now },
    { grade_id: 'grade_6', student_id: 'user_maya', student_name: 'Maya Patel', teacher_id: 'user_emily', school_id: 'school_riverside', subject: 'Mathematics', score: 93, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
    { grade_id: 'grade_7', student_id: 'user_maya', student_name: 'Maya Patel', teacher_id: 'user_james', school_id: 'school_riverside', subject: 'Science', score: 91, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
    { grade_id: 'grade_8', student_id: 'user_noah', student_name: 'Noah Williams', teacher_id: 'user_emily', school_id: 'school_riverside', subject: 'Mathematics', score: 76, max_score: 100, grade_type: 'exam', term: 'Term 1', created_at: now },
  ];
  await col('grades').insertMany(grades);

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const attendance = [
    { att_id: 'att_1', student_id: 'user_alex', student_name: 'Alex Johnson', school_id: 'school_riverside', date: today, status: 'present', marked_by: 'user_emily' },
    { att_id: 'att_2', student_id: 'user_maya', student_name: 'Maya Patel', school_id: 'school_riverside', date: today, status: 'present', marked_by: 'user_emily' },
    { att_id: 'att_3', student_id: 'user_alex', student_name: 'Alex Johnson', school_id: 'school_riverside', date: yesterday, status: 'present', marked_by: 'user_emily' },
    { att_id: 'att_4', student_id: 'user_maya', student_name: 'Maya Patel', school_id: 'school_riverside', date: yesterday, status: 'absent', marked_by: 'user_emily' },
    { att_id: 'att_5', student_id: 'user_noah', student_name: 'Noah Williams', school_id: 'school_riverside', date: today, status: 'present', marked_by: 'user_james' },
  ];
  await col('attendance').insertMany(attendance);

  const goals = [
    { goal_id: 'goal_1', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_emily', teacher_name: 'Dr. Emily Chen', school_id: 'school_riverside', title: 'Master Algebra', description: 'Complete all algebra modules with 80%+ score', target_date: '2026-04-15', category: 'academic', status: 'in_progress', progress: 65, created_at: now },
    { goal_id: 'goal_2', student_id: 'user_alex', student_name: 'Alex Johnson', teacher_id: 'user_james', teacher_name: 'Mr. James Wilson', school_id: 'school_riverside', title: 'Science Project', description: 'Complete the volcano experiment and submit report', target_date: '2026-03-20', category: 'project', status: 'in_progress', progress: 40, created_at: now },
    { goal_id: 'goal_3', student_id: 'user_maya', student_name: 'Maya Patel', teacher_id: 'user_emily', teacher_name: 'Dr. Emily Chen', school_id: 'school_riverside', title: 'Reading Challenge', description: 'Read 10 books this semester', target_date: '2026-06-01', category: 'personal', status: 'in_progress', progress: 30, created_at: now },
  ];
  await col('goals').insertMany(goals);

  const futureDate1 = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  const futureDate2 = new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0];
  const futureDate3 = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const slots = [
    { slot_id: 'slot_1', teacher_id: 'user_emily', teacher_name: 'Dr. Emily Chen', school_id: 'school_riverside', date: futureDate1, start_time: '14:00', end_time: '15:00', notes: 'Math consultation', is_booked: true },
    { slot_id: 'slot_2', teacher_id: 'user_emily', teacher_name: 'Dr. Emily Chen', school_id: 'school_riverside', date: futureDate2, start_time: '10:00', end_time: '11:00', notes: 'Open office hours', is_booked: false },
    { slot_id: 'slot_3', teacher_id: 'user_james', teacher_name: 'Mr. James Wilson', school_id: 'school_riverside', date: futureDate3, start_time: '09:00', end_time: '10:00', notes: 'Science discussion', is_booked: false },
  ];
  await col('schedule_slots').insertMany(slots);

  const bookings = [
    { booking_id: 'booking_1', slot_id: 'slot_1', teacher_id: 'user_emily', teacher_name: 'Dr. Emily Chen', parent_id: 'user_robert', parent_name: 'Robert Johnson', child_id: 'user_alex', child_name: 'Alex Johnson', school_id: 'school_riverside', date: futureDate1, start_time: '14:00', end_time: '15:00', notes: 'Discuss Alex\'s math progress', status: 'confirmed', created_at: now },
  ];
  await col('bookings').insertMany(bookings);

  const announcements = [
    { ann_id: 'ann_1', school_id: 'school_riverside', title: 'Final Exam Schedule Released', content: 'The final examination schedule for Term 1 has been released. Please check the school portal. Exams begin March 15th.', priority: 'high', category: 'academic', date: new Date(Date.now() - 3 * 3600000).toISOString(), author_id: 'user_sarah', author_name: 'Sarah Anderson' },
    { ann_id: 'ann_2', school_id: 'school_riverside', title: 'Annual Sports Day - Register Now!', content: 'Sports Day on March 22nd. Register for track and field, swimming, basketball. Sign-up deadline: March 10th.', priority: 'medium', category: 'event', date: new Date(Date.now() - 24 * 3600000).toISOString(), author_id: 'user_sarah', author_name: 'Sarah Anderson' },
    { ann_id: 'ann_3', school_id: 'school_riverside', title: 'Parent-Teacher Conference Week', content: 'Book your slots for the upcoming parent-teacher conference. Available Feb 28 - Mar 5.', priority: 'high', category: 'meeting', date: new Date(Date.now() - 48 * 3600000).toISOString(), author_id: 'user_sarah', author_name: 'Sarah Anderson' },
  ];
  await col('announcements').insertMany(announcements);

  const activities = [
    { activity_id: 'act_1', school_id: 'school_riverside', title: 'Annual Science Fair', description: 'Showcase your science projects. Prizes for top 3 entries in each category.', date: '2026-03-05', location: 'Main Hall', category: 'academic', rsvp_count: 0 },
    { activity_id: 'act_2', school_id: 'school_riverside', title: 'Art & Culture Exhibition', description: 'Student artwork display and cultural performances.', date: '2026-03-10', location: 'Art Gallery', category: 'cultural', rsvp_count: 0 },
    { activity_id: 'act_3', school_id: 'school_riverside', title: 'Sports Day 2026', description: 'Inter-house sports competition. Events: running, swimming, basketball.', date: '2026-03-17', location: 'Sports Ground', category: 'sports', rsvp_count: 0 },
  ];
  await col('activities').insertMany(activities);

  // ─── Seed mentor & feed data ───────────────────────────────────────────
  const studentInterests = [
    { student_id: 'user_alex', school_id: 'school_riverside', interests: ['coding', 'mathematics', 'robotics', 'gaming'], updated_at: now },
    { student_id: 'user_maya', school_id: 'school_riverside', interests: ['reading', 'art', 'writing', 'music'], updated_at: now },
    { student_id: 'user_noah', school_id: 'school_riverside', interests: ['sports', 'science', 'photography'], updated_at: now },
  ];
  await col('student_interests').insertMany(studentInterests);

  const feedItems = [
    { item_id: 'feed_1', school_id: 'school_riverside', title: 'Build Your First Robot with Arduino', description: 'Step-by-step guide to building a simple obstacle-avoiding robot. Perfect for beginners interested in robotics and coding.', url: 'https://www.youtube.com/results?search_query=arduino+robot+tutorial', image_url: null, category: 'project', tags: ['robotics', 'coding', 'science'], source: 'ai_generated', created_at: now },
    { item_id: 'feed_2', school_id: 'school_riverside', title: 'The Math Behind Music: Exploring Patterns', description: 'Discover how mathematical ratios create musical harmony. A fascinating bridge between two seemingly different worlds.', url: 'https://www.khanacademy.org/math', image_url: null, category: 'academic', tags: ['mathematics', 'music', 'science'], source: 'ai_generated', created_at: now },
    { item_id: 'feed_3', school_id: 'school_riverside', title: 'Creative Writing Workshop: Short Story Masterclass', description: 'Learn the craft of short story writing from published authors. Includes writing prompts and peer review tips.', url: 'https://www.coursera.org/courses?query=creative+writing', image_url: null, category: 'skill', tags: ['writing', 'reading', 'art'], source: 'ai_generated', created_at: now },
    { item_id: 'feed_4', school_id: 'school_riverside', title: 'Physics of Sports: Why Curved Balls Curve', description: 'Explore the science behind your favorite sports. From the Magnus effect in football to the physics of a slam dunk.', url: 'https://www.youtube.com/results?search_query=physics+of+sports', image_url: null, category: 'hobby', tags: ['sports', 'science', 'physics'], source: 'ai_generated', created_at: now },
    { item_id: 'feed_5', school_id: 'school_riverside', title: 'Learn Python: 30-Day Challenge for Students', description: 'A structured daily challenge to learn Python programming from scratch. Build real projects by the end of the month.', url: 'https://www.codecademy.com/learn/learn-python-3', image_url: null, category: 'skill', tags: ['coding', 'mathematics', 'science'], source: 'ai_generated', created_at: now },
  ];
  await col('feed_items').insertMany(feedItems);

  return { data: { message: 'Demo data seeded successfully', school: 'Riverside Academy', users: users.length } };
}

export default router;
