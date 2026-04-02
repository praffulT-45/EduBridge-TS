/**
 * @edubridge/data-models
 *
 * Page-driven rendering architecture types, mirroring the structural
 * patterns from sm-aapi-models (sumo-common-models). These types form
 * the foundation for the widget/slot/page rendering framework.
 *
 * Usage:
 *   import { PageResponse, Widget, Action, Style } from '@edubridge/data-models';
 */

// ═══════════════════════════════════════════════════════════════════════
// Common — DataSync
// ═══════════════════════════════════════════════════════════════════════
export { DataSyncType } from './common/datasync/DataSyncType';

// ═══════════════════════════════════════════════════════════════════════
// Response — Common (Action, Style, enums, leaf components)
// ═══════════════════════════════════════════════════════════════════════
export type { Action } from './response/common/Action';
export type { ActionValidationMeta } from './response/common/ActionValidationMeta';
export type { Style } from './response/common/Style';
export type { TrackableComponent } from './response/common/TrackableComponent';
export type { ABTrackableComponent } from './response/common/ABTrackableComponent';
export type { NonWidgetizeRedirection } from './response/common/NonWidgetizeRedirection';
export { NonWidgetizeRedirectionType } from './response/common/NonWidgetizeRedirectionType';
export { RenderableComponentTypeV4 } from './response/common/RenderableComponentTypeV4';
export type { MetaInfo } from './response/common/MetaInfo';
export type { WidgetAttribute } from './response/common/WidgetAttribute';
export { WidgetSkin } from './response/common/WidgetSkin';
export type { ResponseWrapper } from './response/common/ResponseWrapper';

// Response — Enums
export { LoginType } from './response/enums/LoginType';
export { PermissionType } from './response/enums/PermissionType';

// Response — Tracking
export type { TrackingData } from './response/tracking/TrackingData';
export type { WidgetLevelTracking } from './response/tracking/WidgetLevelTracking';

// Response — Action
export type { Constraint } from './response/action/Constraint';

// ═══════════════════════════════════════════════════════════════════════
// Response — Leaf values (RenderableComponent, Value hierarchy)
// ═══════════════════════════════════════════════════════════════════════
export type { RenderableComponent } from './response/common/leaf/RenderableComponent';
export type { Value } from './response/common/leaf/value/Value';
export type { TextValue } from './response/common/leaf/value/TextValue';
export type { TextStyle } from './response/common/leaf/value/TextStyle';
export type { ButtonValue } from './response/common/leaf/value/ButtonValue';
export type { ImageValue } from './response/common/leaf/value/ImageValue';
export type { RichTextValue } from './response/common/leaf/value/RichTextValue';
export type { RichButtonValue } from './response/common/leaf/value/RichButtonValue';
export type { TagValue } from './response/common/leaf/value/TagValue';
export type { TitleValue } from './response/common/leaf/value/TitleValue';
export type { HeaderValue } from './response/common/leaf/value/HeaderValue';
export type { FooterValue } from './response/common/leaf/value/FooterValue';
export type { SharedDataValue } from './response/common/leaf/value/SharedDataValue';
export type { WidgetSharedData } from './response/common/leaf/value/WidgetSharedData';
export type { CarouselDataValue } from './response/common/leaf/value/CarouselDataValue';

// ═══════════════════════════════════════════════════════════════════════
// Response — Page (Widget, Slot, PageData, PageResponse)
// ═══════════════════════════════════════════════════════════════════════
export { SlotType } from './response/page/v4/SlotType';
export { WidgetTypeV4 } from './response/page/v4/WidgetTypeV4';
export type { SlotData } from './response/page/v4/SlotData';
export type { WidgetSlotData } from './response/page/v4/WidgetSlotData';
export type { Widget } from './response/page/v4/Widget';
export type { WidgetData } from './response/page/v4/WidgetData';
export type { BasePageData } from './response/page/v4/BasePageData';
export type { PageData } from './response/page/v4/PageData';
export type { PageTag } from './response/page/v4/PageTag';
export type { PageMeta } from './response/page/v4/PageMeta';
export type { PrefetchPage } from './response/page/v4/PrefetchPage';
export type { AudioNudge } from './response/page/v4/AudioNudge';
export type { RedirectionObject } from './response/page/v4/RedirectionObject';
export type { BasePageResponse } from './response/page/v4/BasePageResponse';
export type { PageResponse } from './response/page/v4/PageResponse';
export type { SubPageResponse } from './response/page/v4/SubPageResponse';

// Response — Page Layout
export type { LayoutDetails } from './response/page/v4/layout/LayoutDetails';
export type { ActionBarDetails } from './response/page/v4/layout/ActionBarDetails';
export type { ThemeDetails } from './response/page/v4/layout/ThemeDetails';
export { LayoutSectionType } from './response/page/v4/layout/LayoutSectionType';
export { PageType } from './response/page/v4/layout/PageType';

// ═══════════════════════════════════════════════════════════════════════
// Response — Action Page
// ═══════════════════════════════════════════════════════════════════════
export type { ActionPageResponse } from './response/page/action/v1/ActionPageResponse';
export type { ActionResponseContext } from './response/page/action/v1/ActionResponseContext';
export { ResponsePageType } from './response/page/action/v1/ResponsePageType';
export type { TrackingContext as ActionTrackingContext } from './response/page/action/v1/actionResponseContext/TrackingContext';

// ═══════════════════════════════════════════════════════════════════════
// Response — Session
// ═══════════════════════════════════════════════════════════════════════
export type { SessionResponse } from './response/session/v1/SessionResponse';

// ═══════════════════════════════════════════════════════════════════════
// Response — User State
// ═══════════════════════════════════════════════════════════════════════
export type { UserStateApiResponse } from './response/user/state/v4/UserStateApiResponse';
export type { AppEntryResponseContext } from './response/user/state/v4/AppEntryResponseContext';
export type { UserStateVersions } from './response/user/state/v4/UserStateVersions';

// ═══════════════════════════════════════════════════════════════════════
// Response — DataSync
// ═══════════════════════════════════════════════════════════════════════
export type { DataSyncResponse } from './response/datasync/DataSyncResponse';

// ═══════════════════════════════════════════════════════════════════════
// Request — Page Fetch
// ═══════════════════════════════════════════════════════════════════════
export type { PageRequest } from './request/page/v4/PageRequest';
export type { PageContext } from './request/page/v4/PageContext';
export type { RequestContext } from './request/page/v4/RequestContext';
export { RequestType } from './request/page/v4/RequestType';
export type { LocationContext } from './request/page/v4/LocationContext';
export type { SlotContext } from './request/page/v4/SlotContext';
export type { TrackingContext as RequestTrackingContext } from './request/page/v4/TrackingContext';

// ═══════════════════════════════════════════════════════════════════════
// Request — Action
// ═══════════════════════════════════════════════════════════════════════
export type { ActionPageRequest } from './request/page/action/v1/ActionPageRequest';
export type { ActionRequestContext } from './request/page/action/v1/ActionRequestContext';
export { ActionType } from './request/page/action/v1/ActionType';

// ═══════════════════════════════════════════════════════════════════════
// Request — User State
// ═══════════════════════════════════════════════════════════════════════
export type { UserStateRequest } from './request/user/state/v4/UserStateRequest';
export type { AppEntryRequestContext } from './request/user/state/v4/AppEntryRequestContext';
export { AppEntryRequestType } from './request/user/state/v4/AppEntryRequestType';

// ═══════════════════════════════════════════════════════════════════════
// Request — DataSync
// ═══════════════════════════════════════════════════════════════════════
export type { DataSyncRequest } from './request/datasync/DataSyncRequest';
