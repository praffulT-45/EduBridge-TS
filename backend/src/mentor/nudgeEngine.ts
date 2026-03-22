import { goalRepo } from '../repos/goalRepo';
import { attendanceRepo } from '../repos/attendanceRepo';
import { gradeRepo } from '../repos/gradeRepo';
import { mentorRepo } from '../repos/mentorRepo';
import { shortId } from '../shared/helpers';

export type NudgeType = 'progress_check' | 'goal_reminder' | 'attendance_alert' | 'encouragement';

export interface Nudge {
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
    goalRepo.findActiveByStudent(studentId, schoolId),
    attendanceRepo.findByStudent(studentId, schoolId),
    gradeRepo.findRecentByStudent(studentId, schoolId, 5),
  ]);

  const now = new Date();

  for (const goal of goals) {
    if (goal.target_date && new Date(goal.target_date) < now) {
      nudges.push(makeNudge(studentId, schoolId, 'goal_reminder',
        `Your goal "${goal.title}" was due on ${goal.target_date}. It's at ${goal.progress}% — would you like to update your progress or adjust the deadline?`));
    }
  }

  for (const goal of goals) {
    if (goal.progress > 0 && goal.progress < 100 && goal.target_date) {
      const daysLeft = Math.ceil((new Date(goal.target_date).getTime() - now.getTime()) / 86400000);
      if (daysLeft > 0 && daysLeft <= 7 && goal.progress < 50) {
        nudges.push(makeNudge(studentId, schoolId, 'progress_check',
          `"${goal.title}" is due in ${daysLeft} day${daysLeft === 1 ? '' : 's'} and you're at ${goal.progress}%. Let's make a plan to catch up!`));
      }
    }
  }

  const presentCount = attendance.filter((a: any) => a.status === 'present').length;
  const attRate = attendance.length > 0 ? (presentCount / attendance.length) * 100 : 100;
  if (attRate < 80 && attendance.length >= 5) {
    nudges.push(makeNudge(studentId, schoolId, 'attendance_alert',
      `Your attendance rate is ${Math.round(attRate)}%. Regular attendance makes a big difference — every day counts!`));
  }

  if (grades.length > 0) {
    const recentAvg = grades.reduce((s: number, g: any) => s + (g.score / g.max_score) * 100, 0) / grades.length;
    if (recentAvg >= 85) {
      nudges.push(makeNudge(studentId, schoolId, 'encouragement',
        `Amazing work! Your recent grades average ${Math.round(recentAvg)}%. Keep up the excellent effort!`));
    }
  }

  const recentNudges = await mentorRepo.findRecentNudgeTypes(studentId, new Date(Date.now() - 24 * 3600000));
  const recentTypes = new Set(recentNudges.map((n: any) => n.type));

  const freshNudges = nudges.filter(n => !recentTypes.has(n.type));

  await mentorRepo.insertNudges(freshNudges);

  return freshNudges;
}

export async function getUnreadNudges(studentId: string, schoolId: string) {
  return mentorRepo.findUnreadNudges(studentId, schoolId);
}

export async function markNudgeRead(nudgeId: string, studentId: string) {
  await mentorRepo.markNudgeRead(nudgeId, studentId);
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
