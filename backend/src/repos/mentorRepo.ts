import { col } from '../db';

export const mentorRepo = {
  // ─── Sessions ─────────────────────────────────────────────────────────
  findSessions(studentId: string, schoolId: string) {
    return col('mentor_chat_sessions')
      .find({ student_id: studentId, school_id: schoolId })
      .sort({ last_message_at: -1 })
      .project({ _id: 0 })
      .toArray();
  },

  findSession(sessionId: string, studentId: string) {
    return col('mentor_chat_sessions').findOne({ session_id: sessionId, student_id: studentId });
  },

  findSessionById(sessionId: string) {
    return col('mentor_chat_sessions').findOne({ session_id: sessionId });
  },

  countSessions(studentId: string) {
    return col('mentor_chat_sessions').countDocuments({ student_id: studentId });
  },

  async insertSession(doc: any) {
    await col('mentor_chat_sessions').insertOne(doc);
  },

  async updateSession(sessionId: string, update: Record<string, any>) {
    return col('mentor_chat_sessions').updateOne({ session_id: sessionId }, { $set: update });
  },

  // ─── Messages ─────────────────────────────────────────────────────────
  findMessages(sessionId: string, studentId: string) {
    return col('mentor_chat_messages')
      .find({ session_id: sessionId, student_id: studentId })
      .sort({ created_at: 1 })
      .project({ _id: 0 })
      .toArray();
  },

  findRecentMessages(sessionId: string, limit = 20) {
    return col('mentor_chat_messages')
      .find({ session_id: sessionId })
      .sort({ created_at: -1 })
      .limit(limit)
      .project({ _id: 0, role: 1, content: 1 })
      .toArray();
  },

  async insertMessage(doc: any) {
    await col('mentor_chat_messages').insertOne(doc);
  },

  // ─── Reports ──────────────────────────────────────────────────────────
  findLatestReport(studentId: string, schoolId: string) {
    return col('mentor_reports')
      .find({ student_id: studentId, school_id: schoolId })
      .sort({ generated_at: -1 })
      .limit(1)
      .project({ _id: 0 })
      .toArray()
      .then(r => r[0] || null);
  },

  async insertReport(doc: any) {
    await col('mentor_reports').insertOne(doc);
  },

  // ─── Nudges ───────────────────────────────────────────────────────────
  findUnreadNudges(studentId: string, schoolId: string, limit = 10) {
    return col('mentor_nudges')
      .find({ student_id: studentId, school_id: schoolId, is_read: false })
      .sort({ created_at: -1 })
      .limit(limit)
      .project({ _id: 0 })
      .toArray();
  },

  findRecentNudgeTypes(studentId: string, since: Date) {
    return col('mentor_nudges')
      .find({ student_id: studentId, created_at: { $gte: since } })
      .project({ type: 1 })
      .toArray();
  },

  countUnreadNudges(studentId: string) {
    return col('mentor_nudges').countDocuments({ student_id: studentId, is_read: false });
  },

  async markNudgeRead(nudgeId: string, studentId: string) {
    return col('mentor_nudges').updateOne({ nudge_id: nudgeId, student_id: studentId }, { $set: { is_read: true } });
  },

  async insertNudges(docs: any[]) {
    if (docs.length > 0) {
      await col('mentor_nudges').insertMany(docs);
    }
  },
};
