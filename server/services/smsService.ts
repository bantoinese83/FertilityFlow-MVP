import twilio from 'twilio';
import { config } from 'dotenv';

// Load environment variables
config();

// Twilio configuration
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '+1234567890';
const TWILIO_FROM_NAME = process.env.TWILIO_FROM_NAME || 'FertilityFlow';

export interface SMSData {
  to: string;
  message: string;
}

export interface ReminderSMSData {
  patientName: string;
  patientPhone: string;
  type: 'medication' | 'appointment';
  title: string;
  scheduledTime: string;
  details: string;
}

class SMSService {
  private twilioConfigured: boolean;
  private client: twilio.Twilio | null = null;

  constructor() {
    // Validate credentials before creating client
    const hasValidAccountSid = TWILIO_ACCOUNT_SID && TWILIO_ACCOUNT_SID.startsWith('AC');
    const hasValidAuthToken = TWILIO_AUTH_TOKEN && TWILIO_AUTH_TOKEN.length > 10;
    const hasValidPhoneNumber = TWILIO_PHONE_NUMBER && TWILIO_PHONE_NUMBER !== '+1234567890';

    this.twilioConfigured = !!(hasValidAccountSid && hasValidAuthToken && hasValidPhoneNumber);

    if (this.twilioConfigured) {
      try {
        this.client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
        console.log('📱 SMS service configured with Twilio');
      } catch (error) {
        console.warn('⚠️ Failed to initialize Twilio client:', error);
        this.twilioConfigured = false;
        this.client = null;
      }
    } else {
      console.warn('⚠️ Twilio not configured. SMS features will not work.');
      console.warn('Please set TWILIO_ACCOUNT_SID (must start with "AC"), TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in your environment variables.');
    }
  }

  async sendSMS(smsData: SMSData): Promise<boolean> {
    try {
      if (!this.twilioConfigured || !this.client) {
        console.error('❌ Twilio not configured');
        return false;
      }

      // Validate phone number format (basic validation)
      if (!this.isValidPhoneNumber(smsData.to)) {
        console.error(`❌ Invalid phone number format: ${smsData.to}`);
        return false;
      }

      const message = await this.client.messages.create({
        body: smsData.message,
        from: TWILIO_PHONE_NUMBER,
        to: smsData.to,
      });

      console.log(`✅ SMS sent via Twilio to ${smsData.to}: ${message.sid}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send SMS:', error);
      return false;
    }
  }

  private isValidPhoneNumber(phone: string): boolean {
    // Basic phone number validation
    // Accepts formats like: +1234567890, 123-456-7890, (123) 456-7890, etc.
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  async sendReminderSMS(reminderData: ReminderSMSData): Promise<boolean> {
    const message = this.buildReminderMessage(reminderData);

    return await this.sendSMS({
      to: reminderData.patientPhone,
      message,
    });
  }

  private buildReminderMessage(reminderData: ReminderSMSData): string {
    const { type, title, scheduledTime, details } = reminderData;

    const messages = {
      medication: `🔔 FertilityFlow Reminder\n\nHi ${reminderData.patientName},\n\n⏰ Time for your medication!\n📋 ${details}\n🕐 Scheduled: ${scheduledTime}\n\nOpen FertilityFlow for details: ${process.env.APP_URL || 'fertilityflow.com'}`,
      appointment: `🔔 FertilityFlow Reminder\n\nHi ${reminderData.patientName},\n\n📅 You have an upcoming appointment\n📋 ${details}\n🕐 Time: ${scheduledTime}\n\nOpen FertilityFlow for details: ${process.env.APP_URL || 'fertilityflow.com'}`,
    };

    return messages[type] || messages.appointment;
  }

  async sendWelcomeSMS(phone: string, name: string, role: 'patient' | 'provider'): Promise<boolean> {
    const roleText = role === 'patient' ? 'Patient Portal' : 'Provider Dashboard';
    const message = `🎉 Welcome to FertilityFlow!\n\nHi ${name},\n\nYour ${roleText} account has been created successfully.\n\nAccess your dashboard: ${process.env.APP_URL || 'fertilityflow.com'}\n\nQuestions? Contact our support team.`;

    return await this.sendSMS({
      to: phone,
      message,
    });
  }

  async sendVerificationSMS(phone: string, verificationCode: string): Promise<boolean> {
    const message = `🔐 FertilityFlow Verification\n\nYour verification code is: ${verificationCode}\n\nThis code will expire in 10 minutes.\n\nDo not share this code with anyone.`;

    return await this.sendSMS({
      to: phone,
      message,
    });
  }

  async sendAppointmentConfirmationSMS(
    phone: string,
    patientName: string,
    appointmentType: string,
    appointmentDate: string,
    appointmentTime: string
  ): Promise<boolean> {
    const message = `✅ Appointment Confirmed\n\nHi ${patientName},\n\nYour ${appointmentType} appointment has been scheduled for:\n📅 ${appointmentDate}\n🕐 ${appointmentTime}\n\nOpen FertilityFlow to view details: ${process.env.APP_URL || 'fertilityflow.com'}`;

    return await this.sendSMS({
      to: phone,
      message,
    });
  }

  async sendMedicationReminderSMS(
    phone: string,
    patientName: string,
    medicationName: string,
    dosage: string,
    scheduledTime: string
  ): Promise<boolean> {
    const message = `💊 Medication Reminder\n\nHi ${patientName},\n\n⏰ Time to take: ${medicationName} (${dosage})\n🕐 Scheduled: ${scheduledTime}\n\nOpen FertilityFlow for more details: ${process.env.APP_URL || 'fertilityflow.com'}`;

    return await this.sendSMS({
      to: phone,
      message,
    });
  }
}

// Export singleton instance
export const smsService = new SMSService();
export default smsService;
