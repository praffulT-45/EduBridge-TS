import { col } from '../db';
import { shortId } from '../utils';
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
  await col('mentor_chat_sessions').insertOne(sessionDoc);
  return sessionDoc;
}

export async function listChatSessions(studentId: string, schoolId: string) {
  return col('mentor_chat_sessions')
    .find({ student_id: studentId, school_id: schoolId })
    .sort({ last_message_at: -1 })
    .project({ _id: 0 })
    .toArray();
}

export async function getSessionMessages(sessionId: string, studentId: string) {
  return col('mentor_chat_messages')
    .find({ session_id: sessionId, student_id: studentId })
    .sort({ created_at: 1 })
    .project({ _id: 0 })
    .toArray();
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
  await col('mentor_chat_messages').insertOne(userMsg);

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
  await col('mentor_chat_messages').insertOne(assistantMsg);

  await col('mentor_chat_sessions').updateOne(
    { session_id: sessionId },
    { $set: { last_message_at: new Date() } },
  );

  // Auto-title the session based on first message
  const session = await col('mentor_chat_sessions').findOne({ session_id: sessionId });
  if (session?.title === 'New Chat') {
    const title = content.length > 50 ? content.slice(0, 47) + '...' : content;
    await col('mentor_chat_sessions').updateOne(
      { session_id: sessionId },
      { $set: { title } },
    );
  }

  return reply;
}
