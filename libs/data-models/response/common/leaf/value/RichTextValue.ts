import { Style } from '../../Style';
import { TextStyle } from './TextStyle';
import { TextValue } from './TextValue';

export interface RichTextValue extends TextValue {
  textColor?: string;
  textSize?: number;
  icon?: any;
  noOfLines?: number;
  containerStyle?: Style;
  style?: TextStyle;
  styles?: TextStyle[];
  specialTextsMapper?: Record<string, TextStyle>;
  actionButtons?: any[];
  shimmerDisabled?: boolean;
}
