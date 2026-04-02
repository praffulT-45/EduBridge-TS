/**
 * Widget type identifiers — determines which component renders a widget.
 * The original sm-aapi-models enum has 2,587 lines of e-commerce types.
 * EduBridge defines its own set. Add entries as new widget types are built.
 */
export enum WidgetTypeV4 {
  // Core structural
  GENERIC = 'GENERIC',
  LIST = 'LIST',
  GRID = 'GRID',
  CAROUSEL = 'CAROUSEL',
  CARD = 'CARD',
  BANNER = 'BANNER',
  FORM = 'FORM',

  // EduBridge-specific
  STUDENT_GRADE_CARD = 'STUDENT_GRADE_CARD',
  ATTENDANCE_CARD = 'ATTENDANCE_CARD',
  GOAL_PROGRESS = 'GOAL_PROGRESS',
  ANNOUNCEMENT_CARD = 'ANNOUNCEMENT_CARD',
  SCHEDULE_SLOT = 'SCHEDULE_SLOT',
  MENTOR_CHAT = 'MENTOR_CHAT',
  MENTOR_ANALYTICS = 'MENTOR_ANALYTICS',
  FEED_ITEM = 'FEED_ITEM',
  ACTIVITY_CARD = 'ACTIVITY_CARD',
  BOOKING_CARD = 'BOOKING_CARD',
  USER_PROFILE_CARD = 'USER_PROFILE_CARD',
  STATS_SUMMARY = 'STATS_SUMMARY',
  EMPTY_STATE = 'EMPTY_STATE',
  ERROR_STATE = 'ERROR_STATE',
}
