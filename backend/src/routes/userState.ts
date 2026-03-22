import { Router, Request, Response } from 'express';
import { authMiddleware } from '../auth';
import { AppError } from '../shared/errors';
import { buildSession } from '../shared/responseBuilder';
import { userService } from '../services/userService';
import type { ResponseWrapper, UserStateApiResponse, UserStateRequest } from '@edubridge/aapi-models';

const router = Router();

router.post('/user/state', authMiddleware, async (req: Request, res: Response) => {
  const _body = req.body as UserStateRequest;
  const user = (req as any).user;

  try {
    const response = await userService.getState(user);

    const wrapper: ResponseWrapper<UserStateApiResponse> = {
      RESPONSE: response,
      SESSION: buildSession(user),
      STATUS_CODE: 200,
    };

    res.json(wrapper);
  } catch (err: any) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ STATUS_CODE: err.statusCode, ERROR_MESSAGE: err.message } as ResponseWrapper<UserStateApiResponse>);
    }
    console.error('User state error:', err);
    res.status(500).json({ STATUS_CODE: 500, ERROR_MESSAGE: 'Failed to fetch user state' } as ResponseWrapper<UserStateApiResponse>);
  }
});

export default router;
