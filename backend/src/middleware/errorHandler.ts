import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors';
import type { ResponseWrapper } from '@edubridge/aapi-models';

export function globalErrorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    const wrapper: ResponseWrapper<any> = {
      STATUS_CODE: err.statusCode,
      ERROR_MESSAGE: err.message,
    };
    return res.status(err.statusCode).json(wrapper);
  }

  console.error('Unhandled error:', err);

  const wrapper: ResponseWrapper<any> = {
    STATUS_CODE: 500,
    ERROR_MESSAGE: 'Internal server error',
  };
  res.status(500).json(wrapper);
}
