import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { appointments, patients, providers, users } from '../db/schema';
import { eq, and, gte, lte, desc, asc, or, sql } from 'drizzle-orm';
import { logAuditEvent, getClientInfo, AUDIT_ACTIONS, AUDIT_RESOURCES } from '../lib/audit';
import { ApiResponse, Appointment, PaginatedResponse } from '@shared/api';

const createAppointmentSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  type: z.string().min(1, 'Appointment type is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  appointmentTime: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format'),
  duration: z.number().min(15).max(480).default(30),
  location: z.string().optional(),
  notes: z.string().optional(),
});

const updateAppointmentSchema = createAppointmentSchema.partial().extend({
  status: z.enum(['scheduled', 'completed', 'cancelled', 'rescheduled']).optional(),
});

const getAppointmentsSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.string().optional(),
  type: z.string().optional(),
});

export const createAppointment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Only providers can create appointments
    if (req.user?.role !== 'provider') {
      return res.status(403).json({
        success: false,
        error: 'Only providers can create appointments',
      } as ApiResponse);
    }

    const appointmentData = createAppointmentSchema.parse(req.body);
    const clientInfo = getClientInfo(req);

    // Get provider record
    const provider = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1);

    if (provider.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Provider record not found',
      } as ApiResponse);
    }

    // Verify patient exists and is assigned to this provider
    const patient = await db
      .select()
      .from(patients)
      .where(
        and(
          eq(patients.id, appointmentData.patientId),
          eq(patients.providerId, provider[0].id)
        )
      )
      .limit(1);

    if (patient.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found or not assigned to you',
      } as ApiResponse);
    }

    // Create appointment
    const newAppointment = await db.insert(appointments).values({
      patientId: appointmentData.patientId,
      providerId: provider[0].id,
      type: appointmentData.type,
      title: appointmentData.title,
      description: appointmentData.description,
      appointmentDate: appointmentData.appointmentDate,
      appointmentTime: appointmentData.appointmentTime,
      duration: appointmentData.duration,
      location: appointmentData.location,
      notes: appointmentData.notes,
    }).returning();

    // Log appointment creation
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.APPOINTMENT_CREATED,
      resource: AUDIT_RESOURCES.APPOINTMENT,
      resourceId: newAppointment[0].id,
      details: {
        patientId: appointmentData.patientId,
        type: appointmentData.type,
        date: appointmentData.appointmentDate,
        time: appointmentData.appointmentTime,
      },
      ...clientInfo,
    });

    res.status(201).json({
      success: true,
      data: {
        ...newAppointment[0],
        appointmentDate: newAppointment[0].appointmentDate,
        appointmentTime: newAppointment[0].appointmentTime,
        createdAt: newAppointment[0].createdAt.toISOString(),
        updatedAt: newAppointment[0].updatedAt.toISOString(),
      },
      message: 'Appointment created successfully',
    } as ApiResponse<Appointment>);
  } catch (error) {
    console.error('Create appointment error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.errors.map(e => e.message).join(', '),
      } as ApiResponse);
    }
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const getAppointments: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { page, limit, startDate, endDate, status, type } = getAppointmentsSchema.parse(req.query);
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereCondition;
    
    if (req.user?.role === 'patient') {
      // Get patient record
      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.userId, userId))
        .limit(1);

      if (patient.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Patient record not found',
        } as ApiResponse);
      }

      whereCondition = eq(appointments.patientId, patient[0].id);
    } else if (req.user?.role === 'provider') {
      // Get provider record
      const provider = await db
        .select()
        .from(providers)
        .where(eq(providers.userId, userId))
        .limit(1);

      if (provider.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Provider record not found',
        } as ApiResponse);
      }

      whereCondition = eq(appointments.providerId, provider[0].id);
    } else {
      return res.status(403).json({
        success: false,
        error: 'Invalid user role',
      } as ApiResponse);
    }

    // Add additional filters
    const filters = [whereCondition];
    
    if (startDate) {
      filters.push(gte(appointments.appointmentDate, startDate));
    }
    if (endDate) {
      filters.push(lte(appointments.appointmentDate, endDate));
    }
    if (status) {
      filters.push(eq(appointments.status, status));
    }
    if (type) {
      filters.push(eq(appointments.type, type));
    }

    // Get appointments data
    const appointmentsData = await db
      .select()
      .from(appointments)
      .where(and(...filters))
      .orderBy(asc(appointments.appointmentDate), asc(appointments.appointmentTime))
      .limit(limitNum)
      .offset(offset);

    // Get patient and provider data separately to avoid complex joins
    const patientIds = [...new Set(appointmentsData.map(apt => apt.patientId))];
    const providerIds = [...new Set(appointmentsData.map(apt => apt.providerId))];

    const patientsData = patientIds.length > 0 ? await db
      .select()
      .from(patients)
      .where(sql`${patients.id} = ANY(${patientIds})`) : [];

    const providersData = providerIds.length > 0 ? await db
      .select()
      .from(providers)
      .where(sql`${providers.id} = ANY(${providerIds})`) : [];

    const userIds = [
      ...patientsData.map(p => p.userId),
      ...providersData.map(p => p.userId)
    ].filter(Boolean);

    const usersData = userIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${userIds})`) : [];

    // Get total count
    const totalCount = await db
      .select({ count: appointments.id })
      .from(appointments)
      .where(and(...filters));

    const total = totalCount.length;
    const totalPages = Math.ceil(total / limitNum);

    // Create lookup maps
    const patientsMap = new Map(patientsData.map(p => [p.id, p]));
    const providersMap = new Map(providersData.map(p => [p.id, p]));
    const usersMap = new Map(usersData.map(u => [u.id, u]));

    const response: PaginatedResponse<Appointment> = {
      success: true,
      data: appointmentsData.map(apt => {
        const patient = patientsMap.get(apt.patientId);
        const provider = providersMap.get(apt.providerId);

        return {
          id: apt.id,
          patientId: apt.patientId,
          providerId: apt.providerId,
          type: apt.type,
          title: apt.title,
          description: apt.description,
          appointmentDate: apt.appointmentDate as string,
          appointmentTime: apt.appointmentTime as string,
          duration: apt.duration,
          status: apt.status,
          location: apt.location,
          notes: apt.notes,
          createdAt: apt.createdAt?.toISOString() || new Date().toISOString(),
          updatedAt: apt.updatedAt?.toISOString() || new Date().toISOString(),
          patient: patient ? {
            id: (patient as any).id,
            userId: (patient as any).userId,
            currentCycleStatus: (patient as any).currentCycleStatus,
            lastMenstrualPeriod: (patient as any).lastMenstrualPeriod,
            initialDiagnosis: (patient as any).initialDiagnosis,
            insuranceInfo: (patient as any).insuranceInfo,
            emergencyContact: (patient as any).emergencyContact,
            createdAt: (patient as any).createdAt?.toISOString() || new Date().toISOString(),
            updatedAt: (patient as any).updatedAt?.toISOString() || new Date().toISOString(),
          } : undefined,
          provider: provider ? {
            id: (provider as any).id,
            userId: (provider as any).userId,
            clinicAffiliation: (provider as any).clinicAffiliation,
            licenseNumber: (provider as any).licenseNumber,
            specialization: (provider as any).specialization,
            createdAt: (provider as any).createdAt?.toISOString() || new Date().toISOString(),
            updatedAt: (provider as any).updatedAt?.toISOString() || new Date().toISOString(),
          } : undefined,
        };
      }),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    };

    res.json(response);
  } catch (error) {
    console.error('Get appointments error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.errors.map(e => e.message).join(', '),
      } as ApiResponse);
    }
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const updateAppointment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { appointmentId } = req.params;
    const updateData = updateAppointmentSchema.parse(req.body);
    const clientInfo = getClientInfo(req);

    // Get appointment
    const appointment = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (appointment.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found',
      } as ApiResponse);
    }

    // Check permissions
    if (req.user?.role === 'patient') {
      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.userId, userId))
        .limit(1);

      if (patient.length === 0 || patient[0].id !== appointment[0].patientId) {
        return res.status(403).json({
          success: false,
          error: 'You can only update your own appointments',
        } as ApiResponse);
      }
    } else if (req.user?.role === 'provider') {
      const provider = await db
        .select()
        .from(providers)
        .where(eq(providers.userId, userId))
        .limit(1);

      if (provider.length === 0 || provider[0].id !== appointment[0].providerId) {
        return res.status(403).json({
          success: false,
          error: 'You can only update your own appointments',
        } as ApiResponse);
      }
    }

    // Update appointment
    const updatedAppointment = await db
      .update(appointments)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, appointmentId))
      .returning();

    // Log appointment update
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.APPOINTMENT_UPDATED,
      resource: AUDIT_RESOURCES.APPOINTMENT,
      resourceId: appointmentId,
      details: updateData,
      ...clientInfo,
    });

    res.json({
      success: true,
      data: {
        ...updatedAppointment[0],
        appointmentDate: updatedAppointment[0].appointmentDate,
        appointmentTime: updatedAppointment[0].appointmentTime,
        createdAt: updatedAppointment[0].createdAt.toISOString(),
        updatedAt: updatedAppointment[0].updatedAt.toISOString(),
      },
      message: 'Appointment updated successfully',
    } as ApiResponse<Appointment>);
  } catch (error) {
    console.error('Update appointment error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.errors.map(e => e.message).join(', '),
      } as ApiResponse);
    }
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const deleteAppointment: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { appointmentId } = req.params;
    const clientInfo = getClientInfo(req);

    // Get appointment
    const appointment = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (appointment.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Appointment not found',
      } as ApiResponse);
    }

    // Only providers can delete appointments
    if (req.user?.role !== 'provider') {
      return res.status(403).json({
        success: false,
        error: 'Only providers can delete appointments',
      } as ApiResponse);
    }

    // Verify provider owns this appointment
    const provider = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1);

    if (provider.length === 0 || provider[0].id !== appointment[0].providerId) {
      return res.status(403).json({
        success: false,
        error: 'You can only delete your own appointments',
      } as ApiResponse);
    }

    // Delete appointment
    await db
      .delete(appointments)
      .where(eq(appointments.id, appointmentId));

    // Log appointment deletion
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.APPOINTMENT_DELETED,
      resource: AUDIT_RESOURCES.APPOINTMENT,
      resourceId: appointmentId,
      ...clientInfo,
    });

    res.json({
      success: true,
      message: 'Appointment deleted successfully',
    } as ApiResponse);
  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
