import { SlotType } from './SlotType';
import { LayoutDetails } from './layout/LayoutDetails';

export interface SlotData {
  id: number;
  parentId: number;
  elementId?: string;
  slotType?: SlotType;
  layoutParams?: LayoutDetails;
}
