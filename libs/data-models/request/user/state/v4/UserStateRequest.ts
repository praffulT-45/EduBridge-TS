import { AppEntryRequestContext } from './AppEntryRequestContext';

export interface UserStateRequest {
  versions?: Record<string, number>;
  appEntryRequestContext?: AppEntryRequestContext;
  version?: Record<string, any>;
}
