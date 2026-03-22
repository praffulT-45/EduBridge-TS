import { col } from '../db';
import { hashPassword } from '../auth';
import { AppError } from '../shared/errors';
import { requireRole } from '../shared/guards';
import { TenantType, TenantTier } from '@edubridge/aapi-models';
import type { AuthUser } from '../shared/types';

const ALL_COLLECTIONS = [
  'schools', 'users', 'grades', 'attendance', 'goals', 'schedule_slots', 'bookings',
  'announcements', 'activities', 'activity_rsvps', 'mentor_chat_sessions',
  'mentor_chat_messages', 'mentor_reports', 'mentor_nudges', 'student_interests',
  'feed_items', 'feed_interactions',
];

export const seedService = {
  async seed(user: AuthUser | null) {
    if (user) requireRole(user, 'admin');
    if (process.env.NODE_ENV === 'production') throw new AppError(403, 'Seed is disabled in production');

    for (const c of ALL_COLLECTIONS) {
      try { await col(c).drop(); } catch { /* may not exist */ }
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

    const studentInterests = [
      { student_id: 'user_alex', school_id: 'school_riverside', interests: ['coding', 'mathematics', 'robotics', 'gaming'], updated_at: now },
      { student_id: 'user_maya', school_id: 'school_riverside', interests: ['reading', 'art', 'writing', 'music'], updated_at: now },
      { student_id: 'user_noah', school_id: 'school_riverside', interests: ['sports', 'science', 'photography'], updated_at: now },
    ];
    await col('student_interests').insertMany(studentInterests);

    const feedItems = [
      { item_id: 'feed_1', school_id: 'school_riverside', title: 'Build Your First Robot with Arduino', description: 'Step-by-step guide to building a simple obstacle-avoiding robot.', url: 'https://www.youtube.com/results?search_query=arduino+robot+tutorial', image_url: null, category: 'project', tags: ['robotics', 'coding', 'science'], source: 'ai_generated', created_at: now },
      { item_id: 'feed_2', school_id: 'school_riverside', title: 'The Math Behind Music: Exploring Patterns', description: 'Discover how mathematical ratios create musical harmony.', url: 'https://www.khanacademy.org/math', image_url: null, category: 'academic', tags: ['mathematics', 'music', 'science'], source: 'ai_generated', created_at: now },
      { item_id: 'feed_3', school_id: 'school_riverside', title: 'Creative Writing Workshop: Short Story Masterclass', description: 'Learn the craft of short story writing from published authors.', url: 'https://www.coursera.org/courses?query=creative+writing', image_url: null, category: 'skill', tags: ['writing', 'reading', 'art'], source: 'ai_generated', created_at: now },
      { item_id: 'feed_4', school_id: 'school_riverside', title: 'Physics of Sports: Why Curved Balls Curve', description: 'Explore the science behind your favorite sports.', url: 'https://www.youtube.com/results?search_query=physics+of+sports', image_url: null, category: 'hobby', tags: ['sports', 'science', 'physics'], source: 'ai_generated', created_at: now },
      { item_id: 'feed_5', school_id: 'school_riverside', title: 'Learn Python: 30-Day Challenge for Students', description: 'A structured daily challenge to learn Python programming.', url: 'https://www.codecademy.com/learn/learn-python-3', image_url: null, category: 'skill', tags: ['coding', 'mathematics', 'science'], source: 'ai_generated', created_at: now },
    ];
    await col('feed_items').insertMany(feedItems);

    return { message: 'Demo data seeded successfully', school: 'Riverside Academy', users: users.length };
  },

  async reset(user: AuthUser | null) {
    if (user) requireRole(user, 'admin');
    if (process.env.NODE_ENV === 'production') throw new AppError(403, 'Reset is disabled in production');

    for (const c of ALL_COLLECTIONS) {
      try { await col(c).drop(); } catch { /* may not exist */ }
    }
    return { message: 'All data cleared' };
  },
};
