import sgMail from '@sendgrid/mail';
import nodemailer from 'nodemailer';
import { config } from 'dotenv';

// Load environment variables
config();

// Configure SendGrid
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@fertilityflow.com';
const SENDGRID_FROM_NAME = process.env.SENDGRID_FROM_NAME || 'FertilityFlow';

// Configure fallback email service (Nodemailer)
const NODEMAILER_HOST = process.env.NODEMAILER_HOST || 'smtp.sendgrid.net';
const NODEMAILER_PORT = parseInt(process.env.NODEMAILER_PORT || '587');
const NODEMAILER_USER = process.env.NODEMAILER_USER || '';
const NODEMAILER_PASS = process.env.NODEMAILER_PASS || '';

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
  templateId?: string;
  templateData?: Record<string, any>;
}

export interface ReminderEmailData {
  patientName: string;
  patientEmail: string;
  type: 'medication' | 'appointment';
  title: string;
  scheduledTime: string;
  details: string;
  additionalInfo?: string;
}

class EmailService {
  private sendgridConfigured: boolean;
  private nodemailerConfigured: boolean;
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    // Check if SendGrid is configured with valid API key
    const hasValidSendGridKey = SENDGRID_API_KEY && SENDGRID_API_KEY.startsWith('SG.');
    this.sendgridConfigured = !!(hasValidSendGridKey && SENDGRID_FROM_EMAIL);

    // Check if Nodemailer is configured
    this.nodemailerConfigured = !!(NODEMAILER_HOST && NODEMAILER_USER && NODEMAILER_PASS);

    if (this.sendgridConfigured) {
      try {
        sgMail.setApiKey(SENDGRID_API_KEY);
        console.log('📧 Email service configured with SendGrid');
      } catch (error) {
        console.warn('⚠️ Failed to configure SendGrid:', error);
        this.sendgridConfigured = false;
      }
    } else if (this.nodemailerConfigured) {
      try {
        this.transporter = nodemailer.createTransport({
          host: NODEMAILER_HOST,
          port: NODEMAILER_PORT,
          secure: NODEMAILER_PORT === 465, // true for 465, false for other ports
          auth: {
            user: NODEMAILER_USER,
            pass: NODEMAILER_PASS,
          },
        });
        console.log('📧 Email service configured with Nodemailer');
      } catch (error) {
        console.warn('⚠️ Failed to configure Nodemailer:', error);
        this.nodemailerConfigured = false;
        this.transporter = null;
      }
    } else {
      console.warn('⚠️ No email service configured. Email features will not work.');
      console.warn('Please set SENDGRID_API_KEY (must start with "SG.") or configure Nodemailer settings.');
    }
  }

  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      if (this.sendgridConfigured) {
        return await this.sendWithSendGrid(emailData);
      } else if (this.nodemailerConfigured && this.transporter) {
        return await this.sendWithNodemailer(emailData);
      } else {
        console.error('❌ No email service available');
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to send email:', error);
      return false;
    }
  }

  private async sendWithSendGrid(emailData: EmailData): Promise<boolean> {
    const msg = {
      to: emailData.to,
      from: {
        email: SENDGRID_FROM_EMAIL,
        name: SENDGRID_FROM_NAME,
      },
      subject: emailData.subject,
      html: emailData.html,
      text: emailData.text,
    };

    try {
      await sgMail.send(msg);
      console.log(`✅ Email sent via SendGrid to ${emailData.to}`);
      return true;
    } catch (error) {
      console.error('❌ SendGrid email failed:', error);
      return false;
    }
  }

  private async sendWithNodemailer(emailData: EmailData): Promise<boolean> {
    if (!this.transporter) return false;

    const mailOptions = {
      from: `"${SENDGRID_FROM_NAME}" <${SENDGRID_FROM_EMAIL}>`,
      to: emailData.to,
      subject: emailData.subject,
      html: emailData.html,
      text: emailData.text,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent via Nodemailer to ${emailData.to}`);
      return true;
    } catch (error) {
      console.error('❌ Nodemailer email failed:', error);
      return false;
    }
  }

  async sendReminderEmail(reminderData: ReminderEmailData): Promise<boolean> {
    const subject = `${reminderData.type === 'medication' ? 'Medication' : 'Appointment'} Reminder - FertilityFlow`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${subject}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
            <h1 style="color: #2563eb; margin-bottom: 20px;">${reminderData.title}</h1>

            <p>Dear ${reminderData.patientName},</p>

            <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #374151; margin-top: 0;">Reminder Details:</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="margin: 10px 0;"><strong>Type:</strong> ${reminderData.type === 'medication' ? 'Medication' : 'Appointment'}</li>
                <li style="margin: 10px 0;"><strong>Scheduled Time:</strong> ${reminderData.scheduledTime}</li>
                <li style="margin: 10px 0;"><strong>Details:</strong> ${reminderData.details}</li>
                ${reminderData.additionalInfo ? `<li style="margin: 10px 0;"><strong>Additional Information:</strong> ${reminderData.additionalInfo}</li>` : ''}
              </ul>
            </div>

            <p style="color: #6b7280; font-size: 14px;">
              This is an automated reminder from FertilityFlow.
              Please contact your healthcare provider if you have any questions.
            </p>

            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.APP_URL || 'http://localhost:3000'}"
                 style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Open FertilityFlow
              </a>
            </div>
          </div>

          <div style="text-align: center; color: #9ca3af; font-size: 12px;">
            <p>FertilityFlow - Secure IVF Care Management Platform</p>
            <p>HIPAA Compliant • End-to-End Encrypted</p>
          </div>
        </body>
      </html>
    `;

    const text = `
      FertilityFlow Reminder

      Dear ${reminderData.patientName},

      ${reminderData.title}

      Type: ${reminderData.type === 'medication' ? 'Medication' : 'Appointment'}
      Scheduled Time: ${reminderData.scheduledTime}
      Details: ${reminderData.details}

      ${reminderData.additionalInfo ? `Additional Information: ${reminderData.additionalInfo}` : ''}

      This is an automated reminder from FertilityFlow.
      Please contact your healthcare provider if you have any questions.

      Visit: ${process.env.APP_URL || 'http://localhost:3000'}

      FertilityFlow - Secure IVF Care Management Platform
      HIPAA Compliant • End-to-End Encrypted
    `;

    return await this.sendEmail({
      to: reminderData.patientEmail,
      subject,
      html,
      text,
    });
  }

  async sendWelcomeEmail(email: string, name: string, role: 'patient' | 'provider'): Promise<boolean> {
    const subject = `Welcome to FertilityFlow - Your ${role === 'patient' ? 'Patient Portal' : 'Provider Dashboard'}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${subject}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
            <h1 style="color: #2563eb; margin-bottom: 20px;">Welcome to FertilityFlow, ${name}!</h1>

            <p>Thank you for joining FertilityFlow. Your account has been created successfully.</p>

            <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #374151; margin-top: 0;">Your Account Details:</h3>
              <ul style="list-style: none; padding: 0;">
                <li style="margin: 10px 0;"><strong>Name:</strong> ${name}</li>
                <li style="margin: 10px 0;"><strong>Email:</strong> ${email}</li>
                <li style="margin: 10px 0;"><strong>Role:</strong> ${role === 'patient' ? 'Patient' : 'Healthcare Provider'}</li>
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.APP_URL || 'http://localhost:3000'}"
                 style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Access Your Dashboard
              </a>
            </div>

            <p style="color: #6b7280; font-size: 14px;">
              If you have any questions or need assistance, please don't hesitate to contact our support team.
            </p>
          </div>

          <div style="text-align: center; color: #9ca3af; font-size: 12px;">
            <p>FertilityFlow - Secure IVF Care Management Platform</p>
            <p>HIPAA Compliant • End-to-End Encrypted</p>
          </div>
        </body>
      </html>
    `;

    const text = `
      Welcome to FertilityFlow, ${name}!

      Thank you for joining FertilityFlow. Your account has been created successfully.

      Your Account Details:
      - Name: ${name}
      - Email: ${email}
      - Role: ${role === 'patient' ? 'Patient' : 'Healthcare Provider'}

      Access your dashboard: ${process.env.APP_URL || 'http://localhost:3000'}

      If you have any questions or need assistance, please contact our support team.

      FertilityFlow - Secure IVF Care Management Platform
      HIPAA Compliant • End-to-End Encrypted
    `;

    return await this.sendEmail({
      to: email,
      subject,
      html,
      text,
    });
  }
}

// Export singleton instance
export const emailService = new EmailService();
export default emailService;
