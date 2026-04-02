import { LayoutDetails } from './layout/LayoutDetails';
import { SlotData } from './SlotData';
import { Widget } from './Widget';

export interface BasePageData {
  layoutParams?: LayoutDetails;
  pageTTL: number;
  backTTL: number;
  hardTTL: number;
  pageTitle?: string;
  pageId?: string;
  pageSubTitle?: string;
  pageTracking?: Record<string, any>;
  pageTitleWidget?: Widget;
  pageLevelSlots?: Record<string, SlotData>;
  pageContext?: Record<string, any>;
  trackingContext?: Record<string, any>;
  dlsLayouts?: Record<string, any>;
}
