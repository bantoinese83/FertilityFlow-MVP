import { RequestHandler } from 'express';
import { db } from '../db/config';
import { 
  appointments, 
  patients, 
  providers, 
  messages, 
  patientMedications, 
  medications,
  patientProtocols,
  protocols,
  users
} from '../db/schema';
import { eq, and, gte, lte, desc, asc, sql } from 'drizzle-orm';
import { ApiResponse, PatientDashboardData, ProviderDashboardData } from '@shared/api';

// Helper function to safely convert dates to ISO strings
const toISOString = (date: string | Date | null | undefined): string => {
  if (!date) return new Date().toISOString();
  if (typeof date === 'string') return date;
  return date.toISOString();
};

export const getPatientDashboard: RequestHandler = async (req, res) => {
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

    const patient = patientData[0] as any;

    // Get upcoming appointments (next 7 days)
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    // Get upcoming appointments data
    const appointmentsData = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.patientId, patient.id),
          gte(appointments.appointmentDate, today.toISOString().split('T')[0]),
          lte(appointments.appointmentDate, nextWeek.toISOString().split('T')[0])
        )
      )
      .orderBy(asc(appointments.appointmentDate), asc(appointments.appointmentTime)) as any[];

    // Get provider IDs and user IDs for related data
    const providerIds = [...new Set(appointmentsData.map(apt => apt.providerId))].filter(Boolean);
    const providersData = providerIds.length > 0 ? await db
      .select()
      .from(providers)
      .where(sql`${providers.id} = ANY(${providerIds})`) as any[] : [];

    const userIds = [...new Set(providersData.map(p => p.userId))].filter(Boolean);
    const usersData = userIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${userIds})`) as any[] : [];

    // Create lookup maps
    const providersMap = new Map(providersData.map(p => [p.id, p]));
    const usersMap = new Map(usersData.map(u => [u.id, u]));

    const upcomingAppointments = appointmentsData.map(apt => {
      const provider = providersMap.get(apt.providerId);
      const providerUser = provider ? usersMap.get(provider.userId) : null;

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
        createdAt: apt.createdAt || new Date().toISOString(),
        updatedAt: apt.updatedAt || new Date().toISOString(),
        provider: provider ? {
          id: (provider as any).id,
          userId: (provider as any).userId,
          clinicAffiliation: (provider as any).clinicAffiliation,
          licenseNumber: (provider as any).licenseNumber,
          specialization: (provider as any).specialization,
          createdAt: toISOString((provider as any).createdAt),
          updatedAt: toISOString((provider as any).updatedAt),
          user: providerUser ? {
            id: (providerUser as any).id,
            email: (providerUser as any).email,
            firstName: (providerUser as any).firstName,
            lastName: (providerUser as any).lastName,
            phone: (providerUser as any).phone,
            address: (providerUser as any).address,
            dateOfBirth: (providerUser as any).dateOfBirth,
            role: (providerUser as any).role as 'patient' | 'provider',
            isActive: (providerUser as any).isActive,
            createdAt: toISOString((providerUser as any).createdAt),
            updatedAt: toISOString((providerUser as any).updatedAt),
          } : undefined,
        } : undefined,
      };
    });

    // Get today's medications data
    const todayStr = today.toISOString().split('T')[0];
    const medicationsData = await db
      .select()
      .from(patientMedications)
      .where(
        and(
          eq(patientMedications.patientId, patient.id),
          lte(patientMedications.startDate, todayStr),
          gte(patientMedications.endDate, todayStr)
        )
      )
      .orderBy(asc(patientMedications.scheduledTime)) as any[];

    // Get medication IDs for lookup
    const medicationIds = [...new Set(medicationsData.map(m => m.medicationId))].filter(Boolean);
    const medicationsInfo = medicationIds.length > 0 ? await db
      .select()
      .from(medications)
      .where(sql`${medications.id} = ANY(${medicationIds})`) as any[] : [];

    const medicationsMap = new Map(medicationsInfo.map(m => [m.id, m]));

    const todayMedications = medicationsData.map(med => ({
      id: (med as any).id,
      patientId: (med as any).patientId,
      medicationId: (med as any).medicationId,
      scheduledTime: (med as any).scheduledTime as string,
      startDate: (med as any).startDate as string,
      endDate: (med as any).endDate as string,
      administered: (med as any).administered,
      reminderSent: (med as any).reminderSent,
      notes: (med as any).notes,
      createdAt: toISOString((med as any).createdAt),
      updatedAt: toISOString((med as any).updatedAt),
      medication: medicationsMap.get(med.medicationId) ? {
        id: (medicationsMap.get(med.medicationId) as any).id,
        name: (medicationsMap.get(med.medicationId) as any).name,
        dosage: (medicationsMap.get(med.medicationId) as any).dosage,
        frequency: (medicationsMap.get(med.medicationId) as any).frequency,
        instructions: (medicationsMap.get(med.medicationId) as any).instructions,
        createdAt: toISOString((medicationsMap.get(med.medicationId) as any).createdAt),
        updatedAt: toISOString((medicationsMap.get(med.medicationId) as any).updatedAt),
      } : undefined,
    }));

    // Get recent messages data
    const messagesData = await db
      .select()
      .from(messages)
      .where(eq(messages.recipientId, userId))
      .orderBy(desc(messages.createdAt))
      .limit(10) as any[];

    // Get sender IDs for lookup
    const senderIds = [...new Set(messagesData.map(msg => msg.senderId))].filter(Boolean);
    const sendersData = senderIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${senderIds})`) as any[] : [];

    const sendersMap = new Map(sendersData.map(u => [u.id, u]));

    const recentMessages = messagesData.map(msg => ({
      id: (msg as any).id,
      senderId: (msg as any).senderId,
      recipientId: (msg as any).recipientId,
      content: (msg as any).content,
      isRead: (msg as any).isRead,
      readAt: toISOString((msg as any).readAt),
      createdAt: (msg as any).createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: (msg as any).updatedAt?.toISOString() || new Date().toISOString(),
      sender: sendersMap.get(msg.senderId) ? {
        id: (sendersMap.get(msg.senderId) as any).id,
        email: (sendersMap.get(msg.senderId) as any).email,
        firstName: (sendersMap.get(msg.senderId) as any).firstName,
        lastName: (sendersMap.get(msg.senderId) as any).lastName,
        phone: (sendersMap.get(msg.senderId) as any).phone,
        address: (sendersMap.get(msg.senderId) as any).address,
        dateOfBirth: (sendersMap.get(msg.senderId) as any).dateOfBirth,
        role: (sendersMap.get(msg.senderId) as any).role as 'patient' | 'provider',
        isActive: (sendersMap.get(msg.senderId) as any).isActive,
        createdAt: toISOString((sendersMap.get(msg.senderId) as any).createdAt),
        updatedAt: toISOString((sendersMap.get(msg.senderId) as any).updatedAt),
      } : undefined,
    }));

    // Get current protocol data
    const protocolData = await db
      .select()
      .from(patientProtocols)
      .where(
        and(
          eq(patientProtocols.patientId, patient.id),
          eq(patientProtocols.status, 'active')
        )
      )
      .limit(1) as any[];

    let currentProtocol = null;
    if (protocolData.length > 0) {
      const protocolId = protocolData[0].protocolId;
      const protocolInfo = await db
        .select()
        .from(protocols)
        .where(eq(protocols.id, protocolId))
        .limit(1) as any[];

      if (protocolInfo.length > 0) {
        currentProtocol = {
          id: (protocolData[0] as any).id,
          patientId: (protocolData[0] as any).patientId,
          protocolId: (protocolData[0] as any).protocolId,
          startDate: (protocolData[0] as any).startDate as string,
          currentStep: (protocolData[0] as any).currentStep,
          status: (protocolData[0] as any).status,
          notes: (protocolData[0] as any).notes,
          createdAt: toISOString((protocolData[0] as any).createdAt),
          updatedAt: toISOString((protocolData[0] as any).updatedAt),
          protocol: {
            id: (protocolInfo[0] as any).id,
            name: (protocolInfo[0] as any).name,
            description: (protocolInfo[0] as any).description,
            steps: (protocolInfo[0] as any).steps,
            duration: (protocolInfo[0] as any).duration,
            isActive: (protocolInfo[0] as any).isActive,
            createdAt: toISOString((protocolInfo[0] as any).createdAt),
            updatedAt: toISOString((protocolInfo[0] as any).updatedAt),
          },
        };
      }
    }

    const dashboardData: PatientDashboardData = {
      upcomingAppointments: upcomingAppointments.map(apt => ({
        id: (apt as any).id,
        patientId: (apt as any).patientId,
        providerId: (apt as any).providerId,
        type: (apt as any).type,
        title: (apt as any).title,
        description: (apt as any).description,
        appointmentDate: (apt as any).appointmentDate as string,
        appointmentTime: (apt as any).appointmentTime as string,
        duration: (apt as any).duration,
        status: (apt as any).status,
        location: (apt as any).location,
        notes: (apt as any).notes,
        createdAt: toISOString((apt as any).createdAt),
        updatedAt: toISOString((apt as any).updatedAt),
        provider: apt.provider ? {
          id: (apt.provider as any).id,
          userId: (apt.provider as any).userId,
          clinicAffiliation: (apt.provider as any).clinicAffiliation,
          licenseNumber: (apt.provider as any).licenseNumber,
          specialization: (apt.provider as any).specialization,
          createdAt: toISOString((apt.provider as any).createdAt),
          updatedAt: toISOString((apt.provider as any).updatedAt),
          user: apt.provider.user ? {
            id: (apt.provider.user as any).id,
            email: (apt.provider.user as any).email,
            firstName: (apt.provider.user as any).firstName,
            lastName: (apt.provider.user as any).lastName,
            phone: (apt.provider.user as any).phone,
            address: (apt.provider.user as any).address,
            dateOfBirth: (apt.provider.user as any).dateOfBirth,
            role: (apt.provider.user as any).role as 'patient' | 'provider',
            isActive: (apt.provider.user as any).isActive,
            createdAt: toISOString((apt.provider.user as any).createdAt),
            updatedAt: toISOString((apt.provider.user as any).updatedAt),
          } : undefined,
        } : undefined,
      })),
      todayMedications: todayMedications.map(med => ({
        id: (med as any).id,
        patientId: (med as any).patientId,
        medicationId: (med as any).medicationId,
        scheduledTime: (med as any).scheduledTime as string,
        startDate: (med as any).startDate as string,
        endDate: (med as any).endDate as string,
        administered: (med as any).administered,
        reminderSent: (med as any).reminderSent,
        notes: (med as any).notes,
        createdAt: toISOString((med as any).createdAt),
        updatedAt: toISOString((med as any).updatedAt),
        medication: med.medication ? {
          id: (med.medication as any).id,
          name: (med.medication as any).name,
          dosage: (med.medication as any).dosage,
          frequency: (med.medication as any).frequency,
          instructions: (med.medication as any).instructions,
          createdAt: toISOString((med.medication as any).createdAt),
          updatedAt: toISOString((med.medication as any).updatedAt),
        } : undefined,
      })),
      recentMessages: recentMessages.map(msg => ({
        id: (msg as any).id,
        senderId: (msg as any).senderId,
        recipientId: (msg as any).recipientId,
        content: (msg as any).content,
        isRead: (msg as any).isRead,
        readAt: toISOString((msg as any).readAt),
        createdAt: toISOString((msg as any).createdAt),
        updatedAt: toISOString((msg as any).updatedAt),
        sender: msg.sender ? {
          id: (msg.sender as any).id,
          email: (msg.sender as any).email,
          firstName: (msg.sender as any).firstName,
          lastName: (msg.sender as any).lastName,
          phone: (msg.sender as any).phone,
          address: (msg.sender as any).address,
          dateOfBirth: (msg.sender as any).dateOfBirth,
          role: (msg.sender as any).role as 'patient' | 'provider',
          isActive: (msg.sender as any).isActive,
          createdAt: toISOString((msg.sender as any).createdAt),
          updatedAt: toISOString((msg.sender as any).updatedAt),
        } : undefined,
      })),
      currentProtocol: currentProtocol && currentProtocol.length > 0 ? {
        id: (currentProtocol[0] as any).id,
        patientId: (currentProtocol[0] as any).patientId,
        protocolId: (currentProtocol[0] as any).protocolId,
        startDate: (currentProtocol[0] as any).startDate as string,
        currentStep: (currentProtocol[0] as any).currentStep,
        status: (currentProtocol[0] as any).status,
        notes: (currentProtocol[0] as any).notes,
          createdAt: toISOString((currentProtocol[0] as any).createdAt),
          updatedAt: toISOString((currentProtocol[0] as any).updatedAt),
        protocol: currentProtocol[0].protocol ? {
          id: (currentProtocol[0].protocol as any).id,
          name: (currentProtocol[0].protocol as any).name,
          description: (currentProtocol[0].protocol as any).description,
          steps: (currentProtocol[0].protocol as any).steps,
          duration: (currentProtocol[0].protocol as any).duration,
          isActive: (currentProtocol[0].protocol as any).isActive,
            createdAt: toISOString((currentProtocol[0].protocol as any).createdAt),
            updatedAt: toISOString((currentProtocol[0].protocol as any).updatedAt),
        } : undefined,
      } : undefined,
    };

    res.json({
      success: true,
      data: dashboardData,
    } as ApiResponse<PatientDashboardData>);
  } catch (error) {
    console.error('Get patient dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const getProviderDashboard: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Get provider record
    const providerData = await db
      .select()
      .from(providers)
      .where(eq(providers.userId, userId))
      .limit(1) as any[];

    if (providerData.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Provider record not found',
      } as ApiResponse);
    }

    const provider = providerData[0];

    // Get today's appointments
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Get today's appointments data
    const appointmentsData = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.providerId, provider.id),
          eq(appointments.appointmentDate, todayStr)
        )
      )
      .orderBy(asc(appointments.appointmentTime)) as any[];

    // Get patient IDs for lookup
    const patientIds = [...new Set(appointmentsData.map(apt => apt.patientId))].filter(Boolean);
    const patientsData = patientIds.length > 0 ? await db
      .select()
      .from(patients)
      .where(sql`${patients.id} = ANY(${patientIds})`) as any[] : [];

    const userIds = [...new Set(patientsData.map(p => p.userId))].filter(Boolean);
    const usersData = userIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${userIds})`) as any[] : [];

    const patientsMap = new Map(patientsData.map(p => [p.id, p]));
    const usersMap = new Map(usersData.map(u => [u.id, u]));

    const todayAppointments = appointmentsData.map(apt => {
      const patient = patientsMap.get(apt.patientId);
      const patientUser = patient ? usersMap.get(patient.userId) : null;

      return {
        id: (apt as any).id,
        patientId: (apt as any).patientId,
        providerId: (apt as any).providerId,
        type: (apt as any).type,
        title: (apt as any).title,
        description: (apt as any).description,
        appointmentDate: (apt as any).appointmentDate as string,
        appointmentTime: (apt as any).appointmentTime as string,
        duration: (apt as any).duration,
        status: (apt as any).status,
        location: (apt as any).location,
        notes: (apt as any).notes,
        createdAt: (apt as any).createdAt || new Date().toISOString(),
        updatedAt: (apt as any).updatedAt || new Date().toISOString(),
        patient: patient ? {
          id: (patient as any).id,
          userId: (patient as any).userId,
          currentCycleStatus: (patient as any).currentCycleStatus,
          lastMenstrualPeriod: (patient as any).lastMenstrualPeriod,
          initialDiagnosis: (patient as any).initialDiagnosis,
          insuranceInfo: (patient as any).insuranceInfo,
          emergencyContact: (patient as any).emergencyContact,
createdAt: toISOString((patient as any).createdAt),
        updatedAt: toISOString((patient as any).updatedAt),
        } : undefined,
      };
    });

    // Get active patients data
    const activePatientsData = await db
      .select()
      .from(patients)
      .where(eq(patients.providerId, provider.id))
      .orderBy(desc(patients.updatedAt))
      .limit(10) as any[];

    // Get user IDs for lookup
    const patientUserIds = [...new Set(activePatientsData.map(p => p.userId))].filter(Boolean);
    const patientUsersData = patientUserIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${patientUserIds})`) as any[] : [];

    const patientUsersMap = new Map(patientUsersData.map(u => [u.id, u]));

    const activePatients = activePatientsData.map(patient => ({
      id: (patient as any).id,
      userId: (patient as any).userId,
      providerId: (patient as any).providerId,
      currentCycleStatus: (patient as any).currentCycleStatus,
      lastMenstrualPeriod: (patient as any).lastMenstrualPeriod,
      initialDiagnosis: (patient as any).initialDiagnosis,
      insuranceInfo: (patient as any).insuranceInfo,
      emergencyContact: (patient as any).emergencyContact,
createdAt: toISOString((patient as any).createdAt),
        updatedAt: toISOString((patient as any).updatedAt),
      user: patientUsersMap.get(patient.userId) ? {
        id: (patientUsersMap.get(patient.userId) as any).id,
        email: (patientUsersMap.get(patient.userId) as any).email,
        firstName: (patientUsersMap.get(patient.userId) as any).firstName,
        lastName: (patientUsersMap.get(patient.userId) as any).lastName,
        phone: (patientUsersMap.get(patient.userId) as any).phone,
        address: (patientUsersMap.get(patient.userId) as any).address,
        dateOfBirth: (patientUsersMap.get(patient.userId) as any).dateOfBirth,
        role: (patientUsersMap.get(patient.userId) as any).role as 'patient' | 'provider',
        isActive: (patientUsersMap.get(patient.userId) as any).isActive,
        createdAt: toISOString((patientUsersMap.get(patient.userId) as any).createdAt),
        updatedAt: toISOString((patientUsersMap.get(patient.userId) as any).updatedAt),
      } : undefined,
    }));

    // Get unread messages data
    const messagesData = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.recipientId, userId),
          eq(messages.isRead, false)
        )
      )
      .orderBy(desc(messages.createdAt))
      .limit(10) as any[];

    // Get sender IDs for lookup
    const messageSenderIds = [...new Set(messagesData.map(msg => msg.senderId))].filter(Boolean);
    const messageSendersData = messageSenderIds.length > 0 ? await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${messageSenderIds})`) as any[] : [];

    const messageSendersMap = new Map(messageSendersData.map(u => [u.id, u]));

    const unreadMessages = messagesData.map(msg => ({
      id: (msg as any).id,
      senderId: (msg as any).senderId,
      recipientId: (msg as any).recipientId,
      content: (msg as any).content,
      isRead: (msg as any).isRead,
      readAt: toISOString((msg as any).readAt),
      createdAt: (msg as any).createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: (msg as any).updatedAt?.toISOString() || new Date().toISOString(),
      sender: messageSendersMap.get(msg.senderId) ? {
        id: (messageSendersMap.get(msg.senderId) as any).id,
        email: (messageSendersMap.get(msg.senderId) as any).email,
        firstName: (messageSendersMap.get(msg.senderId) as any).firstName,
        lastName: (messageSendersMap.get(msg.senderId) as any).lastName,
        phone: (messageSendersMap.get(msg.senderId) as any).phone,
        address: (messageSendersMap.get(msg.senderId) as any).address,
        dateOfBirth: (messageSendersMap.get(msg.senderId) as any).dateOfBirth,
        role: (messageSendersMap.get(msg.senderId) as any).role as 'patient' | 'provider',
        isActive: (messageSendersMap.get(msg.senderId) as any).isActive,
        createdAt: toISOString((messageSendersMap.get(msg.senderId) as any).createdAt),
        updatedAt: toISOString((messageSendersMap.get(msg.senderId) as any).updatedAt),
      } : undefined,
    }));

    // Get recent activity (simplified for now)
    const recentActivity = [
      ...todayAppointments.map(apt => ({
        type: 'appointment',
        id: apt.id,
        title: apt.title,
        time: apt.appointmentTime,
        patient: (apt as any).patient?.user?.firstName + ' ' + (apt as any).patient?.user?.lastName,
        createdAt: new Date((apt as any).createdAt).toISOString(),
      })),
      ...unreadMessages.map(msg => ({
        type: 'message',
        id: (msg as any).id,
        title: 'New message',
        patient: (msg as any).sender?.firstName + ' ' + (msg as any).sender?.lastName,
        createdAt: new Date((msg as any).createdAt).toISOString(),
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const dashboardData: ProviderDashboardData = {
      todayAppointments: todayAppointments.map(apt => ({
        ...apt,
        appointmentDate: apt.appointmentDate,
        appointmentTime: apt.appointmentTime,
        createdAt: apt.createdAt.toISOString(),
        updatedAt: apt.updatedAt.toISOString(),
        patient: apt.patient ? {
          ...apt.patient,
          lastMenstrualPeriod: (apt.patient as any).lastMenstrualPeriod,
          createdAt: new Date((apt.patient as any).createdAt).toISOString(),
          updatedAt: new Date((apt.patient as any).updatedAt).toISOString(),
          user: (apt.patient as any).user ? {
            ...(apt.patient as any).user,
            createdAt: new Date(((apt.patient as any).user as any).createdAt).toISOString(),
            updatedAt: new Date(((apt.patient as any).user as any).updatedAt).toISOString(),
          } : undefined,
        } : undefined,
      })),
      activePatients: activePatients.map(patient => ({
        ...patient,
        lastMenstrualPeriod: (patient as any).lastMenstrualPeriod,
        createdAt: new Date((patient as any).createdAt).toISOString(),
        updatedAt: new Date((patient as any).updatedAt).toISOString(),
        user: patient.user ? {
          ...patient.user,
          createdAt: new Date((patient.user as any).createdAt).toISOString(),
          updatedAt: new Date((patient.user as any).updatedAt).toISOString(),
        } : undefined,
      })),
      unreadMessages: unreadMessages.map(msg => ({
        ...msg,
        readAt: toISOString((msg as any).readAt),
        createdAt: new Date((msg as any).createdAt).toISOString(),
        updatedAt: new Date((msg as any).updatedAt).toISOString(),
        sender: msg.sender ? {
          ...msg.sender,
          createdAt: new Date((msg.sender as any).createdAt).toISOString(),
          updatedAt: new Date((msg.sender as any).updatedAt).toISOString(),
        } : undefined,
      })),
      recentActivity,
    };

    res.json({
      success: true,
      data: dashboardData,
    } as ApiResponse<ProviderDashboardData>);
  } catch (error) {
    console.error('Get provider dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
