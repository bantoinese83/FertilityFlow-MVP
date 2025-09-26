import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { billingItems, payments, patients, providers } from '../db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { ApiResponse, BillingItem, Payment } from '@shared/api';

const createBillingItemSchema = z.object({
  patientId: z.string().uuid(),
  serviceType: z.string().min(1, 'Service type is required'),
  serviceName: z.string().min(1, 'Service name is required'),
  serviceDate: z.string().min(1, 'Service date is required'),
  quantity: z.number().int().positive().default(1),
  unitPrice: z.number().int().positive(), // Price in cents
  insuranceCoverage: z.number().int().min(0).optional(), // Amount in cents
  notes: z.string().optional(),
});

const createPaymentSchema = z.object({
  billingItemId: z.string().uuid().optional(),
  patientId: z.string().uuid(),
  amount: z.number().int().positive(), // Amount in cents
  paymentMethod: z.enum(['credit_card', 'bank_transfer', 'insurance', 'cash']).optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

export const getPatientBilling: RequestHandler = async (req, res) => {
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

    // Get billing items
    const billingItemsList = await db
      .select({
        id: billingItems.id,
        patientId: billingItems.patientId,
        providerId: billingItems.providerId,
        serviceType: billingItems.serviceType,
        serviceName: billingItems.serviceName,
        serviceDate: billingItems.serviceDate,
        quantity: billingItems.quantity,
        unitPrice: billingItems.unitPrice,
        totalAmount: billingItems.totalAmount,
        insuranceCoverage: billingItems.insuranceCoverage,
        patientResponsibility: billingItems.patientResponsibility,
        status: billingItems.status,
        notes: billingItems.notes,
        createdAt: billingItems.createdAt,
        updatedAt: billingItems.updatedAt,
      })
      .from(billingItems)
      .where(eq(billingItems.patientId, patientId))
      .orderBy(desc(billingItems.serviceDate));

    // Get payments
    const paymentsList = await db
      .select({
        id: payments.id,
        billingItemId: payments.billingItemId,
        patientId: payments.patientId,
        amount: payments.amount,
        paymentMethod: payments.paymentMethod,
        paymentDate: payments.paymentDate,
        transactionId: payments.transactionId,
        status: payments.status,
        notes: payments.notes,
        createdAt: payments.createdAt,
        updatedAt: payments.updatedAt,
      })
      .from(payments)
      .where(eq(payments.patientId, patientId))
      .orderBy(desc(payments.paymentDate));

    return res.json({
      success: true,
      data: {
        billingItems: billingItemsList,
        payments: paymentsList,
      },
    } as ApiResponse);
  } catch (error) {
    console.error('Get patient billing error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const createBillingItem: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = createBillingItemSchema.parse(req.body);

    // Verify the user is a provider
    const provider = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1);

    if (provider.length === 0) {
      return res.status(403).json({
        success: false,
        error: 'Only providers can create billing items',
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

    // Calculate totals
    const totalAmount = body.quantity * body.unitPrice;
    const insuranceCoverage = body.insuranceCoverage || 0;
    const patientResponsibility = totalAmount - insuranceCoverage;

    // Create billing item
    const newBillingItem = await db
      .insert(billingItems)
      .values({
        patientId: body.patientId,
        providerId: provider[0].id,
        serviceType: body.serviceType,
        serviceName: body.serviceName,
        serviceDate: body.serviceDate,
        quantity: body.quantity,
        unitPrice: body.unitPrice,
        totalAmount,
        insuranceCoverage,
        patientResponsibility,
        status: 'pending',
        notes: body.notes,
      })
      .returning();

    return res.status(201).json({
      success: true,
      data: newBillingItem[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Create billing item error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const createPayment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const body = createPaymentSchema.parse(req.body);

    // Verify the patient exists
    const patient = await db
      .select()
      .from(patients)
      .where(eq(patients.id, body.patientId))
      .limit(1);

    if (patient.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      } as ApiResponse);
    }

    // If billing item is specified, verify it exists and belongs to the patient
    if (body.billingItemId) {
      const billingItem = await db
        .select()
        .from(billingItems)
        .where(and(eq(billingItems.id, body.billingItemId), eq(billingItems.patientId, body.patientId)))
        .limit(1);

      if (billingItem.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Billing item not found or does not belong to this patient',
        } as ApiResponse);
      }
    }

    // Create payment
    const newPayment = await db
      .insert(payments)
      .values({
        billingItemId: body.billingItemId,
        patientId: body.patientId,
        amount: body.amount,
        paymentMethod: body.paymentMethod,
        transactionId: body.transactionId,
        status: 'completed',
        notes: body.notes,
      })
      .returning();

    // If billing item exists, update its status to paid if fully paid
    if (body.billingItemId) {
      const billingItem = await db
        .select()
        .from(billingItems)
        .where(eq(billingItems.id, body.billingItemId))
        .limit(1);

      if (billingItem.length > 0) {
        const item = billingItem[0];
        const totalPaid = await db
          .select({ total: sql<number>`SUM(${payments.amount})` })
          .from(payments)
          .where(and(eq(payments.billingItemId, body.billingItemId), eq(payments.status, 'completed')));

        const paidAmount = totalPaid[0]?.total || 0;

        if (paidAmount >= item.patientResponsibility) {
          await db
            .update(billingItems)
            .set({ status: 'paid', updatedAt: new Date() })
            .where(eq(billingItems.id, body.billingItemId));
        }
      }
    }

    return res.status(201).json({
      success: true,
      data: newPayment[0],
    } as ApiResponse);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input data',
        details: error.errors,
      } as ApiResponse);
    }

    console.error('Create payment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const getProviderBillingSummary: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Verify the user is a provider
    const provider = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1);

    if (provider.length === 0) {
      return res.status(403).json({
        success: false,
        error: 'Only providers can view billing summaries',
      } as ApiResponse);
    }

    const providerData = provider[0];

    // Get billing summary
    const summary = await db
      .select({
        totalBilled: sql<number>`SUM(${billingItems.totalAmount})`,
        totalPaid: sql<number>`SUM(${billingItems.patientResponsibility})`,
        totalPending: sql<number>`SUM(CASE WHEN ${billingItems.status} = 'pending' THEN ${billingItems.patientResponsibility} ELSE 0 END)`,
        totalOverdue: sql<number>`SUM(CASE WHEN ${billingItems.status} = 'overdue' THEN ${billingItems.patientResponsibility} ELSE 0 END)`,
      })
      .from(billingItems)
      .where(eq(billingItems.providerId, providerData.id));

    // Get recent billing items
    const recentItems = await db
      .select({
        id: billingItems.id,
        serviceName: billingItems.serviceName,
        serviceDate: billingItems.serviceDate,
        totalAmount: billingItems.totalAmount,
        status: billingItems.status,
        patientFirstName: patients.userId, // This should be joined with users table
        patientLastName: patients.userId,
      })
      .from(billingItems)
      .leftJoin(patients, eq(billingItems.patientId, patients.id))
      .where(eq(billingItems.providerId, providerData.id))
      .orderBy(desc(billingItems.serviceDate))
      .limit(10);

    return res.json({
      success: true,
      data: {
        summary: summary[0],
        recentItems,
      },
    } as ApiResponse);
  } catch (error) {
    console.error('Get provider billing summary error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
