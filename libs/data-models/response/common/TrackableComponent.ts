import { TrackingData } from '../tracking/TrackingData';

export interface TrackableComponent {
  tracking?: Record<string, string>;
  trackingData?: TrackingData;
}
