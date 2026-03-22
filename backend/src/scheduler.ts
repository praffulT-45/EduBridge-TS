import { col } from './db';
import { generateNudgesForStudent } from './mentor/nudgeEngine';
import { generateReport } from './mentor/reportGenerator';
import { generateFeedItems } from './feed/feedGenerator';

let dailyTimer: ReturnType<typeof setInterval> | null = null;
let weeklyTimer: ReturnType<typeof setInterval> | null = null;
let feedTimer: ReturnType<typeof setInterval> | null = null;

async function getAllStudents() {
  return col('users').find({ role: 'student' }).project({ user_id: 1, school_id: 1 }).toArray();
}

async function getAllSchools() {
  return col('schools').find({}).project({ school_id: 1 }).toArray();
}

async function runDailyNudges() {
  console.log('[Scheduler] Running daily nudge scan...');
  try {
    const students = await getAllStudents();
    let count = 0;
    for (const s of students) {
      const nudges = await generateNudgesForStudent(s.user_id, s.school_id);
      count += nudges.length;
    }
    console.log(`[Scheduler] Generated ${count} nudges for ${students.length} students`);
  } catch (err) {
    console.error('[Scheduler] Daily nudge error:', err);
  }
}

async function runWeeklyReports() {
  console.log('[Scheduler] Running weekly report generation...');
  try {
    const students = await getAllStudents();
    let count = 0;
    for (const s of students) {
      try {
        await generateReport(s.user_id, s.school_id, 'weekly');
        count++;
      } catch (err) {
        console.error(`[Scheduler] Report error for ${s.user_id}:`, err);
      }
    }
    console.log(`[Scheduler] Generated ${count} weekly reports`);
  } catch (err) {
    console.error('[Scheduler] Weekly report error:', err);
  }
}

async function runFeedRefresh() {
  console.log('[Scheduler] Running feed refresh...');
  try {
    const schools = await getAllSchools();
    for (const s of schools) {
      try {
        await generateFeedItems(s.school_id);
      } catch (err) {
        console.error(`[Scheduler] Feed generation error for ${s.school_id}:`, err);
      }
    }
    console.log(`[Scheduler] Feed refreshed for ${schools.length} schools`);
  } catch (err) {
    console.error('[Scheduler] Feed refresh error:', err);
  }
}

const HOUR = 3600000;
const DAY = 24 * HOUR;

export function startScheduler() {
  console.log('[Scheduler] Starting scheduled jobs...');

  // Daily nudges — every 24 hours
  dailyTimer = setInterval(runDailyNudges, DAY);

  // Weekly reports — every 7 days
  weeklyTimer = setInterval(runWeeklyReports, 7 * DAY);

  // Feed refresh — every 2 days
  feedTimer = setInterval(runFeedRefresh, 2 * DAY);

  // Run nudges once on startup (after a short delay for DB warmup)
  setTimeout(runDailyNudges, 5000);
}

export function stopScheduler() {
  if (dailyTimer) clearInterval(dailyTimer);
  if (weeklyTimer) clearInterval(weeklyTimer);
  if (feedTimer) clearInterval(feedTimer);
}
