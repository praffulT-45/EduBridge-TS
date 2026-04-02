import { TrackableComponent } from './TrackableComponent';

export interface ABTrackableComponent extends TrackableComponent {
  serverAppliedABs?: Record<string, string>;
}
