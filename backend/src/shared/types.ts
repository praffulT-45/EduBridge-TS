import type { UserRoleValue } from '@edubridge/aapi-models';

export interface AuthUser {
  user_id: string;
  role: UserRoleValue;
  school_id: string;
  name: string;
  email: string;
  [key: string]: any;
}
