import { Action } from '../../common/Action';

export interface RedirectionObject {
  statusCode: number;
  url: string;
  redirectionAction?: Action;
}
