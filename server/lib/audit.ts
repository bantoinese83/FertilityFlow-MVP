import { db } from '../db/config';
import { auditLogs } from '../db/schema';
import { Request } from 'express';

export interface AuditLogData {
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAuditEvent(data: AuditLogData): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: data.userId,
      action: data.action,
      resource: data.resource,
      resourceId: data.resourceId,
      details: data.details,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    });
  } catch (error) {
    console.error('Failed to log audit event:', error);
    // Don't throw error to avoid breaking the main operation
  }
}

export function getClientInfo(req: Request): { ipAddress?: string; userAgent?: string } {
  return {
    ipAddress: req.ip || req.connection.remoteAddress || req.socket.remoteAddress,
    userAgent: req.get('User-Agent'),
  };
}

// Common audit actions
export const AUDIT_ACTIONS = {
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  LOGIN_FAILED: 'LOGIN_FAILED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  PROFILE_UPDATED: 'PROFILE_UPDATED',
  MESSAGE_SENT: 'MESSAGE_SENT',
  MESSAGE_READ: 'MESSAGE_READ',
  APPOINTMENT_CREATED: 'APPOINTMENT_CREATED',
  APPOINTMENT_UPDATED: 'APPOINTMENT_UPDATED',
  APPOINTMENT_DELETED: 'APPOINTMENT_DELETED',
  MEDICATION_ADDED: 'MEDICATION_ADDED',
  MEDICATION_UPDATED: 'MEDICATION_UPDATED',
  MEDICATION_DELETED: 'MEDICATION_DELETED',
  PROTOCOL_ASSIGNED: 'PROTOCOL_ASSIGNED',
  PROTOCOL_UPDATED: 'PROTOCOL_UPDATED',
  RISK_ASSESSMENT_CREATED: 'RISK_ASSESSMENT_CREATED',
  RISK_ASSESSMENT_UPDATED: 'RISK_ASSESSMENT_UPDATED',
  RISK_ASSESSMENT_DELETED: 'RISK_ASSESSMENT_DELETED',
  BILLING_ITEM_CREATED: 'BILLING_ITEM_CREATED',
  PAYMENT_CREATED: 'PAYMENT_CREATED',
  CONTENT_CREATED: 'CONTENT_CREATED',
  CONTENT_UPDATED: 'CONTENT_UPDATED',
  CONTENT_DELETED: 'CONTENT_DELETED',
  DATA_ACCESSED: 'DATA_ACCESSED',
  DATA_EXPORTED: 'DATA_EXPORTED',
} as const;

export const AUDIT_RESOURCES = {
  USER: 'USER',
  PATIENT: 'PATIENT',
  PROVIDER: 'PROVIDER',
  APPOINTMENT: 'APPOINTMENT',
  MEDICATION: 'MEDICATION',
  MESSAGE: 'MESSAGE',
  PROTOCOL: 'PROTOCOL',
  RISK_ASSESSMENT: 'RISK_ASSESSMENT',
  BILLING: 'BILLING',
  CONTENT: 'CONTENT',
  AUDIT_LOG: 'AUDIT_LOG',
} as const;
