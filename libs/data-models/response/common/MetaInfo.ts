export interface MetaInfo {
  appConfigHash?: string;
  clientConfigHashMap?: Record<string, string>;
  [key: string]: any;
}
