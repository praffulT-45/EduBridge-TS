import { SlotData } from './SlotData';
import { Widget } from './Widget';

export interface WidgetSlotData extends SlotData {
  widget?: Widget;
  hasWidgetDataChanged: boolean;
  dataId: string;
  ttl: number;
  paginatedWidget?: boolean;
  hardTTL?: number;
}
