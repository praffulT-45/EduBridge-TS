import { DataSyncType } from '../../common/datasync/DataSyncType';

export interface DataSyncRequest {
  type: DataSyncType;
  mandatory?: boolean;
}
