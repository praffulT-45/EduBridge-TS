import { userRepo } from '../repos/userRepo';
import { gradeRepo } from '../repos/gradeRepo';
import { goalRepo } from '../repos/goalRepo';
import { attendanceRepo } from '../repos/attendanceRepo';
import { announcementRepo } from '../repos/announcementRepo';
import { mentorRepo } from '../repos/mentorRepo';
import { LLMMessage } from '../llm/provider';
import { buildMentorSystemPrompt } from '../llm/prompts/mentor';

export interface StudentContext {
  studentName: string;
  grades: any[];
  goals: any[];
  attendance: { total: number; present: number; rate: number };
  recentAnnouncements: any[];
}

export async function buildStudentContext(studentId: string, schoolId: string): Promise<StudentContext> {
  const [user, grades, goals, allAtt, announcements] = await Promise.all([
    userRepo.findById(studentId),
    gradeRepo.findByStudent(studentId, schoolId),
    goalRepo.findActiveByStudent(studentId, schoolId),
    attendanceRepo.findByStudent(studentId, schoolId),
    announcementRepo.findRecentBySchool(schoolId, 3),
  ]);

  const present = allAtt.filter((a: any) => a.status === 'present').length;
  const rate = allAtt.length > 0 ? Math.round((present / allAtt.length) * 100 * 10) / 10 : 0;

  return {
    studentName: (user as any)?.name || 'Student',
    grades,
    goals,
    attendance: { total: allAtt.length, present, rate },
    recentAnnouncements: announcements,
  };
}

export async function buildChatMessages(
  sessionId: string,
  studentId: string,
  schoolId: string,
  userMessage: string,
): Promise<LLMMessage[]> {
  const context = await buildStudentContext(studentId, schoolId);

  const systemPrompt = buildMentorSystemPrompt({
    studentName: context.studentName,
    grades: context.grades,
    goals: context.goals,
    attendance: context.attendance,
    recentAnnouncements: context.recentAnnouncements,
  });

  const recentMessages = await mentorRepo.findRecentMessages(sessionId, 20);
  recentMessages.reverse();

  const messages: LLMMessage[] = [
    { role: 'system', content: systemPrompt },
    ...recentMessages.map((m: any) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  return messages;
}
