import { mentorRepo } from '../repos/mentorRepo';
import { shortId } from '../shared/helpers';
import { getProvider } from '../llm/provider';
import { buildChatMessages } from './contextBuilder';

export async function createChatSession(studentId: string, schoolId: string, title?: string) {
  const sessionDoc = {
    session_id: `sess_${shortId()}`,
    student_id: studentId,
    school_id: schoolId,
    title: title || 'New Chat',
    created_at: new Date(),
    last_message_at: new Date(),
  };
  await mentorRepo.insertSession(sessionDoc);
  return sessionDoc;
}

export async function listChatSessions(studentId: string, schoolId: string) {
  return mentorRepo.findSessions(studentId, schoolId);
}

export async function getSessionMessages(sessionId: string, studentId: string) {
  return mentorRepo.findMessages(sessionId, studentId);
}

export async function sendMessage(
  sessionId: string,
  studentId: string,
  schoolId: string,
  content: string,
): Promise<string> {
  const userMsg = {
    message_id: `msg_${shortId()}`,
    session_id: sessionId,
    student_id: studentId,
    school_id: schoolId,
    role: 'user',
    content,
    metadata: {},
    created_at: new Date(),
  };
  await mentorRepo.insertMessage(userMsg);

  const messages = await buildChatMessages(sessionId, studentId, schoolId, content);
  const provider = await getProvider();
  const reply = await provider.complete(messages);

  const assistantMsg = {
    message_id: `msg_${shortId()}`,
    session_id: sessionId,
    student_id: studentId,
    school_id: schoolId,
    role: 'assistant',
    content: reply,
    metadata: {},
    created_at: new Date(),
  };
  await mentorRepo.insertMessage(assistantMsg);

  await mentorRepo.updateSession(sessionId, { last_message_at: new Date() });

  const session = await mentorRepo.findSessionById(sessionId);
  if (session?.title === 'New Chat') {
    const title = content.length > 50 ? content.slice(0, 47) + '...' : content;
    await mentorRepo.updateSession(sessionId, { title });
  }

  return reply;
}
