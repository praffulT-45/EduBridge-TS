import { userRepo } from './repos/userRepo';
import { schoolRepo } from './repos/schoolRepo';
import { generateNudgesForStudent } from './mentor/nudgeEngine';
import { generateReport } from './mentor/reportGenerator';
import { generateFeedItems } from './feed/feedGenerator';

let dailyTimer: ReturnType<typeof setInterval> | null = null;
let weeklyTimer: ReturnType<typeof setInterval> | null = null;
let feedTimer: ReturnType<typeof setInterval> | null = null;

async function runDailyNudges() {
  console.log('[Scheduler] Running daily nudge scan...');
  try {
    const students = await userRepo.findAllStudentsSlim();
    let count = 0;
    for (const s of students) {
      const nudges = await generateNudgesForStudent((s as any).user_id, (s as any).school_id);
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
    const students = await userRepo.findAllStudentsSlim();
    let count = 0;
    for (const s of students) {
      try {
        await generateReport((s as any).user_id, (s as any).school_id, 'weekly');
        count++;
      } catch (err) {
        console.error(`[Scheduler] Report error for ${(s as any).user_id}:`, err);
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
    const schools = await schoolRepo.findAllSlim();
    for (const s of schools) {
      try {
        await generateFeedItems((s as any).school_id);
      } catch (err) {
        console.error(`[Scheduler] Feed generation error for ${(s as any).school_id}:`, err);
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

  dailyTimer = setInterval(runDailyNudges, DAY);
  weeklyTimer = setInterval(runWeeklyReports, 7 * DAY);
  feedTimer = setInterval(runFeedRefresh, 2 * DAY);

  setTimeout(runDailyNudges, 5000);
}

export function stopScheduler() {
  if (dailyTimer) clearInterval(dailyTimer);
  if (weeklyTimer) clearInterval(weeklyTimer);
  if (feedTimer) clearInterval(feedTimer);
}
