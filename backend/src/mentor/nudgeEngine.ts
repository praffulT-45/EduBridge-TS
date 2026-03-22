import { col } from '../db';
import { shortId } from '../utils';

export type NudgeType = 'progress_check' | 'goal_reminder' | 'attendance_alert' | 'encouragement';

interface Nudge {
  nudge_id: string;
  student_id: string;
  school_id: string;
  type: NudgeType;
  content: string;
  is_read: boolean;
  created_at: Date;
}

export async function generateNudgesForStudent(studentId: string, schoolId: string): Promise<Nudge[]> {
  const nudges: Nudge[] = [];

  const [goals, attendance, grades] = await Promise.all([
    col('goals').find({ student_id: studentId, school_id: schoolId, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray(),
    col('attendance').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray(),
    col('grades').find({ student_id: studentId, school_id: schoolId }).sort({ created_at: -1 }).limit(5).project({ _id: 0 }).toArray(),
  ]);

  const now = new Date();

  // Overdue goals
  for (const goal of goals) {
    if (goal.target_date && new Date(goal.target_date) < now) {
      nudges.push(makeNudge(studentId, schoolId, 'goal_reminder',
        `Your goal "${goal.title}" was due on ${goal.target_date}. It's at ${goal.progress}% — would you like to update your progress or adjust the deadline?`));
    }
  }

  // Stalled goals (no progress in a while)
  for (const goal of goals) {
    if (goal.progress > 0 && goal.progress < 100 && goal.target_date) {
      const daysLeft = Math.ceil((new Date(goal.target_date).getTime() - now.getTime()) / 86400000);
      if (daysLeft > 0 && daysLeft <= 7 && goal.progress < 50) {
        nudges.push(makeNudge(studentId, schoolId, 'progress_check',
          `"${goal.title}" is due in ${daysLeft} day${daysLeft === 1 ? '' : 's'} and you're at ${goal.progress}%. Let's make a plan to catch up!`));
      }
    }
  }

  // Attendance alerts
  const presentCount = attendance.filter(a => a.status === 'present').length;
  const attRate = attendance.length > 0 ? (presentCount / attendance.length) * 100 : 100;
  if (attRate < 80 && attendance.length >= 5) {
    nudges.push(makeNudge(studentId, schoolId, 'attendance_alert',
      `Your attendance rate is ${Math.round(attRate)}%. Regular attendance makes a big difference — every day counts!`));
  }

  // Encouragement for good recent grades
  if (grades.length > 0) {
    const recentAvg = grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length;
    if (recentAvg >= 85) {
      nudges.push(makeNudge(studentId, schoolId, 'encouragement',
        `Amazing work! Your recent grades average ${Math.round(recentAvg)}%. Keep up the excellent effort!`));
    }
  }

  // Dedupe: don't send same type twice in 24h
  const recentNudges = await col('mentor_nudges')
    .find({
      student_id: studentId,
      created_at: { $gte: new Date(Date.now() - 24 * 3600000) },
    })
    .project({ type: 1 })
    .toArray();
  const recentTypes = new Set(recentNudges.map(n => n.type));

  const freshNudges = nudges.filter(n => !recentTypes.has(n.type));

  if (freshNudges.length > 0) {
    await col('mentor_nudges').insertMany(freshNudges);
  }

  return freshNudges;
}

export async function getUnreadNudges(studentId: string, schoolId: string) {
  return col('mentor_nudges')
    .find({ student_id: studentId, school_id: schoolId, is_read: false })
    .sort({ created_at: -1 })
    .limit(10)
    .project({ _id: 0 })
    .toArray();
}

export async function markNudgeRead(nudgeId: string, studentId: string) {
  await col('mentor_nudges').updateOne(
    { nudge_id: nudgeId, student_id: studentId },
    { $set: { is_read: true } },
  );
}

function makeNudge(studentId: string, schoolId: string, type: NudgeType, content: string): Nudge {
  return {
    nudge_id: `nudge_${shortId()}`,
    student_id: studentId,
    school_id: schoolId,
    type,
    content,
    is_read: false,
    created_at: new Date(),
  };
}
