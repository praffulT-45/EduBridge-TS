import { RichTextValue } from './RichTextValue';
import { TitleValue } from './TitleValue';
import { ImageValue } from './ImageValue';
import { Value } from './Value';

export interface FooterValue extends Value {
  subTitleValue?: TitleValue;
  titleValue?: TitleValue;
  imageValue?: ImageValue;
  footerData?: Record<string, any>;
  richText?: RichTextValue;
}
