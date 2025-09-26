import { Request, Response, NextFunction } from 'express';
import { verifyToken, JWTPayload } from '../lib/auth';
import { logAuditEvent, getClientInfo, AUDIT_ACTIONS, AUDIT_RESOURCES } from '../lib/audit';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(403).json({ error: 'Invalid or expired token' });
    return;
  }

  req.user = payload;
  next();
}

export function requireRole(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}

export function requirePatient(req: Request, res: Response, next: NextFunction): void {
  requireRole(['patient'])(req, res, next);
}

export function requireProvider(req: Request, res: Response, next: NextFunction): void {
  requireRole(['provider'])(req, res, next);
}

export function requireAnyRole(req: Request, res: Response, next: NextFunction): void {
  requireRole(['patient', 'provider'])(req, res, next);
}

// Audit middleware for logging user actions
export function auditMiddleware(action: string, resource: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Log the action
    const clientInfo = getClientInfo(req);
    logAuditEvent({
      userId: req.user?.userId,
      action,
      resource,
      details: {
        method: req.method,
        url: req.originalUrl,
        body: req.method !== 'GET' ? req.body : undefined,
      },
      ...clientInfo,
    });

    next();
  };
}
