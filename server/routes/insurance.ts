import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { insurance, patients } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { ApiResponse, Insurance } from '@shared/api';

const createInsuranceSchema = z.object({
  providerName: z.string().min(1, 'Provider name is required'),
  policyNumber: z.string().min(1, 'Policy number is required'),
  groupNumber: z.string().optional(),
  memberId: z.string().optional(),
  coverageType: z.enum(['primary', 'secondary', 'supplemental']).optional(),
  deductible: z.number().int().positive().optional(),
  coinsurance: z.number().int().min(0).max(100).optional(),
  copay: z.number().int().min(0).optional(),
  outOfPocketMax: z.number().int().positive().optional(),
  effectiveDate: z.string().optional(),
  expirationDate: z.string().optional(),
  authorizationRequired: z.boolean().default(false),
  preAuthNumber: z.string().optional(),
  notes: z.string().optional(),
});

const updateInsuranceSchema = createInsuranceSchema.partial();

export const getPatientInsurance: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Get patient record
    const patientData = await db
      .select()
      .from(patients)
      .where(eq(patients.userId, userId))
      .limit(1);

    if (patientData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found',
      } as ApiResponse);
    }

    const patient = patientData[0];

    // Get insurance records
    const insuranceRecords = await db
      .select()
      .from(insurance)
      .where(and(eq(insurance.patientId, patient.id), eq(insurance.isActive, true)))
      .orderBy(insurance.createdAt);

    return res.json({
      success: true,
      data: insuranceRecords,
    } as ApiResponse);
  } catch (error) {
    console.error('Get patient insurance error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const createInsurance: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = createInsuranceSchema.parse(req.body);

    // Get patient record
    const patientData = await db
      .select()
      .from(patients)
      .where(eq(patients.userId, userId))
      .limit(1);

    if (patientData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found',
      } as ApiResponse);
    }

    const patient = patientData[0];

    // Create insurance record
    const newInsurance = await db
      .insert(insurance)
      .values({
        patientId: patient.id,
        ...body,
      })
      .returning();

    return res.status(201).json({
      success: true,
      data: newInsurance[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Create insurance error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const updateInsurance: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const insuranceId = req.params.insuranceId;

    if (!userId || !insuranceId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = updateInsuranceSchema.parse(req.body);

    // Verify ownership
    const patientData = await db
      .select()
      .from(patients)
      .where(eq(patients.userId, userId))
      .limit(1);

    if (patientData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found',
      } as ApiResponse);
    }

    const patient = patientData[0];

    // Update insurance record
    const updatedInsurance = await db
      .update(insurance)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(and(eq(insurance.id, insuranceId), eq(insurance.patientId, patient.id)))
      .returning();

    if (updatedInsurance.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Insurance record not found',
      } as ApiResponse);
    }

    return res.json({
      success: true,
      data: updatedInsurance[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Update insurance error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const deleteInsurance: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const insuranceId = req.params.insuranceId;

    if (!userId || !insuranceId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Verify ownership
    const patientData = await db
      .select()
      .from(patients)
      .where(eq(patients.userId, userId))
      .limit(1);

    if (patientData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found',
      } as ApiResponse);
    }

    const patient = patientData[0];

    // Soft delete insurance record
    const deletedInsurance = await db
      .update(insurance)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(and(eq(insurance.id, insuranceId), eq(insurance.patientId, patient.id)))
      .returning();

    if (deletedInsurance.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Insurance record not found',
      } as ApiResponse);
    }

    return res.json({
      success: true,
      message: 'Insurance record deleted successfully',
    } as ApiResponse);
  } catch (error) {
    console.error('Delete insurance error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
