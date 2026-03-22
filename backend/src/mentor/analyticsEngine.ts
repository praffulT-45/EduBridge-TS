import { col } from '../db';

export interface GradeTrend {
  subject: string;
  scores: number[];
  trend: 'improving' | 'declining' | 'stable';
}

export interface StudentAnalytics {
  studentId: string;
  studentName: string;
  overallAverage: number;
  attendanceRate: number;
  gradesTrend: GradeTrend[];
  goalStats: { completed: number; active: number; overdue: number; total: number };
  strengths: string[];
  weaknesses: string[];
  peerPercentile: number;
  riskLevel: 'low' | 'medium' | 'high';
  riskFactors: string[];
}

function computeTrend(scores: number[]): 'improving' | 'declining' | 'stable' {
  if (scores.length < 2) return 'stable';
  const first = scores.slice(0, Math.ceil(scores.length / 2));
  const second = scores.slice(Math.ceil(scores.length / 2));
  const avgFirst = first.reduce((a, b) => a + b, 0) / first.length;
  const avgSecond = second.reduce((a, b) => a + b, 0) / second.length;
  const diff = avgSecond - avgFirst;
  if (diff > 5) return 'improving';
  if (diff < -5) return 'declining';
  return 'stable';
}

export async function analyzeStudent(studentId: string, schoolId: string): Promise<StudentAnalytics> {
  const [student, grades, goals, attendance] = await Promise.all([
    col('users').findOne({ user_id: studentId }),
    col('grades').find({ student_id: studentId, school_id: schoolId }).sort({ created_at: 1 }).project({ _id: 0 }).toArray(),
    col('goals').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray(),
    col('attendance').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray(),
  ]);

  const overallAvg = grades.length > 0
    ? Math.round(grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length * 10) / 10
    : 0;

  const presentCount = attendance.filter(a => a.status === 'present').length;
  const attendanceRate = attendance.length > 0
    ? Math.round((presentCount / attendance.length) * 100 * 10) / 10
    : 0;

  const subjectScores = new Map<string, number[]>();
  for (const g of grades) {
    const scores = subjectScores.get(g.subject) || [];
    scores.push(Math.round((g.score / g.max_score) * 100));
    subjectScores.set(g.subject, scores);
  }

  const gradesTrend: GradeTrend[] = Array.from(subjectScores.entries()).map(([subject, scores]) => ({
    subject,
    scores,
    trend: computeTrend(scores),
  }));

  const subjectAverages = gradesTrend.map(t => ({
    subject: t.subject,
    avg: t.scores.reduce((a, b) => a + b, 0) / t.scores.length,
  }));
  subjectAverages.sort((a, b) => b.avg - a.avg);

  const strengths = subjectAverages.filter(s => s.avg >= 80).map(s => s.subject);
  const weaknesses = subjectAverages.filter(s => s.avg < 70).map(s => s.subject);

  const now = new Date();
  const activeGoals = goals.filter(g => g.status !== 'completed');
  const completedGoals = goals.filter(g => g.status === 'completed');
  const overdueGoals = activeGoals.filter(g => g.target_date && new Date(g.target_date) < now);

  const goalStats = {
    completed: completedGoals.length,
    active: activeGoals.length,
    overdue: overdueGoals.length,
    total: goals.length,
  };

  // Peer percentile calculation
  const peerGrades = await col('grades').find({ school_id: schoolId }).project({ _id: 0 }).toArray();
  const peerAverages = new Map<string, { total: number; count: number }>();
  for (const g of peerGrades) {
    const entry = peerAverages.get(g.student_id) || { total: 0, count: 0 };
    entry.total += (g.score / g.max_score) * 100;
    entry.count++;
    peerAverages.set(g.student_id, entry);
  }

  const allAverages = Array.from(peerAverages.values())
    .map(e => e.total / e.count)
    .sort((a, b) => a - b);

  let peerPercentile = 50;
  if (allAverages.length > 0) {
    const belowCount = allAverages.filter(a => a < overallAvg).length;
    peerPercentile = Math.round((belowCount / allAverages.length) * 100);
  }

  const riskFactors: string[] = [];
  if (attendanceRate < 75) riskFactors.push('Low attendance rate');
  if (overdueGoals.length > 0) riskFactors.push(`${overdueGoals.length} overdue goal(s)`);
  if (gradesTrend.some(t => t.trend === 'declining')) {
    const declining = gradesTrend.filter(t => t.trend === 'declining').map(t => t.subject);
    riskFactors.push(`Declining grades in: ${declining.join(', ')}`);
  }
  if (overallAvg < 60) riskFactors.push('Overall average below 60%');

  let riskLevel: 'low' | 'medium' | 'high' = 'low';
  if (riskFactors.length >= 3) riskLevel = 'high';
  else if (riskFactors.length >= 1) riskLevel = 'medium';

  return {
    studentId,
    studentName: student?.name || 'Student',
    overallAverage: overallAvg,
    attendanceRate,
    gradesTrend,
    goalStats,
    strengths,
    weaknesses,
    peerPercentile,
    riskLevel,
    riskFactors,
  };
}

export async function analyzeAllStudents(schoolId: string): Promise<StudentAnalytics[]> {
  const students = await col('users')
    .find({ school_id: schoolId, role: 'student' })
    .project({ _id: 0, user_id: 1 })
    .toArray();

  return Promise.all(students.map(s => analyzeStudent(s.user_id, schoolId)));
}
