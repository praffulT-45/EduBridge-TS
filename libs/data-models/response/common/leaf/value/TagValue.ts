import { Style } from '../../Style';
import { ImageValue } from './ImageValue';
import { RichTextValue } from './RichTextValue';
import { TextStyle } from './TextStyle';
import { Value } from './Value';

export interface TagValue extends Value {
  text: string;
  textStyle?: TextStyle;
  textColor?: string;
  backgroundColor?: string;
  image?: ImageValue;
  style?: Style;
  containerStyle?: Style;
  richText?: RichTextValue;
  tooltipText?: string;
}
