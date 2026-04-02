import { ABTrackableComponent } from '../../common/ABTrackableComponent';
import { WidgetAttribute } from '../../common/WidgetAttribute';
import { RenderableComponent } from '../../common/leaf/RenderableComponent';
import { FooterValue } from '../../common/leaf/value/FooterValue';
import { HeaderValue } from '../../common/leaf/value/HeaderValue';
import { WidgetSharedData } from '../../common/leaf/value/WidgetSharedData';
import { WidgetData } from './WidgetData';
import { WidgetTypeV4 } from './WidgetTypeV4';

export interface Widget extends ABTrackableComponent {
  type: WidgetTypeV4;
  transformerProvider?: string;
  viewType?: string;
  subPageId?: string;
  hasWidgetFailed?: boolean;
  data: WidgetData;
  params?: Record<string, any>;
  widgetAttributes?: WidgetAttribute;
  header?: RenderableComponent<HeaderValue>;
  footer?: RenderableComponent<FooterValue>;
  sharedData?: Record<string, WidgetSharedData>;
}
