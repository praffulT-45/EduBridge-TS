import { ResponsePageType } from './ResponsePageType';

export interface ActionResponseContext {
  type: ResponsePageType;
  tracking?: Record<string, string>;
  actionResponseContextType?: string;
}
