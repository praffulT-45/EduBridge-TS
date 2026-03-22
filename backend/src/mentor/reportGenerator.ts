import { mentorRepo } from '../repos/mentorRepo';
import { shortId } from '../shared/helpers';
import { getProvider } from '../llm/provider';
import { buildReportPrompt } from '../llm/prompts/mentor';
import { analyzeStudent, StudentAnalytics } from './analyticsEngine';

export async function generateReport(
  studentId: string,
  schoolId: string,
  reportType: 'weekly' | 'monthly' | 'on_demand' = 'on_demand',
): Promise<any> {
  const analytics = await analyzeStudent(studentId, schoolId);
  const period = reportType === 'weekly' ? 'weekly' : reportType === 'monthly' ? 'monthly' : 'on-demand';

  let summary: string;
  try {
    const provider = await getProvider();
    const prompt = buildReportPrompt({
      studentName: analytics.studentName,
      period,
      gradesTrend: analytics.gradesTrend,
      attendanceRate: analytics.attendanceRate,
      goalStats: analytics.goalStats,
      peerPercentile: analytics.peerPercentile,
      strengths: analytics.strengths,
      weaknesses: analytics.weaknesses,
    });

    summary = await provider.complete([
      { role: 'system', content: 'You are an academic report writer. Write clear, encouraging, and actionable reports.' },
      { role: 'user', content: prompt },
    ], { maxTokens: 1500 });
  } catch {
    summary = buildFallbackSummary(analytics);
  }

  const reportDoc = {
    report_id: `report_${shortId()}`,
    student_id: studentId,
    school_id: schoolId,
    report_type: reportType,
    generated_at: new Date(),
    data: {
      overall_average: analytics.overallAverage,
      attendance_rate: analytics.attendanceRate,
      grades_trend: analytics.gradesTrend,
      goal_stats: analytics.goalStats,
      peer_percentile: analytics.peerPercentile,
      strengths: analytics.strengths,
      weaknesses: analytics.weaknesses,
      risk_level: analytics.riskLevel,
      risk_factors: analytics.riskFactors,
    },
    summary,
  };

  await mentorRepo.insertReport(reportDoc);
  const { ...clean } = reportDoc as any;
  delete clean._id;
  return clean;
}

function buildFallbackSummary(a: StudentAnalytics): string {
  const parts = [`Performance Summary for ${a.studentName}:\n`];
  parts.push(`Overall Average: ${a.overallAverage}%`);
  parts.push(`Attendance: ${a.attendanceRate}%`);
  parts.push(`Class Percentile: ${a.peerPercentile}th`);

  if (a.strengths.length) parts.push(`\nStrengths: ${a.strengths.join(', ')}`);
  if (a.weaknesses.length) parts.push(`Areas for improvement: ${a.weaknesses.join(', ')}`);

  parts.push(`\nGoals: ${a.goalStats.completed} completed, ${a.goalStats.active} active, ${a.goalStats.overdue} overdue`);

  if (a.riskFactors.length) {
    parts.push(`\nAttention needed: ${a.riskFactors.join('; ')}`);
  }

  return parts.join('\n');
}
