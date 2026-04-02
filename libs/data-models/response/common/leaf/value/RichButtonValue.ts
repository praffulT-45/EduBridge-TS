import { Style } from '../../Style';
import { ButtonValue } from './ButtonValue';
import { ImageValue } from './ImageValue';
import { RichTextValue } from './RichTextValue';
import { TagValue } from './TagValue';

export interface RichButtonValue extends ButtonValue {
  buttonColor?: string;
  buttonTextColor?: string;
  buttonTextSize?: number;
  buttonTextWeight?: string;
  borderColor?: string;
  borderRadius?: number;
  iconRight?: ImageValue;
  style?: Style;
  buttonTextContainerStyle?: Style;
  tag?: RichTextValue;
  tagValue?: TagValue;
  toolTipText?: string;
  buttonTextFontFamily?: string;
}
