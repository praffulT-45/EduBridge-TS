/**
 * @edubridge/aapi-models — Action Types
 *
 * Type-safe action contracts for the /action/view endpoint.
 * Every action has a string literal type, a typed request (data payload),
 * and a typed response (the data returned inside ActionPageResponse.data).
 *
 * Usage (frontend):
 *   const result = await execute(ActionType.GRADE_CREATE, { student_id, subject, score });
 *   // result is typed as GradeDoc
 *
 * Usage (backend):
 *   const data = body.data as ActionRequestOf<typeof ActionType.GRADE_CREATE>;
 */

import type { UserProfile, SchoolProfile } from './index';
import type { UserRoleValue } from './tenant';

// ═════════════════════════════════════════════════════════════════════════════
// ActionType — string literal enum for all supported actions
// ═════════════════════════════════════════════════════════════════════════════

export const ActionType = {
  // Auth
  AUTH_LOGIN: 'auth/login',
  AUTH_REGISTER: 'auth/register',
  AUTH_GOOGLE_CALLBACK: 'auth/google_callback',

  // Grades
  GRADE_CREATE: 'grade/create',
  GRADE_UPDATE: 'grade/update',
  GRADE_DELETE: 'grade/delete',

  // Attendance
  ATTENDANCE_MARK: 'attendance/mark',
  ATTENDANCE_MARK_BULK: 'attendance/mark_bulk',

  // Goals
  GOAL_CREATE: 'goal/create',
  GOAL_UPDATE: 'goal/update',
  GOAL_UPDATE_PROGRESS: 'goal/update_progress',
  GOAL_DELETE: 'goal/delete',

  // Schedule Slots
  SLOT_CREATE: 'slot/create',
  SLOT_UPDATE: 'slot/update',
  SLOT_DELETE: 'slot/delete',

  // Bookings
  BOOKING_CREATE: 'booking/create',
  BOOKING_CANCEL: 'booking/cancel',

  // Announcements
  ANNOUNCEMENT_CREATE: 'announcement/create',
  ANNOUNCEMENT_UPDATE: 'announcement/update',
  ANNOUNCEMENT_DELETE: 'announcement/delete',

  // Activities
  ACTIVITY_CREATE: 'activity/create',
  ACTIVITY_UPDATE: 'activity/update',
  ACTIVITY_DELETE: 'activity/delete',
  ACTIVITY_RSVP: 'activity/rsvp',

  // User Management
  USER_CREATE: 'user/create',
  USER_UPDATE: 'user/update',
  USER_DELETE: 'user/delete',

  // Mentor Chat
  MENTOR_CHAT_NEW_SESSION: 'mentor/chat/new_session',
  MENTOR_CHAT_SEND: 'mentor/chat/send',

  // Mentor Reports & Nudges
  MENTOR_REPORT_GENERATE: 'mentor/report/generate',
  MENTOR_NUDGE_READ: 'mentor/nudge/read',
  MENTOR_NUDGE_GENERATE: 'mentor/nudge/generate',

  // Student Feed & Interests
  STUDENT_INTERESTS_UPDATE: 'student/interests/update',
  FEED_INTERACT: 'feed/interact',
  FEED_GENERATE: 'feed/generate',

  // Data Management
  DATA_SEED: 'data/seed',
  DATA_RESET: 'data/reset',
} as const;

export type ActionTypeValue = (typeof ActionType)[keyof typeof ActionType];

// ═════════════════════════════════════════════════════════════════════════════
// Request data interfaces (what the client sends in `data`)
// ═════════════════════════════════════════════════════════════════════════════

// --- Auth ---
export interface AuthLoginRequest {
  email: string;
  password: string;
}

export interface AuthRegisterRequest {
  email: string;
  password: string;
  name: string;
  role: UserRoleValue;
  school_id: string;
  subject?: string;
  parent_id?: string;
}

export interface AuthGoogleCallbackRequest {
  credential?: string;
  /** Some OAuth flows send the token as session_id; backend accepts both */
  session_id?: string;
  school_id?: string;
  role?: string;
}

// --- Grades ---
export interface GradeCreateRequest {
  student_id: string;
  subject: string;
  score: number;
  max_score?: number;
  grade_type?: string;
  term?: string;
}

export interface GradeUpdateRequest {
  grade_id: string;
  subject?: string;
  score?: number;
  max_score?: number;
  grade_type?: string;
  term?: string;
}

export interface GradeDeleteRequest {
  grade_id: string;
}

// --- Attendance ---
export interface AttendanceMarkRequest {
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
}

export interface AttendanceMarkBulkRequest {
  records: Array<{ student_id: string; date: string; status: string }>;
}

// --- Goals ---
export interface GoalCreateRequest {
  student_id: string;
  title: string;
  description?: string;
  target_date?: string;
  category?: string;
}

export interface GoalUpdateRequest {
  goal_id: string;
  title?: string;
  description?: string;
  target_date?: string;
  category?: string;
  status?: string;
  progress?: number;
}

export interface GoalUpdateProgressRequest {
  goal_id: string;
  progress?: number;
  status?: string;
}

export interface GoalDeleteRequest {
  goal_id: string;
}

// --- Schedule Slots ---
export interface SlotCreateRequest {
  date: string;
  start_time: string;
  end_time: string;
  notes?: string;
}

export interface SlotUpdateRequest {
  slot_id: string;
  date?: string;
  start_time?: string;
  end_time?: string;
  notes?: string;
}

export interface SlotDeleteRequest {
  slot_id: string;
}

// --- Bookings ---
export interface BookingCreateRequest {
  slot_id: string;
  child_id?: string;
  teacher_id?: string;
  notes?: string;
}

export interface BookingCancelRequest {
  booking_id: string;
}

// --- Announcements ---
export interface AnnouncementCreateRequest {
  title: string;
  content: string;
  priority?: string;
  category?: string;
}

export interface AnnouncementUpdateRequest {
  ann_id: string;
  title?: string;
  content?: string;
  priority?: string;
  category?: string;
}

export interface AnnouncementDeleteRequest {
  ann_id: string;
}

// --- Activities ---
export interface ActivityCreateRequest {
  title: string;
  description?: string;
  date: string;
  location?: string;
  category?: string;
}

export interface ActivityUpdateRequest {
  activity_id: string;
  title?: string;
  description?: string;
  date?: string;
  location?: string;
  category?: string;
}

export interface ActivityDeleteRequest {
  activity_id: string;
}

export interface ActivityRsvpRequest {
  activity_id: string;
}

// --- User Management ---
export interface UserCreateRequest {
  email: string;
  password: string;
  name: string;
  role: string;
  subject?: string;
  parent_id?: string;
}

export interface UserUpdateRequest {
  user_id: string;
  name?: string;
  email?: string;
  role?: string;
  subject?: string;
  parent_id?: string;
}

export interface UserDeleteRequest {
  user_id: string;
}

// --- Mentor Chat ---
export interface MentorChatNewSessionRequest {
  title?: string;
}

export interface MentorChatSendRequest {
  session_id: string;
  content: string;
}

// --- Mentor Reports & Nudges ---
export interface MentorReportGenerateRequest {
  student_id?: string;
  report_type?: string;
}

export interface MentorNudgeReadRequest {
  nudge_id: string;
}

export type MentorNudgeGenerateRequest = Record<string, never>;

// --- Student Feed & Interests ---
export interface StudentInterestsUpdateRequest {
  interests: string[];
}

export interface FeedInteractRequest {
  item_id: string;
  action: 'viewed' | 'liked' | 'saved' | 'dismissed';
}

export interface FeedGenerateRequest {
  interests?: string[];
  subjects?: string[];
}

// --- Data Management ---
export type DataSeedRequest = Record<string, never>;
export type DataResetRequest = Record<string, never>;

// ═════════════════════════════════════════════════════════════════════════════
// Response data interfaces (what the server returns in ActionPageResponse.data)
// ═════════════════════════════════════════════════════════════════════════════

export interface AuthResponse {
  access_token: string;
  user: UserProfile;
  school: SchoolProfile;
}

export interface GradeDoc {
  grade_id: string;
  student_id: string;
  student_name: string;
  teacher_id: string;
  school_id: string;
  subject: string;
  score: number;
  max_score: number;
  grade_type: string;
  term: string;
  created_at: string;
}

export interface AttendanceDoc {
  att_id: string;
  student_id: string;
  student_name: string;
  school_id: string;
  date: string;
  status: string;
  marked_by: string;
}

export interface AttendanceMarkResponse {
  message: string;
  att_id?: string;
}

export interface AttendanceBulkResponse {
  message: string;
  results: Array<{ student_id: string; att_id: string; updated?: boolean; created?: boolean }>;
}

export interface GoalDoc {
  goal_id: string;
  student_id: string;
  student_name: string;
  teacher_id: string;
  teacher_name: string;
  school_id: string;
  title: string;
  description: string;
  target_date: string | null;
  category: string;
  status: string;
  progress: number;
  created_at: string;
}

export interface SlotDoc {
  slot_id: string;
  teacher_id: string;
  teacher_name: string;
  school_id: string;
  date: string;
  start_time: string;
  end_time: string;
  notes: string;
  is_booked: boolean;
}

export interface BookingDoc {
  booking_id: string;
  slot_id: string;
  teacher_id: string;
  teacher_name: string;
  parent_id: string;
  parent_name: string;
  child_id: string | null;
  child_name: string | null;
  school_id: string;
  date: string;
  start_time: string;
  end_time: string;
  notes: string;
  status: string;
  created_at: string;
}

export interface AnnouncementDoc {
  ann_id: string;
  school_id: string;
  title: string;
  content: string;
  priority: string;
  category: string;
  date: string;
  author_id: string;
  author_name: string;
}

export interface ActivityDoc {
  activity_id: string;
  school_id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: string;
  rsvp_count: number;
}

export interface MentorChatSession {
  session_id: string;
  student_id: string;
  school_id: string;
  title: string;
  created_at: string;
}

export interface MentorChatSendResponse {
  reply: string;
}

export interface MentorNudgeGenerateResponse {
  nudges: unknown[];
}

export interface FeedGenerateResponse {
  items: unknown[];
  count: number;
}

export interface DataSeedResponse {
  message: string;
  school: string;
  users: number;
}

/** Generic message-only response for update/delete operations */
export interface MessageResponse {
  message: string;
}

/** Partial user (without password_hash) returned from user/create */
export type UserDoc = Omit<UserProfile, never> & {
  created_at: string;
};

// ═════════════════════════════════════════════════════════════════════════════
// ActionMap — maps each ActionType to its { request, response } pair
// ═════════════════════════════════════════════════════════════════════════════

export interface ActionMap {
  // Auth
  [ActionType.AUTH_LOGIN]:            { request: AuthLoginRequest;            response: AuthResponse };
  [ActionType.AUTH_REGISTER]:         { request: AuthRegisterRequest;         response: AuthResponse };
  [ActionType.AUTH_GOOGLE_CALLBACK]:  { request: AuthGoogleCallbackRequest;   response: AuthResponse };

  // Grades
  [ActionType.GRADE_CREATE]:          { request: GradeCreateRequest;          response: GradeDoc };
  [ActionType.GRADE_UPDATE]:          { request: GradeUpdateRequest;          response: MessageResponse };
  [ActionType.GRADE_DELETE]:          { request: GradeDeleteRequest;          response: MessageResponse };

  // Attendance
  [ActionType.ATTENDANCE_MARK]:       { request: AttendanceMarkRequest;       response: AttendanceDoc | AttendanceMarkResponse };
  [ActionType.ATTENDANCE_MARK_BULK]:  { request: AttendanceMarkBulkRequest;   response: AttendanceBulkResponse };

  // Goals
  [ActionType.GOAL_CREATE]:           { request: GoalCreateRequest;           response: GoalDoc };
  [ActionType.GOAL_UPDATE]:           { request: GoalUpdateRequest;           response: MessageResponse };
  [ActionType.GOAL_UPDATE_PROGRESS]:  { request: GoalUpdateProgressRequest;   response: MessageResponse };
  [ActionType.GOAL_DELETE]:           { request: GoalDeleteRequest;           response: MessageResponse };

  // Schedule Slots
  [ActionType.SLOT_CREATE]:           { request: SlotCreateRequest;           response: SlotDoc };
  [ActionType.SLOT_UPDATE]:           { request: SlotUpdateRequest;           response: MessageResponse };
  [ActionType.SLOT_DELETE]:           { request: SlotDeleteRequest;           response: MessageResponse };

  // Bookings
  [ActionType.BOOKING_CREATE]:        { request: BookingCreateRequest;        response: BookingDoc };
  [ActionType.BOOKING_CANCEL]:        { request: BookingCancelRequest;        response: MessageResponse };

  // Announcements
  [ActionType.ANNOUNCEMENT_CREATE]:   { request: AnnouncementCreateRequest;   response: AnnouncementDoc };
  [ActionType.ANNOUNCEMENT_UPDATE]:   { request: AnnouncementUpdateRequest;   response: MessageResponse };
  [ActionType.ANNOUNCEMENT_DELETE]:   { request: AnnouncementDeleteRequest;   response: MessageResponse };

  // Activities
  [ActionType.ACTIVITY_CREATE]:       { request: ActivityCreateRequest;       response: ActivityDoc };
  [ActionType.ACTIVITY_UPDATE]:       { request: ActivityUpdateRequest;       response: MessageResponse };
  [ActionType.ACTIVITY_DELETE]:       { request: ActivityDeleteRequest;       response: MessageResponse };
  [ActionType.ACTIVITY_RSVP]:         { request: ActivityRsvpRequest;         response: MessageResponse };

  // User Management
  [ActionType.USER_CREATE]:           { request: UserCreateRequest;           response: UserDoc };
  [ActionType.USER_UPDATE]:           { request: UserUpdateRequest;           response: MessageResponse };
  [ActionType.USER_DELETE]:           { request: UserDeleteRequest;           response: MessageResponse };

  // Mentor Chat
  [ActionType.MENTOR_CHAT_NEW_SESSION]: { request: MentorChatNewSessionRequest; response: MentorChatSession };
  [ActionType.MENTOR_CHAT_SEND]:        { request: MentorChatSendRequest;       response: MentorChatSendResponse };

  // Mentor Reports & Nudges
  [ActionType.MENTOR_REPORT_GENERATE]:  { request: MentorReportGenerateRequest; response: unknown };
  [ActionType.MENTOR_NUDGE_READ]:       { request: MentorNudgeReadRequest;      response: MessageResponse };
  [ActionType.MENTOR_NUDGE_GENERATE]:   { request: MentorNudgeGenerateRequest;  response: MentorNudgeGenerateResponse };

  // Student Feed & Interests
  [ActionType.STUDENT_INTERESTS_UPDATE]: { request: StudentInterestsUpdateRequest; response: MessageResponse };
  [ActionType.FEED_INTERACT]:            { request: FeedInteractRequest;           response: MessageResponse };
  [ActionType.FEED_GENERATE]:            { request: FeedGenerateRequest;           response: FeedGenerateResponse };

  // Data Management
  [ActionType.DATA_SEED]:             { request: DataSeedRequest;             response: DataSeedResponse };
  [ActionType.DATA_RESET]:            { request: DataResetRequest;            response: MessageResponse };
}

// ═════════════════════════════════════════════════════════════════════════════
// Utility types for extracting request/response from an action type string
// ═════════════════════════════════════════════════════════════════════════════

/** Extract the request data type for a given action */
export type ActionRequestOf<A extends ActionTypeValue> = A extends keyof ActionMap ? ActionMap[A]['request'] : Record<string, unknown>;

/** Extract the response data type for a given action */
export type ActionResponseOf<A extends ActionTypeValue> = A extends keyof ActionMap ? ActionMap[A]['response'] : unknown;
