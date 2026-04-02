import { Style } from '../../Style';
import { ImageValue } from './ImageValue';
import { RichTextValue } from './RichTextValue';
import { TagValue } from './TagValue';
import { TitleValue } from './TitleValue';
import { Value } from './Value';

export interface HeaderValue extends Value {
  titleValue?: TitleValue;
  subTitleValue?: TitleValue;
  descriptionValue?: TitleValue;
  imageValue?: ImageValue;
  collapsible?: boolean;
  collapsed?: boolean;
  showHeader: boolean;
  showActionButton: boolean;
  actionButtonText?: string;
  bgColor?: string;
  style?: Style;
  tagValue?: TagValue;
  statusText?: RichTextValue;
  containerStyle?: Style;
  primaryTitleValue?: RichTextValue;
}
