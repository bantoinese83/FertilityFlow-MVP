import { RequestHandler } from "express";
import { z } from "zod";
import { db } from "../db/config";
import { intakeForms, treatmentOutcomes, labResults } from "../db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { invalidateCache } from "../middleware/cache";

// Validation schemas
const createIntakeFormSchema = z.object({
  patientId: z.string().uuid(),
  formType: z.enum(['initial_consultation', 'medical_history', 'fertility_assessment', 'treatment_plan']),
  formData: z.record(z.any()),
  notes: z.string().optional(),
});

const updateIntakeFormSchema = createIntakeFormSchema.partial().extend({
  status: z.enum(['draft', 'submitted', 'reviewed', 'approved']).optional(),
  reviewedBy: z.string().uuid().optional(),
});

const createTreatmentOutcomeSchema = z.object({
  patientId: z.string().uuid(),
  protocolId: z.string().uuid().optional(),
  treatmentCycle: z.number().min(1),
  startDate: z.string().transform(str => new Date(str)),
  endDate: z.string().transform(str => new Date(str)).optional(),
  outcome: z.enum(['ongoing', 'cancelled', 'no_eggs', 'no_fertilization', 'no_transfer', 'biochemical_pregnancy', 'clinical_pregnancy', 'live_birth', 'miscarriage']).optional(),
  eggsRetrieved: z.number().optional(),
  eggsFertilized: z.number().optional(),
  embryosTransferred: z.number().optional(),
  embryoQuality: z.enum(['poor', 'fair', 'good', 'excellent']).optional(),
  pregnancyTestDate: z.string().transform(str => new Date(str)).optional(),
  pregnancyTestResult: z.boolean().optional(),
  betaHCG: z.number().optional(),
  ultrasoundDate: z.string().transform(str => new Date(str)).optional(),
  fetalHeartbeat: z.boolean().optional(),
  dueDate: z.string().transform(str => new Date(str)).optional(),
  birthDate: z.string().transform(str => new Date(str)).optional(),
  birthWeight: z.number().optional(),
  complications: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

const createLabResultSchema = z.object({
  patientId: z.string().uuid(),
  testType: z.enum(['hormone_panel', 'semen_analysis', 'genetic_testing', 'blood_work']),
  testName: z.string().min(1),
  testDate: z.string().transform(str => new Date(str)),
  results: z.record(z.any()),
  normalRanges: z.record(z.any()).optional(),
  interpretation: z.string().optional(),
  providerNotes: z.string().optional(),
});

// Intake Forms
export const getPatientIntakeForms: RequestHandler = async (req, res) => {
  try {
    const { patientId } = req.params;

    const forms = await db
      .select()
      .from(intakeForms)
      .where(eq(intakeForms.patientId, patientId))
      .orderBy(desc(intakeForms.createdAt));

    res.json(forms);
  } catch (error) {
    console.error('Error fetching intake forms:', error);
    res.status(500).json({ error: 'Failed to fetch intake forms' });
  }
};

export const createIntakeForm: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can create intake forms' });
    }

    const validatedData = createIntakeFormSchema.parse(req.body);

    const [newForm] = await db
      .insert(intakeForms)
      .values({
        ...validatedData,
        providerId: req.user.providerId,
      })
      .returning();

    res.status(201).json(newForm);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error creating intake form:', error);
    res.status(500).json({ error: 'Failed to create intake form' });
  }
};

export const updateIntakeForm: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can update intake forms' });
    }

    const { id } = req.params;
    const validatedData = updateIntakeFormSchema.parse(req.body);

    const updateData: any = {
      ...validatedData,
      updatedAt: new Date()
    };

    if (validatedData.status === 'submitted') {
      updateData.submittedAt = new Date();
    } else if (validatedData.status === 'reviewed') {
      updateData.reviewedAt = new Date();
      updateData.reviewedBy = req.user.providerId;
    }

    const [updatedForm] = await db
      .update(intakeForms)
      .set(updateData)
      .where(eq(intakeForms.id, id))
      .returning();

    if (!updatedForm) {
      return res.status(404).json({ error: 'Intake form not found' });
    }

    res.json(updatedForm);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error updating intake form:', error);
    res.status(500).json({ error: 'Failed to update intake form' });
  }
};

// Treatment Outcomes
export const getPatientTreatmentOutcomes: RequestHandler = async (req, res) => {
  try {
    const { patientId } = req.params;

    const outcomes = await db
      .select()
      .from(treatmentOutcomes)
      .where(eq(treatmentOutcomes.patientId, patientId))
      .orderBy(desc(treatmentOutcomes.startDate));

    res.json(outcomes);
  } catch (error) {
    console.error('Error fetching treatment outcomes:', error);
    res.status(500).json({ error: 'Failed to fetch treatment outcomes' });
  }
};

export const createTreatmentOutcome: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can create treatment outcomes' });
    }

    const validatedData = createTreatmentOutcomeSchema.parse(req.body);

    const [newOutcome] = await db
      .insert(treatmentOutcomes)
      .values({
        ...validatedData,
        createdBy: req.user.providerId,
      })
      .returning();

    res.status(201).json(newOutcome);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error creating treatment outcome:', error);
    res.status(500).json({ error: 'Failed to create treatment outcome' });
  }
};

// Lab Results
export const getPatientLabResults: RequestHandler = async (req, res) => {
  try {
    const { patientId } = req.params;

    const results = await db
      .select()
      .from(labResults)
      .where(eq(labResults.patientId, patientId))
      .orderBy(desc(labResults.testDate));

    res.json(results);
  } catch (error) {
    console.error('Error fetching lab results:', error);
    res.status(500).json({ error: 'Failed to fetch lab results' });
  }
};

export const createLabResult: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can create lab results' });
    }

    const validatedData = createLabResultSchema.parse(req.body);

    const [newResult] = await db
      .insert(labResults)
      .values({
        ...validatedData,
        createdBy: req.user.providerId,
      })
      .returning();

    // Invalidate lab results cache
    invalidateCache('/api/clinical/lab-results');

    res.status(201).json(newResult);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error creating lab result:', error);
    res.status(500).json({ error: 'Failed to create lab result' });
  }
};
