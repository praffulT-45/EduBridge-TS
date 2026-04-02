import { MetaInfo } from './MetaInfo';
import { SessionResponse } from '../session/v1/SessionResponse';

export interface ResponseWrapper<T> {
  RESPONSE?: T;
  META_INFO?: MetaInfo;
  'REQUEST-ID'?: string;
  hashCode?: number;
  ERROR_MESSAGE?: string;
  REQUEST?: Record<string, any>;
  ERROR_CODE?: number;
  CACHE_INVALIDATION_TTL?: string;
  SESSION?: SessionResponse;
  STATUS_CODE: number;
}
