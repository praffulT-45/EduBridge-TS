import { TextStyle } from './TextStyle';
import { Value } from './Value';

export interface TitleValue extends Value {
  text?: string;
  style?: TextStyle;
}
