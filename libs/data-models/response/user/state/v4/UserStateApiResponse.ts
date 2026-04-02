import { Action } from '../../../common/Action';
import { AppEntryResponseContext } from './AppEntryResponseContext';
import { UserStateVersions } from './UserStateVersions';

export interface UserStateApiResponse {
  versionedData: Record<string, any>;
  nonVersionedData: Record<string, any>;
  meta?: Record<string, any>;
  redirectAction?: Action;
  appEntryResponseContext?: AppEntryResponseContext;
  ttl?: number;
  versions?: UserStateVersions;
}
