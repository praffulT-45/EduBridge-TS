import { Action } from '../Action';
import { RenderableComponentTypeV4 } from '../RenderableComponentTypeV4';
import { TrackableComponent } from '../TrackableComponent';
import { ImageValue } from './value/ImageValue';
import { Value } from './value/Value';

export interface RenderableComponent<T extends Value> extends TrackableComponent {
  value?: T;
  action?: Action;
  rcType?: RenderableComponentTypeV4;
  lenderLogo?: ImageValue;
}
