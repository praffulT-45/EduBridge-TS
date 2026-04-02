import { DataSyncRequest } from '../../datasync/DataSyncRequest';
import { LocationContext } from './LocationContext';
import { PageContext } from './PageContext';
import { RequestContext } from './RequestContext';

export interface PageRequest {
  pageUri: string;
  pageContext?: PageContext;
  partnerContext?: string;
  locationContext?: LocationContext;
  requestContext?: RequestContext;
  reFetched?: boolean;
  showToast: boolean;
  dataSyncRequests?: DataSyncRequest[];
}
