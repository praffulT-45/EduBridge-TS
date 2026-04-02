import { Style } from '../../Style';
import { ImageValue } from './ImageValue';
import { RichTextValue } from './RichTextValue';
import { Value } from './Value';

export interface CarouselDataValue extends Value {
  primaryImage: ImageValue;
  bannerImage?: ImageValue;
  componentTitle?: RichTextValue;
  badge?: RichTextValue;
  shimmer?: boolean;
  lottieURL?: string;
  containerStyle?: Style;
  thumbnail?: ImageValue;
  videoSrc?: string;
  overlayTitle?: RichTextValue;
  showShadow?: boolean;
  aspectRatio?: number;
  richTextValue?: RichTextValue[];
  viewType?: string;
}
