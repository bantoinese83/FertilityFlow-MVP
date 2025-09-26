import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { users, patients, providers } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { hashPassword, verifyPassword, generateToken, loginSchema, registerSchema } from '../lib/auth';
import { logAuditEvent, getClientInfo, AUDIT_ACTIONS, AUDIT_RESOURCES } from '../lib/audit';
import { ApiResponse, AuthResponse, User, Patient, Provider } from '@shared/api';

export const login: RequestHandler = async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const clientInfo = getClientInfo(req);

    // Find user by email
    const user = await db.select().from(users).where(eq(users.email, email)).limit(1);
    
    if (user.length === 0) {
      await logAuditEvent({
        action: AUDIT_ACTIONS.LOGIN_FAILED,
        resource: AUDIT_RESOURCES.USER,
        details: { email, reason: 'User not found' },
        ...clientInfo,
      });
      
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      } as ApiResponse);
    }

    const userData = user[0];

    // Verify password
    const isValidPassword = await verifyPassword(password, userData.passwordHash);
    if (!isValidPassword) {
      await logAuditEvent({
        action: AUDIT_ACTIONS.LOGIN_FAILED,
        resource: AUDIT_RESOURCES.USER,
        details: { email, reason: 'Invalid password' },
        ...clientInfo,
      });
      
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      } as ApiResponse);
    }

    // Check if user is active
    if (!userData.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated',
      } as ApiResponse);
    }

    // Get additional user data based on role
    let additionalData: Patient | Provider | null = null;
    let patientId: string | undefined;
    let providerId: string | undefined;

    if (userData.role === 'patient') {
      const patientData = await db
        .select()
        .from(patients)
        .where(eq(patients.userId, userData.id))
        .limit(1);
      if (patientData.length > 0) {
        patientId = patientData[0].id;
        additionalData = {
          id: patientData[0].id,
          userId: patientData[0].userId,
          providerId: patientData[0].providerId,
          currentCycleStatus: patientData[0].currentCycleStatus,
          lastMenstrualPeriod: patientData[0].lastMenstrualPeriod,
          initialDiagnosis: patientData[0].initialDiagnosis,
          insuranceInfo: patientData[0].insuranceInfo,
          emergencyContact: patientData[0].emergencyContact,
          createdAt: patientData[0].createdAt?.toISOString() || new Date().toISOString(),
          updatedAt: patientData[0].updatedAt?.toISOString() || new Date().toISOString(),
        } as Patient;
      }
    } else if (userData.role === 'provider') {
      const providerData = await db
        .select()
        .from(providers)
        .where(eq(providers.userId, userData.id))
        .limit(1);
      if (providerData.length > 0) {
        providerId = providerData[0].id;
        additionalData = {
          id: providerData[0].id,
          userId: providerData[0].userId,
          clinicAffiliation: providerData[0].clinicAffiliation,
          licenseNumber: providerData[0].licenseNumber,
          specialization: providerData[0].specialization,
          createdAt: providerData[0].createdAt?.toISOString() || new Date().toISOString(),
          updatedAt: providerData[0].updatedAt?.toISOString() || new Date().toISOString(),
        } as Provider;
      }
    }

    // Generate JWT token
    const token = generateToken({
      userId: userData.id,
      email: userData.email,
      role: userData.role as 'patient' | 'provider',
      patientId,
      providerId,
    });


    // Log successful login
    await logAuditEvent({
      userId: userData.id,
      action: AUDIT_ACTIONS.LOGIN,
      resource: AUDIT_RESOURCES.USER,
      details: { email, role: userData.role },
      ...clientInfo,
    });

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        user: {
          id: userData.id,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone || undefined,
          address: userData.address || undefined,
          dateOfBirth: userData.dateOfBirth || undefined,
          role: userData.role as 'patient' | 'provider',
          isActive: userData.isActive,
          createdAt: userData.createdAt.toISOString(),
          updatedAt: userData.updatedAt.toISOString(),
        },
        token,
      },
    };

    res.json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const register: RequestHandler = async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, role } = registerSchema.parse(req.body);
    const clientInfo = getClientInfo(req);

    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'User with this email already exists',
      } as ApiResponse);
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const newUser = await db.insert(users).values({
      email,
      passwordHash,
      firstName,
      lastName,
      phone,
      role,
    }).returning();

    const userData = newUser[0];

    // Create role-specific record
    if (role === 'patient') {
      await db.insert(patients).values({
        userId: userData.id,
      });
    } else if (role === 'provider') {
      await db.insert(providers).values({
        userId: userData.id,
      });
    }

    // Generate JWT token
    const token = generateToken({
      userId: userData.id,
      email: userData.email,
      role: userData.role as 'patient' | 'provider',
    });

    // Log registration
    await logAuditEvent({
      userId: userData.id,
      action: AUDIT_ACTIONS.PROFILE_UPDATED,
      resource: AUDIT_RESOURCES.USER,
      details: { email, role, action: 'registration' },
      ...clientInfo,
    });

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        user: {
          id: userData.id,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone,
          address: userData.address,
          dateOfBirth: userData.dateOfBirth,
          role: userData.role as 'patient' | 'provider',
          isActive: userData.isActive,
          createdAt: userData.createdAt.toISOString(),
          updatedAt: userData.updatedAt.toISOString(),
        },
        token,
      },
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Registration error:', error);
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

export const getProfile: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Get user data
    const userData = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (userData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      } as ApiResponse);
    }

    const user = userData[0];

    // Get additional data based on role
    let additionalData: Patient | Provider | null = null;
    if (user.role === 'patient') {
      const patientData = await db
        .select()
        .from(patients)
        .where(eq(patients.userId, userId))
        .limit(1);
      if (patientData.length > 0) {
        const patient = patientData[0];
        additionalData = {
          id: patient.id,
          userId: patient.userId,
          providerId: patient.providerId,
          currentCycleStatus: patient.currentCycleStatus,
          lastMenstrualPeriod: patient.lastMenstrualPeriod,
          initialDiagnosis: patient.initialDiagnosis,
          insuranceInfo: patient.insuranceInfo,
          emergencyContact: patient.emergencyContact,
          createdAt: patient.createdAt?.toISOString() || new Date().toISOString(),
          updatedAt: patient.updatedAt?.toISOString() || new Date().toISOString(),
        } as Patient;
      }
    } else if (user.role === 'provider') {
      const providerData = await db
        .select()
        .from(providers)
        .where(eq(providers.userId, userId))
        .limit(1);
      if (providerData.length > 0) {
        const provider = providerData[0];
        additionalData = {
          id: provider.id,
          userId: provider.userId,
          clinicAffiliation: provider.clinicAffiliation,
          licenseNumber: provider.licenseNumber,
          specialization: provider.specialization,
          createdAt: provider.createdAt?.toISOString() || new Date().toISOString(),
          updatedAt: provider.updatedAt?.toISOString() || new Date().toISOString(),
        } as Provider;
      }
    }

    const response: ApiResponse<User> = {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        address: user.address,
        dateOfBirth: user.dateOfBirth,
        role: user.role as 'patient' | 'provider',
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    };

    res.json(response);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const updateProfile: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { firstName, lastName, phone, address, dateOfBirth } = req.body;
    const clientInfo = getClientInfo(req);

    // Update user data
    await db
      .update(users)
      .set({
        firstName,
        lastName,
        phone,
        address,
        dateOfBirth,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    // Log profile update
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.PROFILE_UPDATED,
      resource: AUDIT_RESOURCES.USER,
      details: { firstName, lastName, phone },
      ...clientInfo,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
    } as ApiResponse);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
