import { Request, Response, NextFunction } from 'express';
import userService from '../../services/userService';
import { AuthPayload } from '../../types';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    if (req.headers['x-api-key']) {
      const apiKey = req.headers['x-api-key'] as string;
      const user = await userService.findByApiKey(apiKey);
      if (user) {
        req.user = {
          userId: user.id,
          email: user.email,
          role: user.role,
        };
        return next();
      }
    }
    return next();
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const payload = userService.verifyToken(token);
    req.user = payload;
    next();
  } catch {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token',
      code: 'INVALID_TOKEN',
    });
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  if (req.user.role !== 'admin') {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Admin access required',
      code: 'ADMIN_REQUIRED',
    });
    return;
  }

  next();
}
