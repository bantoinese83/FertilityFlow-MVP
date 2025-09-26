import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { riskAssessments, patients, providers } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { ApiResponse, RiskAssessment, RiskFactor } from '@shared/api';

const createRiskAssessmentSchema = z.object({
  patientId: z.string().uuid(),
  assessmentType: z.enum(['pre_treatment', 'during_cycle', 'post_cycle']),
  overallRisk: z.enum(['low', 'medium', 'high']),
  riskFactors: z.array(z.object({
    category: z.enum(['medical', 'lifestyle', 'genetic', 'environmental']),
    factor: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
    description: z.string(),
    recommendations: z.array(z.string()).optional(),
  })),
  recommendations: z.string().optional(),
  notes: z.string().optional(),
});

const updateRiskAssessmentSchema = createRiskAssessmentSchema.partial();

export const getPatientRiskAssessments: RequestHandler = async (req, res) => {
  try {
    const patientId = req.params.patientId;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Verify the user has access to this patient's data
    const patient = await db
      .select()
      .from(patients)
      .where(eq(patients.id, patientId))
      .limit(1);

    if (patient.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      } as ApiResponse);
    }

    const patientData = patient[0];

    // Check if user is the patient or their provider
    if (patientData.userId !== userId && patientData.providerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      } as ApiResponse);
    }

    // Get risk assessments
    const assessments = await db
      .select({
        id: riskAssessments.id,
        patientId: riskAssessments.patientId,
        providerId: riskAssessments.providerId,
        assessmentType: riskAssessments.assessmentType,
        overallRisk: riskAssessments.overallRisk,
        riskFactors: riskAssessments.riskFactors,
        recommendations: riskAssessments.recommendations,
        notes: riskAssessments.notes,
        completedAt: riskAssessments.completedAt,
        createdAt: riskAssessments.createdAt,
        updatedAt: riskAssessments.updatedAt,
        patient: {
          id: patients.id,
          firstName: patients.userId, // This should be joined with users table
          lastName: patients.userId,
        },
        provider: {
          id: providers.id,
          firstName: providers.userId,
          lastName: providers.userId,
        },
      })
      .from(riskAssessments)
      .leftJoin(patients, eq(riskAssessments.patientId, patients.id))
      .leftJoin(providers, eq(riskAssessments.providerId, providers.id))
      .where(eq(riskAssessments.patientId, patientId))
      .orderBy(desc(riskAssessments.completedAt));

    return res.json({
      success: true,
      data: assessments,
    } as ApiResponse);
  } catch (error) {
    console.error('Get patient risk assessments error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const createRiskAssessment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = createRiskAssessmentSchema.parse(req.body);

    // Verify the user is a provider
    const provider = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1);

    if (provider.length === 0) {
      return res.status(403).json({
        success: false,
        error: 'Only providers can create risk assessments',
      } as ApiResponse);
    }

    // Verify the patient exists and is assigned to this provider
    const patient = await db
      .select()
      .from(patients)
      .where(and(eq(patients.id, body.patientId), eq(patients.providerId, provider[0].id)))
      .limit(1);

    if (patient.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found or not assigned to this provider',
      } as ApiResponse);
    }

    // Create risk assessment
    const newAssessment = await db
      .insert(riskAssessments)
      .values({
        patientId: body.patientId,
        providerId: provider[0].id,
        assessmentType: body.assessmentType,
        overallRisk: body.overallRisk,
        riskFactors: body.riskFactors,
        recommendations: body.recommendations,
        notes: body.notes,
      })
      .returning();

    return res.status(201).json({
      success: true,
      data: newAssessment[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Create risk assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const updateRiskAssessment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const assessmentId = req.params.assessmentId;

    if (!userId || !assessmentId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = updateRiskAssessmentSchema.parse(req.body);

    // Verify the user is a provider and owns this assessment
    const assessment = await db
      .select()
      .from(riskAssessments)
      .leftJoin(providers, eq(riskAssessments.providerId, providers.id))
      .where(and(eq(riskAssessments.id, assessmentId), eq(providers.userId, userId)))
      .limit(1);

    if (assessment.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Risk assessment not found or access denied',
      } as ApiResponse);
    }

    // Update risk assessment
    const updatedAssessment = await db
      .update(riskAssessments)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(riskAssessments.id, assessmentId))
      .returning();

    return res.json({
      success: true,
      data: updatedAssessment[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Update risk assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const deleteRiskAssessment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const assessmentId = req.params.assessmentId;

    if (!userId || !assessmentId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Verify the user is a provider and owns this assessment
    const assessment = await db
      .select()
      .from(riskAssessments)
      .leftJoin(providers, eq(riskAssessments.providerId, providers.id))
      .where(and(eq(riskAssessments.id, assessmentId), eq(providers.userId, userId)))
      .limit(1);

    if (assessment.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Risk assessment not found or access denied',
      } as ApiResponse);
    }

    // Delete risk assessment
    await db
      .delete(riskAssessments)
      .where(eq(riskAssessments.id, assessmentId));

    return res.json({
      success: true,
      message: 'Risk assessment deleted successfully',
    } as ApiResponse);
  } catch (error) {
    console.error('Delete risk assessment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
