import { SlotContext } from './SlotContext';
import { TrackingContext } from './TrackingContext';

export interface PageContext {
  pageHashKey?: string;
  slotContextMap?: Record<string, SlotContext>;
  paginationContextMap?: Record<string, any>;
  paginatedFetch: boolean;
  pageNumber?: number;
  fetchAllPages: boolean;
  networkSpeed?: number;
  trackingContext?: TrackingContext;
  fetchSeoData: boolean;
}
