import { Widget } from './Widget';

export interface WidgetData {
  subWidget?: Widget;
  clientPowered?: boolean;
  [key: string]: any;
}
