import { Constraint } from '../action/Constraint';
import { ActionValidationMeta } from './ActionValidationMeta';
import { NonWidgetizeRedirection } from './NonWidgetizeRedirection';
import { LoginType } from '../enums/LoginType';
import { PermissionType } from '../enums/PermissionType';
import { WidgetLevelTracking } from '../tracking/WidgetLevelTracking';

export interface Action {
  screenType?: string;
  type: string;
  omnitureData?: string;
  originalUrl?: string;
  url?: string;
  params: Record<string, any>;
  validationMeta?: ActionValidationMeta;
  tracking: Record<string, string>;
  fallback?: Action;
  loginType: LoginType;
  constraints?: Constraint[];
  requiredPermissionType?: PermissionType;
  widgetTracking?: WidgetLevelTracking;
  nonWidgetizeRedirection?: NonWidgetizeRedirection;
  customTrackingEvents?: Record<string, string>[];
  triggerExtraStandardEvents?: string[];
  encryption?: Record<string, any>;
  loaderContent?: Record<string, any>;
}
