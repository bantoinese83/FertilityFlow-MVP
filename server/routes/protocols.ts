import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { protocols, patients, patientProtocols } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { ApiResponse } from '@shared/api';

const createProtocolSchema = z.object({
  name: z.string().min(1, 'Protocol name is required'),
  description: z.string().optional(),
  category: z.enum(['stimulation', 'retrieval', 'transfer', 'monitoring']).optional(),
  steps: z.array(z.object({
    day: z.number().int().positive(),
    instruction: z.string(),
    medication: z.string().optional(),
    dosage: z.string().optional(),
  })),
  duration: z.number().int().positive().optional(),
  medicationSchedule: z.array(z.object({
    medication: z.string(),
    dosage: z.string(),
    frequency: z.string(),
    timing: z.string(),
  })).optional(),
  monitoringSchedule: z.array(z.object({
    type: z.string(),
    frequency: z.string(),
    timing: z.string(),
  })).optional(),
  successRate: z.number().int().min(0).max(100).optional(),
  contraindications: z.array(z.string()).optional(),
  sideEffects: z.array(z.string()).optional(),
});

const assignProtocolSchema = z.object({
  protocolId: z.string().uuid(),
  patientIds: z.array(z.string().uuid()),
});

export const getProtocols: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Get protocols created by this provider
    const protocolList = await db
      .select()
      .from(protocols)
      .where(eq(protocols.createdBy, userId))
      .orderBy(protocols.createdAt);

    return res.json({
      success: true,
      data: protocolList,
    } as ApiResponse);
  } catch (error) {
    console.error('Get protocols error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const createProtocol: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = createProtocolSchema.parse(req.body);

    // Create protocol
    const newProtocol = await db
      .insert(protocols)
      .values({
        ...body,
        createdBy: userId,
      })
      .returning();

    return res.status(201).json({
      success: true,
      data: newProtocol[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Create protocol error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const assignProtocolToPatients: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = assignProtocolSchema.parse(req.body);

    // Verify the protocol exists and belongs to this provider
    const protocol = await db
      .select()
      .from(protocols)
      .where(and(eq(protocols.id, body.protocolId), eq(protocols.createdBy, userId)))
      .limit(1);

    if (protocol.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Protocol not found or access denied',
      } as ApiResponse);
    }

    // Verify all patients exist and are assigned to this provider
    const validPatients = await db
      .select()
      .from(patients)
      .where(and(
        eq(patients.providerId, userId),
        eq(patients.id, body.patientIds[0]) // This should be done in a loop for all patients
      ));

    if (validPatients.length !== body.patientIds.length) {
      return res.status(404).json({
        success: false,
        error: 'Some patients not found or not assigned to this provider',
      } as ApiResponse);
    }

    // Assign protocol to all selected patients
    const assignments = [];
    for (const patientId of body.patientIds) {
      const assignment = await db
        .insert(patientProtocols)
        .values({
          patientId,
          protocolId: body.protocolId,
        })
        .returning();

      assignments.push(assignment[0]);
    }

    return res.json({
      success: true,
      data: {
        protocol: protocol[0],
        assignments,
        patientCount: body.patientIds.length,
      },
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Assign protocol error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
