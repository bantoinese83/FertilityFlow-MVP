import { pgTable, text, timestamp, uuid, boolean, integer, json, varchar, date, time, index } from 'drizzle-orm/pg-core';





// User table - base   user information
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  address: text('address'),
  dateOfBirth: date('date_of_birth'),
  role: varchar('role', { length: 20 }).notNull(), // 'patient' or 'provider'
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Insurance information for patients
export const insurance = pgTable('insurance', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  providerName: varchar('provider_name', { length: 255 }).notNull(),
  policyNumber: varchar('policy_number', { length: 100 }).notNull(),
  groupNumber: varchar('group_number', { length: 100 }),
  memberId: varchar('member_id', { length: 100 }),
  coverageType: varchar('coverage_type', { length: 50 }), // 'primary', 'secondary', 'supplemental'
  deductible: integer('deductible'),
  coinsurance: integer('coinsurance'), // percentage
  copay: integer('copay'),
  outOfPocketMax: integer('out_of_pocket_max'),
  effectiveDate: date('effective_date'),
  expirationDate: date('expiration_date'),
  authorizationRequired: boolean('authorization_required').default(false),
  preAuthNumber: varchar('pre_auth_number', { length: 100 }),
  notes: text('notes'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Risk assessments for patients
export const riskAssessments = pgTable('risk_assessments', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').notNull().references(() => providers.id, { onDelete: 'cascade' }),
  assessmentType: varchar('assessment_type', { length: 50 }).notNull(), // 'pre_treatment', 'during_cycle', 'post_cycle'
  overallRisk: varchar('overall_risk', { length: 20 }).notNull(), // 'low', 'medium', 'high'
  riskFactors: json('risk_factors').notNull(), // Array of identified risk factors
  recommendations: text('recommendations'),
  notes: text('notes'),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Billing and payments
export const billingItems = pgTable('billing_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').notNull().references(() => providers.id, { onDelete: 'cascade' }),
  serviceType: varchar('service_type', { length: 100 }).notNull(), // 'consultation', 'procedure', 'medication', 'lab_test'
  serviceName: varchar('service_name', { length: 255 }).notNull(),
  serviceDate: date('service_date').notNull(),
  quantity: integer('quantity').default(1),
  unitPrice: integer('unit_price').notNull(), // Price in cents
  totalAmount: integer('total_amount').notNull(), // Total in cents
  insuranceCoverage: integer('insurance_coverage'), // Amount covered by insurance in cents
  patientResponsibility: integer('patient_responsibility'), // Amount patient owes in cents
  status: varchar('status', { length: 20 }).notNull(), // 'pending', 'billed', 'paid', 'overdue', 'cancelled'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  billingItemId: uuid('billing_item_id').references(() => billingItems.id, { onDelete: 'cascade' }),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(), // Amount in cents
  paymentMethod: varchar('payment_method', { length: 50 }), // 'credit_card', 'bank_transfer', 'insurance', 'cash'
  paymentDate: timestamp('payment_date').notNull(),
  transactionId: varchar('transaction_id', { length: 255 }), // External payment processor ID
  status: varchar('status', { length: 20 }).notNull(), // 'pending', 'completed', 'failed', 'refunded'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Education Content Schema
export const educationContent = pgTable('education_content', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  contentType: varchar('content_type', { length: 50 }).notNull(), // 'article', 'video', 'infographic', 'external_link'
  category: varchar('category', { length: 100 }).notNull(), // 'ivf_basics', 'medication_guide', 'cycle_stages', 'lifestyle', 'emotional_support'
  contentUrl: varchar('content_url', { length: 500 }), // For external links or video URLs
  contentBody: text('content_body'), // For in-app articles
  thumbnailUrl: varchar('thumbnail_url', { length: 500 }),
  tags: json('tags').$type<string[]>(), // Array of tags for searchability
  isPublished: boolean('is_published').default(true),
  viewCount: integer('view_count').default(0),
  createdBy: uuid('created_by').references(() => providers.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Patient Progress Tracking Schema
export const patientProgress = pgTable('patient_progress', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  contentId: uuid('content_id').references(() => educationContent.id, { onDelete: 'cascade' }),
  progressType: varchar('progress_type', { length: 50 }).notNull(), // 'content_viewed', 'quiz_completed', 'milestone_reached'
  progressValue: integer('progress_value').default(0), // Percentage or score
  notes: text('notes'),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Notification Preferences Schema
export const notificationPreferences = pgTable('notification_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  emailEnabled: boolean('email_enabled').default(true),
  smsEnabled: boolean('sms_enabled').default(false),
  medicationReminders: boolean('medication_reminders').default(true),
  appointmentReminders: boolean('appointment_reminders').default(true),
  appointmentReminders24h: boolean('appointment_reminders_24h').default(true),
  appointmentReminders1h: boolean('appointment_reminders_1h').default(false),
  educationalContent: boolean('educational_content').default(true),
  systemAnnouncements: boolean('system_announcements').default(true),
  timezone: varchar('timezone', { length: 50 }).default('UTC'),
  reminderTiming: json('reminder_timing').$type<{
    medicationBeforeMinutes: number;
    appointmentBeforeHours: number;
  }>().default({ medicationBeforeMinutes: 60, appointmentBeforeHours: 24 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Patient Intake Forms Schema
export const intakeForms = pgTable('intake_forms', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').notNull().references(() => providers.id, { onDelete: 'cascade' }),
  formType: varchar('form_type', { length: 50 }).notNull(), // 'initial_consultation', 'medical_history', 'fertility_assessment', 'treatment_plan'
  formData: json('form_data').notNull(), // Structured form responses
  status: varchar('status', { length: 20 }).notNull(), // 'draft', 'submitted', 'reviewed', 'approved'
  submittedAt: timestamp('submitted_at'),
  reviewedAt: timestamp('reviewed_at'),
  reviewedBy: uuid('reviewed_by').references(() => providers.id),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Treatment Outcomes Schema
export const treatmentOutcomes = pgTable('treatment_outcomes', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  protocolId: uuid('protocol_id').references(() => protocols.id, { onDelete: 'set null' }),
  treatmentCycle: integer('treatment_cycle').notNull(), // Which cycle (1st, 2nd, etc.)
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  outcome: varchar('outcome', { length: 50 }), // 'ongoing', 'cancelled', 'no_eggs', 'no_fertilization', 'no_transfer', 'biochemical_pregnancy', 'clinical_pregnancy', 'live_birth', 'miscarriage'
  eggsRetrieved: integer('eggs_retrieved'),
  eggsFertilized: integer('eggs_fertilized'),
  embryosTransferred: integer('embryos_transferred'),
  embryoQuality: varchar('embryo_quality', { length: 50 }), // 'poor', 'fair', 'good', 'excellent'
  pregnancyTestDate: date('pregnancy_test_date'),
  pregnancyTestResult: boolean('pregnancy_test_result'),
  betaHCG: integer('beta_hcg'), // Beta HCG levels
  ultrasoundDate: date('ultrasound_date'),
  fetalHeartbeat: boolean('fetal_heartbeat'),
  dueDate: date('due_date'),
  birthDate: date('birth_date'),
  birthWeight: integer('birth_weight'), // in grams
  complications: json('complications').$type<string[]>(), // Array of complications
  notes: text('notes'),
  createdBy: uuid('created_by').notNull().references(() => providers.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Lab Results Schema
export const labResults = pgTable('lab_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  testType: varchar('test_type', { length: 100 }).notNull(), // 'hormone_panel', 'semen_analysis', 'genetic_testing', 'blood_work'
  testName: varchar('test_name', { length: 255 }).notNull(),
  testDate: date('test_date').notNull(),
  results: json('results').notNull(), // Structured test results
  normalRanges: json('normal_ranges'), // Reference ranges
  interpretation: text('interpretation'),
  flagged: boolean('flagged').default(false), // For abnormal results
  providerNotes: text('provider_notes'),
  createdBy: uuid('created_by').references(() => providers.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Patient-specific information
export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').references(() => providers.id),
  currentCycleStatus: varchar('current_cycle_status', { length: 50 }), // 'preparing', 'stimulation', 'retrieval', 'transfer', 'waiting', 'completed'
  lastMenstrualPeriod: date('last_menstrual_period'),
  initialDiagnosis: text('initial_diagnosis'),
  insuranceInfo: json('insurance_info'), // Keep for backward compatibility
  emergencyContact: json('emergency_contact'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Provider-specific information
export const providers = pgTable('providers', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  clinicAffiliation: varchar('clinic_affiliation', { length: 255 }),
  licenseNumber: varchar('license_number', { length: 100 }),
  specialization: varchar('specialization', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Appointments table
export const appointments = pgTable('appointments', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').notNull().references(() => providers.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(), // 'consultation', 'ultrasound', 'blood_work', 'retrieval', 'transfer'
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  appointmentDate: date('appointment_date').notNull(),
  appointmentTime: time('appointment_time').notNull(),
  duration: integer('duration').default(30), // in minutes
  status: varchar('status', { length: 20 }).default('scheduled'), // 'scheduled', 'completed', 'cancelled', 'rescheduled'
  location: varchar('location', { length: 255 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Medications table
export const medications = pgTable('medications', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  dosage: varchar('dosage', { length: 100 }).notNull(),
  frequency: varchar('frequency', { length: 50 }).notNull(), // 'daily', 'twice_daily', 'as_needed'
  instructions: text('instructions'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Patient medications - linking patients to their medications with scheduling
export const patientMedications = pgTable('patient_medications', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  medicationId: uuid('medication_id').notNull().references(() => medications.id, { onDelete: 'cascade' }),
  scheduledTime: time('scheduled_time').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  administered: boolean('administered').default(false),
  reminderSent: boolean('reminder_sent').default(false),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Messages table for secure messaging
export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  senderId: uuid('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  recipientId: uuid('recipient_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  isRead: boolean('is_read').default(false),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// IVF Protocols table
export const protocols = pgTable('protocols', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }), // 'stimulation', 'retrieval', 'transfer', 'monitoring'
  steps: json('steps').notNull(), // Array of protocol steps with timing and instructions
  duration: integer('duration'), // Total duration in days
  medicationSchedule: json('medication_schedule'), // Medication timing and dosages
  monitoringSchedule: json('monitoring_schedule'), // Appointment and test schedule
  successRate: integer('success_rate'), // Expected success rate percentage
  contraindications: json('contraindications'), // Array of contraindications
  sideEffects: json('side_effects'), // Common side effects
  isActive: boolean('is_active').default(true),
  isCustom: boolean('is_custom').default(false), // True for provider-created protocols
  createdBy: uuid('created_by').references(() => users.id), // Provider who created the protocol
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Patient protocols - linking patients to their assigned protocols
export const patientProtocols = pgTable('patient_protocols', {
  id: uuid('id').primaryKey().defaultRandom(),
  patientId: uuid('patient_id').notNull().references(() => patients.id, { onDelete: 'cascade' }),
  protocolId: uuid('protocol_id').notNull().references(() => protocols.id, { onDelete: 'cascade' }),
  startDate: date('start_date').notNull(),
  currentStep: integer('current_step').default(0),
  status: varchar('status', { length: 20 }).default('active'), // 'active', 'completed', 'paused', 'cancelled'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Audit logs for HIPAA compliance
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  action: varchar('action', { length: 100 }).notNull(),
  resource: varchar('resource', { length: 100 }).notNull(),
  resourceId: uuid('resource_id'),
  details: json('details'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});


// Relations temporarily commented out for debugging
// TODO: Re-enable relations when Drizzle ORM issues are resolved
// Database indexes for performance optimization
export const patientIndexes = [
  index('patients_user_id_idx').on(patients.userId),
  index('patients_provider_id_idx').on(patients.providerId),
  index('patients_current_cycle_status_idx').on(patients.currentCycleStatus),
  index('patients_created_at_idx').on(patients.createdAt),
];

export const appointmentsIndexes = [
  index('appointments_patient_id_idx').on(appointments.patientId),
  index('appointments_provider_id_idx').on(appointments.providerId),
  index('appointments_appointment_date_idx').on(appointments.appointmentDate),
  index('appointments_status_idx').on(appointments.status),
];

export const patientMedicationsIndexes = [
  index('patient_medications_patient_id_idx').on(patientMedications.patientId),
  index('patient_medications_medication_id_idx').on(patientMedications.medicationId),
  index('patient_medications_scheduled_time_idx').on(patientMedications.scheduledTime),
  index('patient_medications_reminder_sent_idx').on(patientMedications.reminderSent),
];

export const messagesIndexes = [
  index('messages_sender_id_idx').on(messages.senderId),
  index('messages_recipient_id_idx').on(messages.recipientId),
  index('messages_created_at_idx').on(messages.createdAt),
];

export const patientProtocolsIndexes = [
  index('patient_protocols_patient_id_idx').on(patientProtocols.patientId),
  index('patient_protocols_protocol_id_idx').on(patientProtocols.protocolId),
  index('patient_protocols_status_idx').on(patientProtocols.status),
];

export const educationContentIndexes = [
  index('education_content_category_idx').on(educationContent.category),
  index('education_content_content_type_idx').on(educationContent.contentType),
  index('education_content_is_published_idx').on(educationContent.isPublished),
  index('education_content_created_at_idx').on(educationContent.createdAt),
];

export const patientProgressIndexes = [
  index('patient_progress_patient_id_idx').on(patientProgress.patientId),
  index('patient_progress_content_id_idx').on(patientProgress.contentId),
  index('patient_progress_completed_at_idx').on(patientProgress.completedAt),
];

export const treatmentOutcomesIndexes = [
  index('treatment_outcomes_patient_id_idx').on(treatmentOutcomes.patientId),
  index('treatment_outcomes_start_date_idx').on(treatmentOutcomes.startDate),
  index('treatment_outcomes_outcome_idx').on(treatmentOutcomes.outcome),
];

export const labResultsIndexes = [
  index('lab_results_patient_id_idx').on(labResults.patientId),
  index('lab_results_test_date_idx').on(labResults.testDate),
  index('lab_results_test_type_idx').on(labResults.testType),
  index('lab_results_flagged_idx').on(labResults.flagged),
];
