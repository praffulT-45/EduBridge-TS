import { Style } from '../../Style';
import { Value } from './Value';
import { RichTextValue } from './RichTextValue';

export interface ImageValue extends Value {
  imageMap?: Record<string, string>;
  edgeToEdge?: boolean;
  alternateText?: string;
  dynamicImageUrl?: string;
  aspectRatio?: string;
  source?: string;
  width: number;
  height: number;
  grayscaled?: boolean;
  imageText?: RichTextValue;
  resizeMode?: string;
  iconContainerStyle?: Style;
  layout?: Record<string, any>;
  viewType?: string;
  containerViewType?: string;
  iconSize?: string;
  style?: Record<string, any>;
}
