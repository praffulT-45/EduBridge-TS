import { BasePageResponse } from './BasePageResponse';
import { PageData } from './PageData';
import { SubPageResponse } from './SubPageResponse';

export interface PageResponse extends BasePageResponse<PageData> {
  subPageResponseMap?: Record<string, SubPageResponse>;
  atlasDebugObject?: object;
}
