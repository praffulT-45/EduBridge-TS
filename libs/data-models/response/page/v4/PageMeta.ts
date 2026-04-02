import { AudioNudge } from './AudioNudge';
import { PrefetchPage } from './PrefetchPage';
import { RedirectionObject } from './RedirectionObject';

export interface PageMeta {
  baseImpressionId: string;
  pageNotChanged: boolean;
  refreshPage?: boolean;
  hasErrorWidget?: boolean;
  prefetchPage?: PrefetchPage;
  audioNudge?: AudioNudge;
  parentReqId?: string;
  pageMessage?: string;
  redirectionObject?: RedirectionObject;
}
