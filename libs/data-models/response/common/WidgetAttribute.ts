import { WidgetSkin } from './WidgetSkin';
import { ImageValue } from './leaf/value/ImageValue';

export interface WidgetAttribute {
  displayItemSeparator: boolean;
  hiddenWidget?: boolean;
  hideWidgetSeparator: boolean;
  bleedingColor?: string;
  widgetBleedingColor?: string;
  displayViewAll: boolean;
  showShadowForComponent?: boolean;
  viewType?: string;
  skin?: WidgetSkin;
  autoSwipeContentDuration?: number;
  contentWidth?: number;
  contentCornerRadius?: number;
  interContentSpacing?: number;
  hideHeaderSeparator?: boolean;
  elementSeparatorImage?: ImageValue;
  backgroundImage?: ImageValue;
  maxItemsPerRow?: number;
  widthPercentage?: number;
}
