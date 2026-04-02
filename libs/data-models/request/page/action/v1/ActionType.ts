/**
 * Action types for the /action/view endpoint.
 * The original sm-aapi-models ActionType enum has ~500 e-commerce/fintech entries.
 * EduBridge uses its own domain-specific ActionType (defined in libs/aapi-models/actions.ts).
 * This file mirrors the structural pattern for compatibility.
 */
export enum ActionType {
  // Core navigation
  NAVIGATION = 'NAVIGATION',
  CLIENT_CLOSE_PAGE = 'CLIENT_CLOSE_PAGE',
  CLIENT_PAGE_FETCH = 'CLIENT_PAGE_FETCH',
  NONE = 'NONE',

  // EduBridge domain actions (mirrors libs/aapi-models/actions.ts)
  AUTH_LOGIN = 'auth/login',
  AUTH_REGISTER = 'auth/register',
  AUTH_GOOGLE_CALLBACK = 'auth/google_callback',
  GRADE_CREATE = 'grade/create',
  GRADE_UPDATE = 'grade/update',
  GRADE_DELETE = 'grade/delete',
  ATTENDANCE_MARK = 'attendance/mark',
  ATTENDANCE_MARK_BULK = 'attendance/mark_bulk',
  GOAL_CREATE = 'goal/create',
  GOAL_UPDATE = 'goal/update',
  GOAL_UPDATE_PROGRESS = 'goal/update_progress',
  GOAL_DELETE = 'goal/delete',
  SLOT_CREATE = 'slot/create',
  SLOT_UPDATE = 'slot/update',
  SLOT_DELETE = 'slot/delete',
  BOOKING_CREATE = 'booking/create',
  BOOKING_CANCEL = 'booking/cancel',
  ANNOUNCEMENT_CREATE = 'announcement/create',
  ANNOUNCEMENT_UPDATE = 'announcement/update',
  ANNOUNCEMENT_DELETE = 'announcement/delete',
  ACTIVITY_CREATE = 'activity/create',
  ACTIVITY_UPDATE = 'activity/update',
  ACTIVITY_DELETE = 'activity/delete',
  ACTIVITY_RSVP = 'activity/rsvp',
  USER_CREATE = 'user/create',
  USER_UPDATE = 'user/update',
  USER_DELETE = 'user/delete',
  MENTOR_CHAT_NEW_SESSION = 'mentor/chat/new_session',
  MENTOR_CHAT_SEND = 'mentor/chat/send',
  MENTOR_REPORT_GENERATE = 'mentor/report/generate',
  MENTOR_NUDGE_READ = 'mentor/nudge/read',
  MENTOR_NUDGE_GENERATE = 'mentor/nudge/generate',
  STUDENT_INTERESTS_UPDATE = 'student/interests/update',
  FEED_INTERACT = 'feed/interact',
  FEED_GENERATE = 'feed/generate',
  DATA_SEED = 'data/seed',
  DATA_RESET = 'data/reset',
}
