/**
 * Response page types — identifies the type of action response for client handling.
 * The original sm-aapi-models enum has 376 entries for e-commerce.
 * EduBridge defines its own set. Add entries as new action flows are built.
 */
export enum ResponsePageType {
  DEFAULT_ACTION_RESPONSE = 'DEFAULT_ACTION_RESPONSE',
  TOAST_MESSAGE = 'TOAST_MESSAGE',
  HOME_PAGE = 'HOME_PAGE',
  PAGE_REFRESH_ACTION_RESPONSE = 'PAGE_REFRESH_ACTION_RESPONSE',
  NAVIGATION = 'NAVIGATION',
}
