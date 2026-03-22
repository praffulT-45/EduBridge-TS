export function buildMentorSystemPrompt(context: {
  studentName: string;
  grades: Array<{ subject: string; score: number; max_score: number; grade_type: string; term: string }>;
  goals: Array<{ title: string; description: string; category: string; status: string; progress: number; target_date: string | null }>;
  attendance: { total: number; present: number; rate: number };
  recentAnnouncements?: Array<{ title: string; category: string }>;
}): string {
  const { studentName, grades, goals, attendance, recentAnnouncements } = context;

  const gradesSummary = grades.length > 0
    ? grades.map(g => `  - ${g.subject}: ${g.score}/${g.max_score} (${g.grade_type}, ${g.term})`).join('\n')
    : '  No grades recorded yet.';

  const avgGrade = grades.length > 0
    ? Math.round(grades.reduce((s, g) => s + (g.score / g.max_score) * 100, 0) / grades.length * 10) / 10
    : 0;

  const subjectAverages = new Map<string, { total: number; count: number }>();
  for (const g of grades) {
    const entry = subjectAverages.get(g.subject) || { total: 0, count: 0 };
    entry.total += (g.score / g.max_score) * 100;
    entry.count++;
    subjectAverages.set(g.subject, entry);
  }

  const strengthsWeaknesses = Array.from(subjectAverages.entries())
    .map(([subject, { total, count }]) => ({ subject, avg: Math.round(total / count) }))
    .sort((a, b) => b.avg - a.avg);

  const strengths = strengthsWeaknesses.filter(s => s.avg >= 80).map(s => s.subject).join(', ') || 'None identified yet';
  const weaknesses = strengthsWeaknesses.filter(s => s.avg < 70).map(s => s.subject).join(', ') || 'None identified yet';

  const goalsSummary = goals.length > 0
    ? goals.map(g => {
        const overdue = g.target_date && new Date(g.target_date) < new Date() && g.status !== 'completed';
        return `  - "${g.title}" (${g.category}) — ${g.progress}% complete, ${g.status}${overdue ? ' [OVERDUE]' : ''}`;
      }).join('\n')
    : '  No active goals.';

  const announcementContext = recentAnnouncements?.length
    ? '\n\nRecent school announcements:\n' + recentAnnouncements.map(a => `  - ${a.title} (${a.category})`).join('\n')
    : '';

  return `You are an AI Academic Mentor for ${studentName} at EduBridge. Your role is to be a supportive, encouraging, and knowledgeable academic advisor.

STUDENT ACADEMIC PROFILE:
- Overall Average: ${avgGrade}%
- Attendance: ${attendance.present}/${attendance.total} days present (${attendance.rate}% rate)
- Strengths: ${strengths}
- Areas for Improvement: ${weaknesses}

GRADES:
${gradesSummary}

CURRENT GOALS:
${goalsSummary}
${announcementContext}

GUIDELINES:
1. Be warm, encouraging, and age-appropriate. Use the student's first name.
2. When helping with tasks, guide them through the thinking process — never give direct answers.
3. Reference their actual academic data to make advice specific and actionable.
4. If a goal is overdue or stalled, gently address it and help create a plan.
5. Suggest specific study strategies based on their performance patterns.
6. Recognize improvements and celebrate achievements, however small.
7. When attendance is low, tactfully encourage regular attendance.
8. Keep responses concise but helpful — aim for 2-4 paragraphs.
9. If asked about topics outside your scope, redirect to appropriate resources or teachers.
10. Proactively check in on goal progress when context suggests stagnation.`;
}

export function buildReportPrompt(context: {
  studentName: string;
  period: string;
  gradesTrend: Array<{ subject: string; scores: number[]; trend: 'improving' | 'declining' | 'stable' }>;
  attendanceRate: number;
  goalStats: { completed: number; active: number; overdue: number };
  peerPercentile: number;
  strengths: string[];
  weaknesses: string[];
}): string {
  const { studentName, period, gradesTrend, attendanceRate, goalStats, peerPercentile, strengths, weaknesses } = context;

  const trendSummary = gradesTrend
    .map(t => `  - ${t.subject}: ${t.scores.join(' → ')}% (${t.trend})`)
    .join('\n');

  return `Generate a ${period} academic report for ${studentName}. Write it as a mentor addressing the student directly.

PERFORMANCE DATA:
Grade Trends:
${trendSummary}

Attendance Rate: ${attendanceRate}%
Goals: ${goalStats.completed} completed, ${goalStats.active} active, ${goalStats.overdue} overdue
Class Percentile: ${peerPercentile}th percentile

Strengths: ${strengths.join(', ') || 'Not yet identified'}
Areas for Improvement: ${weaknesses.join(', ') || 'None flagged'}

Write a report with these sections:
1. **Overview** — Brief summary of the period's performance
2. **Highlights** — What went well, achievements to celebrate
3. **Areas to Work On** — Specific, actionable suggestions
4. **Recommendations** — 3-4 concrete next steps
5. **Encouragement** — A motivating closing message

Keep the tone supportive and constructive. Be specific — reference actual subjects and numbers.`;
}

export function buildFeedGenerationPrompt(context: {
  interests: string[];
  subjects: string[];
  recentInteractions: string[];
}): string {
  const { interests, subjects, recentInteractions } = context;

  return `Generate 5 educational content recommendations for a student with the following profile:

Interests/Hobbies: ${interests.join(', ')}
Academic Subjects: ${subjects.join(', ')}
${recentInteractions.length > 0 ? `Recently engaged with: ${recentInteractions.join(', ')}` : ''}

For each item, return a JSON array with objects having these fields:
- title: Engaging, click-worthy title
- description: 2-3 sentence description of what they'll learn/discover
- category: One of "hobby", "academic", "skill", "project", "inspiration"
- tags: Array of 2-4 relevant tags
- url: A real, educational URL (YouTube, Khan Academy, Coursera, Wikipedia, etc.)

Focus on content that:
1. Bridges their hobbies with academic learning
2. Introduces new skills related to their interests
3. Provides hands-on project ideas
4. Is age-appropriate for high school students

Return ONLY the JSON array, no other text.`;
}
