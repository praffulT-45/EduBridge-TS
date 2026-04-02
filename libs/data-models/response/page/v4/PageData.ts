import { Action } from '../../common/Action';
import { SharedDataValue } from '../../common/leaf/value/SharedDataValue';
import { BasePageData } from './BasePageData';
import { PageTag } from './PageTag';
import { Widget } from './Widget';

export interface PageData extends BasePageData {
  pageHash: string;
  requestedPageNumber?: number;
  hasMorePages: boolean;
  pageEventResponseMap?: Record<string, Action>;
  paginationContextMap?: Record<string, any>;
  infinitePage: boolean;
  askUserForRefresh?: boolean;
  sharedData?: Record<string, Record<string, SharedDataValue>>;
  pageTags?: PageTag;
  navigationBar?: Widget;
  hardwareBackAction?: Action;
  footer?: Widget;
  elementId?: string;
}
