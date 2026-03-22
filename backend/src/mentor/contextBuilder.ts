import { col } from '../db';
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
    col('users').findOne({ user_id: studentId }),
    col('grades').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray(),
    col('goals').find({ student_id: studentId, school_id: schoolId, status: { $ne: 'completed' } }).project({ _id: 0 }).toArray(),
    col('attendance').find({ student_id: studentId, school_id: schoolId }).project({ _id: 0 }).toArray(),
    col('announcements').find({ school_id: schoolId }).sort({ date: -1 }).limit(3).project({ _id: 0 }).toArray(),
  ]);

  const present = allAtt.filter(a => a.status === 'present').length;
  const rate = allAtt.length > 0 ? Math.round((present / allAtt.length) * 100 * 10) / 10 : 0;

  return {
    studentName: user?.name || 'Student',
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

  const recentMessages = await col('mentor_chat_messages')
    .find({ session_id: sessionId })
    .sort({ created_at: -1 })
    .limit(20)
    .project({ _id: 0, role: 1, content: 1 })
    .toArray();

  recentMessages.reverse();

  const messages: LLMMessage[] = [
    { role: 'system', content: systemPrompt },
    ...recentMessages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  return messages;
}
