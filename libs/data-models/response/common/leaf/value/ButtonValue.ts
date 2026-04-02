import { Value } from './Value';

export interface ButtonValue extends Value {
  title?: string;
  subtitle?: string;
  enabled?: boolean;
}
