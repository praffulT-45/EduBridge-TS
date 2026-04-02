import { DataSyncResponse } from '../../datasync/DataSyncResponse';
import { BasePageData } from './BasePageData';
import { PageMeta } from './PageMeta';
import { SlotData } from './SlotData';

export interface BasePageResponse<T extends BasePageData> {
  pageMeta?: PageMeta;
  slots?: SlotData[];
  pageData?: T;
  dataSyncResponses?: DataSyncResponse[];
}
