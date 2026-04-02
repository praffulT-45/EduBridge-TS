import { Value } from './Value';

export interface TextValue extends Value {
  text?: string;
  subtitle?: string;
}
