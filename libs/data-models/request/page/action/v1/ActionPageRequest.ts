import { DataSyncRequest } from '../../../datasync/DataSyncRequest';
import { ActionRequestContext } from './ActionRequestContext';

export interface ActionPageRequest {
  actionRequestContext: ActionRequestContext;
  dataSyncRequests?: DataSyncRequest[];
}
