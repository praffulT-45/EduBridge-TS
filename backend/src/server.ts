import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

import { PORT } from './config';
import { connectDB, col } from './db';
import { authMiddleware, hashPassword, verifyPassword, createToken, AuthUser } from './auth';
import { shortId, clean, cleanList } from './utils';
import { startScheduler } from './scheduler';

// ─── Consolidated route modules ──────────────────────────────────────────────
import pageFetchRouter from './routes/pageFetch';
import actionViewRouter from './routes/actionView';
import userStateRouter from './routes/userState';

const app = express();
app.use(cors());
app.use(express.json());

// ═══════════════════════════════════════════════════════════════════════════════
// CONSOLIDATED API ROUTES (new pattern: page/fetch, action/view, user/state)
// ═══════════════════════════════════════════════════════════════════════════════
app.use('/api', pageFetchRouter);
app.use('/api', actionViewRouter);
app.use('/api', userStateRouter);

// ═══════════════════════════════════════════════════════════════════════════════
// LEGACY REST ROUTES (kept for backward compatibility)
// ═══════════════════════════════════════════════════════════════════════════════

const router = express.Router();

// ─── Health ─────────────────────────────────────────────────────────────────────
router.get('/', (_req: Request, res: Response) => {
  res.json({ status: 'ok', app: 'EduBridge API', version: '3.0.0', stack: 'TypeScript/Express.js' });
});

// ─── Schools ────────────────────────────────────────────────────────────────────
router.get('/schools', async (_req: Request, res: Response) => {
  const schools = await col('schools').find({}).project({ _id: 0 }).toArray();
  res.json(schools);
});

// ─── Auth: Login ────────────────────────────────────────────────────────────────
router.post('/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ detail: 'Email and password required' });

  const user = await col('users').findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ detail: 'Invalid credentials' });
  if (!verifyPassword(password, user.password_hash)) return res.status(401).json({ detail: 'Invalid credentials' });

  const school = await col('schools').findOne({ school_id: user.school_id });
  const token = createToken(user.user_id, user.role, user.school_id);

  const { _id, password_hash, ...userData } = user;
  const schoolData = school ? clean(school) : null;
  res.json({ access_token: token, user: userData, school: schoolData });
});

// ─── Auth: Register ─────────────────────────────────────────────────────────────
router.post('/auth/register', async (req: Request, res: Response) => {
  const { email, password, name, role, school_id } = req.body;
  if (!email || !password || !name || !role || !school_id) {
    return res.status(400).json({ detail: 'All fields required' });
  }
  if (!['student', 'parent', 'teacher', 'admin'].includes(role)) {
    return res.status(400).json({ detail: 'Invalid role' });
  }

  const existing = await col('users').findOne({ email: email.toLowerCase() });
  if (existing) return res.status(400).json({ detail: 'Email already registered' });

  const school = await col('schools').findOne({ school_id });
  if (!school) return res.status(400).json({ detail: 'School not found' });

  const userId = `user_${shortId()}`;
  const userDoc = {
    user_id: userId,
    email: email.toLowerCase(),
    name,
    role,
    school_id,
    subject: req.body.subject || null,
    parent_id: req.body.parent_id || null,
    password_hash: hashPassword(password),
    picture: null,
    created_at: new Date(),
  };
  await col('users').insertOne(userDoc);

  const token = createToken(userId, role, school_id);
  const { _id, password_hash: _ph, ...userData } = userDoc as any;
  res.json({ access_token: token, user: userData, school: clean(school) });
});

// ─── Auth: Google OAuth Callback ────────────────────────────────────────────────
router.post('/auth/google/callback', async (req: Request, res: Response) => {
  const { credential, school_id } = req.body;
  if (!credential) return res.status(400).json({ detail: 'Google credential required' });

  try {
    const parts = credential.split('.');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
    const email = payload.email;
    const name = payload.name || email.split('@')[0];
    const picture = payload.picture || null;

    let user: any = await col('users').findOne({ email: email.toLowerCase() });
    let school: any = null;

    if (user) {
      school = await col('schools').findOne({ school_id: user.school_id });
      if (picture) await col('users').updateOne({ user_id: user.user_id }, { $set: { picture } });
    } else {
      const targetSchool = school_id || 'school_riverside';
      school = await col('schools').findOne({ school_id: targetSchool });
      if (!school) return res.status(400).json({ detail: 'School not found' });

      const userId = `user_${shortId()}`;
      user = {
        user_id: userId,
        email: email.toLowerCase(),
        name,
        role: 'student',
        school_id: targetSchool,
        subject: null,
        parent_id: null,
        password_hash: hashPassword(uuidv4()),
        picture,
        created_at: new Date(),
      };
      await col('users').insertOne(user);
    }

    const token = createToken(user.user_id, user.role, user.school_id);
    const { _id, password_hash: _ph, ...userData } = user as any;
    res.json({ access_token: token, user: userData, school: clean(school) });
  } catch (err) {
    return res.status(400).json({ detail: 'Invalid Google credential' });
  }
});

// ─── Seed Demo Data ─────────────────────────────────────────────────────────────
router.post('/seed', async (_req: Request, res: Response) => {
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

  // Seed mentor & feed data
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

  res.json({ message: 'Demo data seeded successfully', school: 'Riverside Academy', users: users.length });
});

// ─── Reset ──────────────────────────────────────────────────────────────────────
router.post('/reset', async (_req: Request, res: Response) => {
  const collections = ['schools', 'users', 'grades', 'attendance', 'goals', 'schedule_slots', 'bookings', 'announcements', 'activities', 'activity_rsvps', 'mentor_chat_sessions', 'mentor_chat_messages', 'mentor_reports', 'mentor_nudges', 'student_interests', 'feed_items', 'feed_interactions'];
  for (const c of collections) {
    try { await col(c).drop(); } catch {}
  }
  res.json({ message: 'All data cleared' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD ENDPOINTS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/dashboard/student', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'student') return res.status(403).json({ detail: 'Student access only' });

  const grades = await col('grades').find({ student_id: user.user_id }).project({ _id: 0 }).toArray();
  const allAtt = await col('attendance').find({ student_id: user.user_id }).project({ _id: 0 }).toArray();
  const goals = await col('goals').find({ student_id: user.user_id, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray();
  const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray();

  const avgGrade = grades.length > 0 ? grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length : 0;
  const presentCount = allAtt.filter(a => a.status === 'present').length;
  const attRate = allAtt.length > 0 ? (presentCount / allAtt.length) * 100 : 0;

  const today_schedule = [
    { time: '08:00', subject: 'Mathematics', room: 'Room 101', teacher: 'Dr. Emily Chen' },
    { time: '09:15', subject: 'Science', room: 'Lab 203', teacher: 'Mr. James Wilson' },
    { time: '10:30', subject: 'English', room: 'Room 105', teacher: 'Ms. Sarah Brown' },
    { time: '12:00', subject: 'Lunch Break', room: 'Cafeteria', teacher: '' },
    { time: '13:00', subject: 'History', room: 'Room 204', teacher: 'Mr. David Lee' },
    { time: '14:15', subject: 'Art', room: 'Art Studio', teacher: 'Ms. Lisa Park' },
  ];

  res.json({
    stats: {
      average_grade: Math.round(avgGrade * 10) / 10,
      attendance_rate: Math.round(attRate * 10) / 10,
      active_goals: goals.length,
    },
    today_schedule,
    recent_grades: grades.slice(-5).reverse(),
    active_goals: goals,
    recent_announcements: announcements,
  });
});

router.get('/dashboard/teacher', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'teacher') return res.status(403).json({ detail: 'Teacher access only' });

  const students = await col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
  const today = new Date().toISOString().split('T')[0];
  const todayAtt = await col('attendance').find({ school_id: user.school_id, date: today }).project({ _id: 0 }).toArray();
  const activeGoals = await col('goals').find({ teacher_id: user.user_id, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray();
  const bookings = await col('bookings').find({ teacher_id: user.user_id, status: { $ne: 'cancelled' } }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray();
  const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray();

  res.json({
    stats: {
      total_students: students.length,
      today_attendance_count: todayAtt.filter(a => a.status === 'present').length,
      active_goals: activeGoals.length,
      upcoming_meetings: bookings.length,
    },
    students,
    recent_goals: activeGoals,
    upcoming_bookings: bookings,
    recent_announcements: announcements,
  });
});

router.get('/dashboard/parent', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'parent') return res.status(403).json({ detail: 'Parent access only' });

  const children = await col('users').find({ parent_id: user.user_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();

  const childSummaries = [];
  for (const child of children) {
    const grades = await col('grades').find({ student_id: child.user_id }).toArray();
    const att = await col('attendance').find({ student_id: child.user_id }).toArray();
    const goals = await col('goals').find({ student_id: child.user_id, status: { $ne: 'completed' } }).toArray();

    const avgGrade = grades.length > 0 ? grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length : 0;
    const presentCount = att.filter(a => a.status === 'present').length;
    const attRate = att.length > 0 ? (presentCount / att.length) * 100 : 0;

    childSummaries.push({
      user_id: child.user_id,
      name: child.name,
      avg_grade: Math.round(avgGrade * 10) / 10,
      attendance_rate: Math.round(attRate * 10) / 10,
      active_goals: goals.length,
    });
  }

  const bookings = await col('bookings').find({ parent_id: user.user_id, status: { $ne: 'cancelled' } }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray();
  const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray();

  res.json({ children: childSummaries, upcoming_bookings: bookings, recent_announcements: announcements });
});

router.get('/dashboard/admin', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Admin access only' });

  const sid = user.school_id;
  const today = new Date().toISOString().split('T')[0];
  const totalStudents = await col('users').countDocuments({ school_id: sid, role: 'student' });
  const totalTeachers = await col('users').countDocuments({ school_id: sid, role: 'teacher' });
  const totalParents = await col('users').countDocuments({ school_id: sid, role: 'parent' });
  const todayAtt = await col('attendance').countDocuments({ school_id: sid, date: today, status: 'present' });

  const announcements = await col('announcements').find({ school_id: sid }).sort({ date: -1 }).limit(5).project({ _id: 0 }).toArray();
  const activities = await col('activities').find({ school_id: sid }).sort({ date: 1 }).limit(5).project({ _id: 0 }).toArray();

  res.json({
    stats: { total_students: totalStudents, total_teachers: totalTeachers, total_parents: totalParents, today_attendance: todayAtt },
    recent_announcements: announcements,
    upcoming_activities: activities,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// GRADES CRUD (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/grades', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const studentId = (req.query.student_id as string) || (user.role === 'student' ? user.user_id : null);
  const query: any = { school_id: user.school_id };
  if (studentId) query.student_id = studentId;
  const grades = await col('grades').find(query).project({ _id: 0 }).toArray();
  res.json(grades);
});

router.post('/grades', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Only teachers/admins can create grades' });

  const { student_id, subject, score, max_score, grade_type, term } = req.body;
  if (!student_id || !subject || score === undefined) return res.status(400).json({ detail: 'student_id, subject, and score are required' });

  const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
  if (!student) return res.status(404).json({ detail: 'Student not found' });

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
  res.json(clean(gradeDoc));
});

router.put('/grades/:gradeId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Access denied' });

  const update: any = {};
  for (const key of ['subject', 'score', 'max_score', 'grade_type', 'term']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('grades').updateOne({ grade_id: req.params.gradeId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Grade not found' });
  res.json({ message: 'Grade updated' });
});

router.delete('/grades/:gradeId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Access denied' });

  const result = await col('grades').deleteOne({ grade_id: req.params.gradeId, school_id: user.school_id });
  if (result.deletedCount === 0) return res.status(404).json({ detail: 'Grade not found' });
  res.json({ message: 'Grade deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/attendance', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const query: any = { school_id: user.school_id };
  if (user.role === 'student') query.student_id = user.user_id;
  if (req.query.student_id) query.student_id = req.query.student_id;
  if (req.query.date) query.date = req.query.date;
  const records = await col('attendance').find(query).sort({ date: -1 }).project({ _id: 0 }).toArray();
  res.json(records);
});

router.post('/attendance', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Only teachers/admins can mark attendance' });

  const { student_id, date, status } = req.body;
  if (!student_id || !date || !status) return res.status(400).json({ detail: 'student_id, date, and status required' });

  const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
  if (!student) return res.status(404).json({ detail: 'Student not found' });

  const existing = await col('attendance').findOne({ student_id, date, school_id: user.school_id });
  if (existing) {
    await col('attendance').updateOne({ att_id: existing.att_id }, { $set: { status, marked_by: user.user_id } });
    return res.json({ message: 'Attendance updated', att_id: existing.att_id });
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
  res.json(clean(attDoc));
});

// ═══════════════════════════════════════════════════════════════════════════════
// GOALS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/goals', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const query: any = { school_id: user.school_id };
  if (user.role === 'student') query.student_id = user.user_id;
  else if (user.role === 'teacher') query.teacher_id = user.user_id;
  else if (user.role === 'parent') {
    const children = await col('users').find({ parent_id: user.user_id }).project({ user_id: 1 }).toArray();
    query.student_id = { $in: children.map(c => c.user_id) };
  }
  if (req.query.student_id) query.student_id = req.query.student_id;
  const goals = await col('goals').find(query).project({ _id: 0 }).toArray();
  res.json(goals);
});

router.post('/goals', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Only teachers/admins can create goals' });

  const { student_id, title, description, target_date, category } = req.body;
  if (!student_id || !title) return res.status(400).json({ detail: 'student_id and title required' });

  const student = await col('users').findOne({ user_id: student_id, school_id: user.school_id });
  if (!student) return res.status(404).json({ detail: 'Student not found' });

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
  res.json(clean(goalDoc));
});

router.put('/goals/:goalId/progress', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { progress, status } = req.body;

  const update: any = {};
  if (progress !== undefined) update.progress = Math.min(100, Math.max(0, Number(progress)));
  if (status) update.status = status;
  if (update.progress === 100 && !status) update.status = 'completed';

  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'Provide progress or status' });

  const result = await col('goals').updateOne({ goal_id: req.params.goalId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Goal not found' });
  res.json({ message: 'Goal updated' });
});

router.put('/goals/:goalId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin', 'student'].includes(user.role)) return res.status(403).json({ detail: 'Access denied' });

  const update: any = {};
  for (const key of ['title', 'description', 'target_date', 'category', 'status', 'progress']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('goals').updateOne({ goal_id: req.params.goalId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Goal not found' });
  res.json({ message: 'Goal updated' });
});

router.delete('/goals/:goalId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Access denied' });

  const result = await col('goals').deleteOne({ goal_id: req.params.goalId, school_id: user.school_id });
  if (result.deletedCount === 0) return res.status(404).json({ detail: 'Goal not found' });
  res.json({ message: 'Goal deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// SCHEDULE SLOTS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/schedule/slots', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const query: any = { school_id: user.school_id };
  if (user.role === 'teacher') query.teacher_id = user.user_id;
  if (req.query.teacher_id) query.teacher_id = req.query.teacher_id;
  const slots = await col('schedule_slots').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
  res.json(slots);
});

router.post('/schedule/slots', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'teacher') return res.status(403).json({ detail: 'Only teachers can create slots' });

  const { date, start_time, end_time, notes } = req.body;
  if (!date || !start_time || !end_time) return res.status(400).json({ detail: 'date, start_time, end_time required' });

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
  res.json(clean(slotDoc));
});

router.put('/schedule/slots/:slotId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'teacher') return res.status(403).json({ detail: 'Only teachers can update slots' });

  const update: any = {};
  for (const key of ['date', 'start_time', 'end_time', 'notes']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('schedule_slots').updateOne({ slot_id: req.params.slotId, teacher_id: user.user_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Slot not found' });
  res.json({ message: 'Slot updated' });
});

router.delete('/schedule/slots/:slotId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'teacher') return res.status(403).json({ detail: 'Only teachers can delete slots' });

  const slot = await col('schedule_slots').findOne({ slot_id: req.params.slotId, teacher_id: user.user_id });
  if (!slot) return res.status(404).json({ detail: 'Slot not found' });
  if (slot.is_booked) return res.status(400).json({ detail: 'Cannot delete a booked slot' });

  await col('schedule_slots').deleteOne({ slot_id: req.params.slotId });
  res.json({ message: 'Slot deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// BOOKINGS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/bookings', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const query: any = { school_id: user.school_id };
  if (user.role === 'parent') query.parent_id = user.user_id;
  else if (user.role === 'teacher') query.teacher_id = user.user_id;
  const bookings = await col('bookings').find(query).sort({ date: 1 }).project({ _id: 0 }).toArray();
  res.json(bookings);
});

router.post('/bookings', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'parent') return res.status(403).json({ detail: 'Only parents can book' });

  const { slot_id, teacher_id, child_id, notes } = req.body;
  if (!slot_id) return res.status(400).json({ detail: 'slot_id required' });

  const slot = await col('schedule_slots').findOne({ slot_id, school_id: user.school_id });
  if (!slot) return res.status(404).json({ detail: 'Slot not found' });
  if (slot.is_booked) return res.status(400).json({ detail: 'Slot already booked' });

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
  res.json(clean(bookingDoc));
});

router.put('/bookings/:bookingId/cancel', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const booking = await col('bookings').findOne({ booking_id: req.params.bookingId, school_id: user.school_id });
  if (!booking) return res.status(404).json({ detail: 'Booking not found' });
  if (booking.parent_id !== user.user_id && booking.teacher_id !== user.user_id && user.role !== 'admin') {
    return res.status(403).json({ detail: 'Not authorized' });
  }

  await col('bookings').updateOne({ booking_id: req.params.bookingId }, { $set: { status: 'cancelled' } });
  await col('schedule_slots').updateOne({ slot_id: booking.slot_id }, { $set: { is_booked: false } });
  res.json({ message: 'Booking cancelled' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ANNOUNCEMENTS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/announcements', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const announcements = await col('announcements').find({ school_id: user.school_id }).sort({ date: -1 }).project({ _id: 0 }).toArray();
  res.json(announcements);
});

router.post('/announcements', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can post announcements' });

  const { title, content, priority, category } = req.body;
  if (!title || !content) return res.status(400).json({ detail: 'Title and content required' });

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
  res.json(clean(annDoc));
});

router.put('/announcements/:annId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can update announcements' });

  const update: any = {};
  for (const key of ['title', 'content', 'priority', 'category']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('announcements').updateOne({ ann_id: req.params.annId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Announcement not found' });
  res.json({ message: 'Announcement updated' });
});

router.delete('/announcements/:annId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can delete announcements' });

  const result = await col('announcements').deleteOne({ ann_id: req.params.annId, school_id: user.school_id });
  if (result.deletedCount === 0) return res.status(404).json({ detail: 'Announcement not found' });
  res.json({ message: 'Announcement deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ACTIVITIES (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/activities', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const activities = await col('activities').find({ school_id: user.school_id }).sort({ date: 1 }).project({ _id: 0 }).toArray();
  res.json(activities);
});

router.post('/activities', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can create activities' });

  const { title, description, date, location, category } = req.body;
  if (!title || !date) return res.status(400).json({ detail: 'Title and date required' });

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
  res.json(clean(actDoc));
});

router.post('/activities/:activityId/rsvp', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const existing = await col('activity_rsvps').findOne({ activity_id: req.params.activityId, user_id: user.user_id });
  if (existing) return res.status(400).json({ detail: 'Already RSVPd' });

  await col('activity_rsvps').insertOne({ activity_id: req.params.activityId, user_id: user.user_id, name: user.name });
  await col('activities').updateOne({ activity_id: req.params.activityId }, { $inc: { rsvp_count: 1 } });
  res.json({ message: 'RSVP confirmed' });
});

router.put('/activities/:activityId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can update activities' });

  const update: any = {};
  for (const key of ['title', 'description', 'date', 'location', 'category']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('activities').updateOne({ activity_id: req.params.activityId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'Activity not found' });
  res.json({ message: 'Activity updated' });
});

router.delete('/activities/:activityId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can delete activities' });

  const result = await col('activities').deleteOne({ activity_id: req.params.activityId, school_id: user.school_id });
  if (result.deletedCount === 0) return res.status(404).json({ detail: 'Activity not found' });
  await col('activity_rsvps').deleteMany({ activity_id: req.params.activityId });
  res.json({ message: 'Activity deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// PEOPLE LISTS (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/students', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!['teacher', 'admin'].includes(user.role)) return res.status(403).json({ detail: 'Access denied' });
  const students = await col('users').find({ school_id: user.school_id, role: 'student' }).project({ _id: 0, password_hash: 0 }).toArray();
  res.json(students);
});

router.get('/teachers', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const teachers = await col('users').find({ school_id: user.school_id, role: 'teacher' }).project({ _id: 0, password_hash: 0 }).toArray();
  res.json(teachers);
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN USER MANAGEMENT (legacy)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/users', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can manage users' });
  const users = await col('users').find({ school_id: user.school_id }).project({ _id: 0, password_hash: 0 }).toArray();
  res.json(users);
});

router.post('/users', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can create users' });

  const { email, password, name, role, subject, parent_id } = req.body;
  if (!email || !password || !name || !role) return res.status(400).json({ detail: 'email, password, name, role required' });

  const existing = await col('users').findOne({ email: email.toLowerCase() });
  if (existing) return res.status(400).json({ detail: 'Email already registered' });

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
  res.json(result);
});

router.put('/users/:userId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can update users' });

  const update: any = {};
  for (const key of ['name', 'email', 'role', 'subject', 'parent_id']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (Object.keys(update).length === 0) return res.status(400).json({ detail: 'No fields to update' });

  const result = await col('users').updateOne({ user_id: req.params.userId, school_id: user.school_id }, { $set: update });
  if (result.matchedCount === 0) return res.status(404).json({ detail: 'User not found' });
  res.json({ message: 'User updated' });
});

router.delete('/users/:userId', authMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== 'admin') return res.status(403).json({ detail: 'Only admins can delete users' });
  if (req.params.userId === user.user_id) return res.status(400).json({ detail: 'Cannot delete yourself' });

  const result = await col('users').deleteOne({ user_id: req.params.userId, school_id: user.school_id });
  if (result.deletedCount === 0) return res.status(404).json({ detail: 'User not found' });
  res.json({ message: 'User deleted' });
});

// ═══════════════════════════════════════════════════════════════════════════════
// MOUNT & START
// ═══════════════════════════════════════════════════════════════════════════════

app.use('/api', router);

async function start() {
  await connectDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduBridge API (TypeScript/Express.js) running on http://0.0.0.0:${PORT}`);
    startScheduler();
  });
}

start().catch(console.error);
