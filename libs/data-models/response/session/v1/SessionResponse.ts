export interface SessionResponse {
  vid?: string;
  firstName?: string;
  lastName?: string;
  mobileNumber?: string;
  accountId?: string;
  nsid?: string;
  secureToken?: string;
  isLoggedIn: boolean;
  email?: string;
  ts: number;
  at?: string;
  rt?: string;
  tracking?: Record<string, string>;
}
