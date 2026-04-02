import { PageResponse } from '../../v4/PageResponse';
import { ActionResponseContext } from './ActionResponseContext';
import { TrackingContext } from './actionResponseContext/TrackingContext';
import { DataSyncResponse } from '../../../datasync/DataSyncResponse';

export interface ActionPageResponse {
  pageResponse?: PageResponse;
  actionSuccess: boolean;
  errorMessage?: string;
  actionResponseContext?: ActionResponseContext;
  trackingContext?: TrackingContext;
  dataSyncResponses?: DataSyncResponse[];
}
