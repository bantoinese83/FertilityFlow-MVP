import { db } from '../db/config';
import { patientMedications, appointments, users, patients, providers, medications, notificationPreferences } from '../db/schema';
import { eq, and, lte, gte, isNull, sql } from 'drizzle-orm';
import { emailService } from './emailService';
import { smsService } from './smsService';

export interface ReminderData {
  type: 'medication' | 'appointment';
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone?: string;
  title: string;
  scheduledTime: string;
  details: string;
}

export async function getPendingReminders(): Promise<ReminderData[]> {
  // Skip database operations in development if configured
  if (process.env.SKIP_DATABASE_REMINDERS === 'true') {
    console.log('⏭️ Skipping database reminders (SKIP_DATABASE_REMINDERS=true)');
    return [];
  }

  const reminders: ReminderData[] = [];

  try {
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    // Get medication reminders data with configurable timing
    const medicationRemindersData = await db
      .select()
      .from(patientMedications)
      .where(
        and(
          eq(patientMedications.reminderSent, false),
          lte(patientMedications.scheduledTime, oneHourFromNow.toTimeString().slice(0, 5)),
          gte(patientMedications.scheduledTime, now.toTimeString().slice(0, 5))
        )
      );

    // Get appointment reminders with configurable timing
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const appointmentsRemindersData = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.appointmentDate, tomorrow.toISOString().split('T')[0]),
          eq(appointments.status, 'scheduled')
        )
      ) as any[];

    // Get all patient IDs for both medication and appointment reminders
    const patientIds = [
      ...new Set([
        ...medicationRemindersData.map(m => m.patientId),
        ...appointmentsRemindersData.map(a => a.patientId)
      ])
    ].filter(Boolean);

    if (patientIds.length === 0) {
      return reminders;
    }

    // Get patients data
    const patientsData = await db
      .select()
      .from(patients)
      .where(sql`${patients.id} = ANY(${patientIds})`);

    // Get user IDs for notification preferences lookup
    const userIds = [...new Set(patientsData.map(p => p.userId))].filter(Boolean);
    const usersData = await db
      .select()
      .from(users)
      .where(sql`${users.id} = ANY(${userIds})`);

    // Get notification preferences
    const preferencesData = await db
      .select()
      .from(notificationPreferences)
      .where(sql`${notificationPreferences.userId} = ANY(${userIds})`);

    // Get medication data for medication reminders
    const medicationIds = [...new Set(medicationRemindersData.map(m => m.medicationId))].filter(Boolean);
    const medicationsData = medicationIds.length > 0 ? await db
      .select()
      .from(medications)
      .where(sql`${medications.id} = ANY(${medicationIds})`) : [];

    const patientsMap = new Map<string, any>(patientsData.map(p => [p.id, p]));
    const usersMap = new Map<string, any>(usersData.map(u => [u.id, u]));
    const preferencesMap = new Map<string, any>(preferencesData.map(p => [p.userId, p]));
    const medicationsMap = new Map<string, any>(medicationsData.map(m => [m.id, m]));

    // Process medication reminders
    for (const med of medicationRemindersData) {
      const patient = patientsMap.get(med.patientId);
      const user = patient ? usersMap.get(patient.userId) : null;
      const preferences = user ? preferencesMap.get(user.id) : null;

      // Check if medication reminders are enabled
      if (!preferences?.medicationReminders) {
        continue;
      }

      const medication = medicationsMap.get(med.medicationId);

      reminders.push({
        type: 'medication',
        id: (med as any).id,
        patientId: (med as any).patientId,
        patientName: user ? `${(user as any).firstName} ${(user as any).lastName}` : 'Unknown patient',
        patientEmail: (user as any)?.email || '',
        patientPhone: (user as any)?.phone || '',
        title: `Medication reminder: ${(medication as any)?.name || 'Unknown medication'}`,
        scheduledTime: (med as any).scheduledTime as string,
        details: `Take ${(medication as any)?.name || 'medication'} (${(medication as any)?.dosage || 'dosage'})`,
      });
    }

    // Process appointment reminders
    for (const apt of appointmentsRemindersData) {
      const patient = patientsMap.get(apt.patientId);
      const user = patient ? usersMap.get(patient.userId) : null;
      const preferences = user ? preferencesMap.get(user.id) : null;

      // Check if appointment reminders are enabled
      if (!preferences?.appointmentReminders) {
        continue;
      }

      // Check if 24h reminders are enabled
      if (!preferences?.appointmentReminders24h) {
        continue;
      }

      reminders.push({
        type: 'appointment',
        id: (apt as any).id,
        patientId: (apt as any).patientId,
        patientName: user ? `${(user as any).firstName} ${(user as any).lastName}` : 'Unknown patient',
        patientEmail: (user as any)?.email || '',
        patientPhone: (user as any)?.phone || '',
        title: `Appointment Reminder`,
        scheduledTime: (apt as any).appointmentTime as string,
        details: `You have an appointment: ${(apt as any).title} (${(apt as any).type})`,
      });
    }

    return reminders;
  } catch (error) {
    console.error('❌ Error getting pending reminders:', error);
    return [];
  }
}

export async function markMedicationReminderSent(medicationId: string): Promise<void> {
  await db
    .update(patientMedications)
    .set({ reminderSent: true })
    .where(eq(patientMedications.id, medicationId));
}

export async function sendReminder(reminder: ReminderData): Promise<void> {
  console.log(`📧 Sending ${reminder.type} reminder to ${reminder.patientName}`);

  try {
    // Get user notification preferences
    const userId = await getUserIdFromPatientId(reminder.patientId);
    if (userId) {
      const [preferences] = await db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId))
        .limit(1);

      // Send email reminder if enabled
      if (preferences?.emailEnabled) {
        const emailSent = await emailService.sendReminderEmail({
          patientName: reminder.patientName,
          patientEmail: reminder.patientEmail,
          type: reminder.type,
          title: reminder.title,
          scheduledTime: reminder.scheduledTime,
          details: reminder.details,
        });
        console.log(`📧 Email reminder: ${emailSent ? '✅ Sent' : '❌ Failed'}`);
      } else {
        console.log('📧 Email reminders disabled for user');
      }

      // Send SMS reminder if enabled
      if (preferences?.smsEnabled && reminder.patientPhone) {
        const smsSent = await smsService.sendReminderSMS({
          patientName: reminder.patientName,
          patientPhone: reminder.patientPhone,
          type: reminder.type,
          title: reminder.title,
          scheduledTime: reminder.scheduledTime,
          details: reminder.details,
        });
        console.log(`📱 SMS reminder: ${smsSent ? '✅ Sent' : '❌ Failed'}`);
      } else {
        console.log('📱 SMS reminders disabled or no phone number');
      }
    } else {
      // Fallback to default behavior if no preferences found
      const emailSent = await emailService.sendReminderEmail({
        patientName: reminder.patientName,
        patientEmail: reminder.patientEmail,
        type: reminder.type,
        title: reminder.title,
        scheduledTime: reminder.scheduledTime,
        details: reminder.details,
      });

      const smsSent = await smsService.sendReminderSMS({
        patientName: reminder.patientName,
        patientPhone: reminder.patientPhone || '',
        type: reminder.type,
        title: reminder.title,
        scheduledTime: reminder.scheduledTime,
        details: reminder.details,
      });

      console.log(`📊 Reminder delivery status: Email: ${emailSent ? '✅' : '❌'}, SMS: ${smsSent ? '✅' : '❌'}`);
    }

    // Mark medication reminders as sent
    if (reminder.type === 'medication') {
      await markMedicationReminderSent(reminder.id);
    }
  } catch (error) {
    console.error('❌ Error sending reminder:', error);
  }
}

// Helper function to get user ID from patient ID
async function getUserIdFromPatientId(patientId: string): Promise<string | null> {
  try {
    const [patient] = await db
      .select()
      .from(patients)
      .where(eq(patients.id, patientId))
      .limit(1);

    return patient?.userId || null;
  } catch (error) {
    console.error('Error getting user ID from patient ID:', error);
    return null;
  }
}

export async function processReminders(): Promise<void> {
  try {
    const reminders = await getPendingReminders();
    
    for (const reminder of reminders) {
      await sendReminder(reminder);
    }
    
    console.log(`Processed ${reminders.length} reminders`);
  } catch (error) {
    console.error('Error processing reminders:', error);
  }
}
