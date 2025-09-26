import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { login, register, getProfile, updateProfile } from "./routes/auth";
import { getPatientDashboard, getProviderDashboard } from "./routes/dashboard";
import { sendMessage, getMessages, markAsRead, getConversations } from "./routes/messages";
import { createAppointment, getAppointments, updateAppointment, deleteAppointment } from "./routes/appointments";
import { getPatientInsurance, createInsurance, updateInsurance, deleteInsurance } from "./routes/insurance";
import { getPatientRiskAssessments, createRiskAssessment, updateRiskAssessment, deleteRiskAssessment } from "./routes/riskAssessments";
import { getProtocols, createProtocol, assignProtocolToPatients } from "./routes/protocols";
import { getPatientBilling, createBillingItem, createPayment, getProviderBillingSummary } from "./routes/billing";
import {
  getEducationContent,
  getEducationContentById,
  createEducationContent,
  updateEducationContent,
  deleteEducationContent,
  trackPatientProgress,
  getPatientProgress
} from "./routes/education.js";
import {
  getNotificationPreferences,
  updateNotificationPreferences
} from "./routes/notifications.js";
import {
  getPatientIntakeForms,
  createIntakeForm,
  updateIntakeForm,
  getPatientTreatmentOutcomes,
  createTreatmentOutcome,
  getPatientLabResults,
  createLabResult
} from "./routes/clinical.js";
import { authenticateToken, requireAnyRole, auditMiddleware } from "./middleware/auth";
import { AUDIT_ACTIONS, AUDIT_RESOURCES } from "./lib/audit";
import { startReminderCron } from "./cron/reminderCron";
import { cacheMiddlewareSelective } from "./middleware/cache";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));


  // Public API routes (no authentication required)
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Auth routes (public)
  app.post("/api/auth/login", auditMiddleware(AUDIT_ACTIONS.LOGIN, AUDIT_RESOURCES.USER), login);
  app.post("/api/auth/register", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), register);

  // Protected API routes (require authentication)
  app.use("/api", authenticateToken);

  // Auth protected routes
  app.get("/api/auth/profile", getProfile);
  app.put("/api/auth/profile", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), updateProfile);

  // Dashboard routes
  app.get("/api/dashboard/patient", requireAnyRole, getPatientDashboard);
  app.get("/api/dashboard/provider", requireAnyRole, getProviderDashboard);

  // Message routes
  app.post("/api/messages", auditMiddleware(AUDIT_ACTIONS.MESSAGE_SENT, AUDIT_RESOURCES.MESSAGE), sendMessage);
  app.get("/api/messages", getMessages);
  app.get("/api/messages/conversations", getConversations);
  app.put("/api/messages/:messageId/read", auditMiddleware(AUDIT_ACTIONS.MESSAGE_READ, AUDIT_RESOURCES.MESSAGE), markAsRead);

  // Appointment routes
  app.post("/api/appointments", auditMiddleware(AUDIT_ACTIONS.APPOINTMENT_CREATED, AUDIT_RESOURCES.APPOINTMENT), createAppointment);
  app.get("/api/appointments", getAppointments);
  app.put("/api/appointments/:appointmentId", auditMiddleware(AUDIT_ACTIONS.APPOINTMENT_UPDATED, AUDIT_RESOURCES.APPOINTMENT), updateAppointment);
  app.delete("/api/appointments/:appointmentId", auditMiddleware(AUDIT_ACTIONS.APPOINTMENT_DELETED, AUDIT_RESOURCES.APPOINTMENT), deleteAppointment);

  // Insurance routes
  app.get("/api/insurance", getPatientInsurance);
  app.post("/api/insurance", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), createInsurance);
  app.put("/api/insurance/:insuranceId", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), updateInsurance);
  app.delete("/api/insurance/:insuranceId", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), deleteInsurance);

  // Risk Assessment routes
  app.get("/api/risk-assessments/patient/:patientId", getPatientRiskAssessments);
  app.post("/api/risk-assessments", auditMiddleware(AUDIT_ACTIONS.RISK_ASSESSMENT_CREATED, AUDIT_RESOURCES.RISK_ASSESSMENT), createRiskAssessment);
  app.put("/api/risk-assessments/:assessmentId", auditMiddleware(AUDIT_ACTIONS.RISK_ASSESSMENT_UPDATED, AUDIT_RESOURCES.RISK_ASSESSMENT), updateRiskAssessment);
  app.delete("/api/risk-assessments/:assessmentId", auditMiddleware(AUDIT_ACTIONS.RISK_ASSESSMENT_DELETED, AUDIT_RESOURCES.RISK_ASSESSMENT), deleteRiskAssessment);

  // Protocol routes
  app.get("/api/protocols", getProtocols);
  app.post("/api/protocols", auditMiddleware(AUDIT_ACTIONS.PROTOCOL_ASSIGNED, AUDIT_RESOURCES.PROTOCOL), createProtocol);
  app.post("/api/protocols/assign", auditMiddleware(AUDIT_ACTIONS.PROTOCOL_ASSIGNED, AUDIT_RESOURCES.PROTOCOL), assignProtocolToPatients);

  // Billing routes
  app.get("/api/billing/patient/:patientId", getPatientBilling);
  app.post("/api/billing/items", auditMiddleware(AUDIT_ACTIONS.BILLING_ITEM_CREATED, AUDIT_RESOURCES.BILLING), createBillingItem);
  app.post("/api/billing/payments", auditMiddleware(AUDIT_ACTIONS.PAYMENT_CREATED, AUDIT_RESOURCES.BILLING), createPayment);
  app.get("/api/billing/summary", getProviderBillingSummary);

  // Education routes with caching
  app.get("/api/education", cacheMiddlewareSelective.education, getEducationContent);
  app.get("/api/education/:id", cacheMiddlewareSelective.education, getEducationContentById);
  app.post("/api/education", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.CONTENT_CREATED, AUDIT_RESOURCES.CONTENT), createEducationContent);
  app.put("/api/education/:id", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.CONTENT_UPDATED, AUDIT_RESOURCES.CONTENT), updateEducationContent);
  app.delete("/api/education/:id", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.CONTENT_DELETED, AUDIT_RESOURCES.CONTENT), deleteEducationContent);
  app.post("/api/education/progress", trackPatientProgress);
  app.get("/api/education/progress", getPatientProgress);

  // Notification preferences routes
  app.get("/api/notifications/preferences", getNotificationPreferences);
  app.put("/api/notifications/preferences", auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.USER), updateNotificationPreferences);

  // Clinical routes
  app.get("/api/clinical/intake-forms/patient/:patientId", getPatientIntakeForms);
  app.post("/api/clinical/intake-forms", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.PATIENT), createIntakeForm);
  app.put("/api/clinical/intake-forms/:id", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.PATIENT), updateIntakeForm);

  app.get("/api/clinical/treatment-outcomes/patient/:patientId", getPatientTreatmentOutcomes);
  app.post("/api/clinical/treatment-outcomes", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.PATIENT), createTreatmentOutcome);

  app.get("/api/clinical/lab-results/patient/:patientId", cacheMiddlewareSelective.patient, getPatientLabResults);
  app.post("/api/clinical/lab-results", requireAnyRole, auditMiddleware(AUDIT_ACTIONS.PROFILE_UPDATED, AUDIT_RESOURCES.PATIENT), createLabResult);

  // Start reminder cron job
  startReminderCron();

  // Catch-all route for non-API routes - let Vite handle frontend
  app.use((req, res, next) => {
    // If it's not an API route, let Vite handle it
    if (!req.originalUrl.startsWith('/api')) {
      return next();
    }
    // For API routes that don't match any defined routes, return 404
    res.status(404).json({ success: false, error: 'API endpoint not found' });
  });

  return app;
}
