/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

// User types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  role: 'patient' | 'provider';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  userId: string;
  providerId?: string;
  currentCycleStatus?: string;
  lastMenstrualPeriod?: string;
  initialDiagnosis?: string;
  insuranceInfo?: any;
  emergencyContact?: any;
  createdAt: string;
  updatedAt: string;
  user?: User;
  provider?: Provider;
  insurance?: Insurance[];
  riskAssessments?: RiskAssessment[];
  billingItems?: BillingItem[];
  payments?: Payment[];
}

export interface Provider {
  id: string;
  userId: string;
  clinicAffiliation?: string;
  licenseNumber?: string;
  specialization?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  billingItems?: BillingItem[];
}

// Appointment types
export interface Appointment {
  id: string;
  patientId: string;
  providerId: string;
  type: string;
  title: string;
  description?: string;
  appointmentDate: string;
  appointmentTime: string;
  duration: number;
  status: string;
  location?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  provider?: Provider;
}

// Medication types
export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  instructions?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientMedication {
  id: string;
  patientId: string;
  medicationId: string;
  scheduledTime: string;
  startDate: string;
  endDate?: string;
  administered: boolean;
  reminderSent: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  medication?: Medication;
}

// Insurance types
export interface Insurance {
  id: string;
  patientId: string;
  providerName: string;
  policyNumber: string;
  groupNumber?: string;
  memberId?: string;
  coverageType?: 'primary' | 'secondary' | 'supplemental';
  deductible?: number;
  coinsurance?: number;
  copay?: number;
  outOfPocketMax?: number;
  effectiveDate?: string;
  expirationDate?: string;
  authorizationRequired: boolean;
  preAuthNumber?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
}

// Risk Assessment types
export interface RiskFactor {
  category: 'medical' | 'lifestyle' | 'genetic' | 'environmental';
  factor: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  recommendations?: string[];
}

export interface RiskAssessment {
  id: string;
  patientId: string;
  providerId: string;
  assessmentType: 'pre_treatment' | 'during_cycle' | 'post_cycle';
  overallRisk: 'low' | 'medium' | 'high';
  riskFactors: RiskFactor[];
  recommendations?: string;
  notes?: string;
  completedAt: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  provider?: Provider;
}

// Billing and Payment types
export interface BillingItem {
  id: string;
  patientId: string;
  providerId: string;
  serviceType: string;
  serviceName: string;
  serviceDate: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  insuranceCoverage?: number;
  patientResponsibility?: number;
  status: 'pending' | 'billed' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  provider?: Provider;
  payments?: Payment[];
}

export interface Payment {
  id: string;
  billingItemId?: string;
  patientId: string;
  amount: number;
  paymentMethod?: 'credit_card' | 'bank_transfer' | 'insurance' | 'cash';
  paymentDate: string;
  transactionId?: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  billingItem?: BillingItem;
}

export interface EducationContent {
  id: string;
  title: string;
  description: string;
  contentType: 'article' | 'video' | 'infographic' | 'external_link';
  category: 'ivf_basics' | 'medication_guide' | 'cycle_stages' | 'lifestyle' | 'emotional_support';
  contentUrl?: string;
  contentBody?: string;
  thumbnailUrl?: string;
  tags?: string[];
  isPublished: boolean;
  viewCount: number;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  provider?: Provider;
  progress?: PatientProgress[];
}

export interface PatientProgress {
  id: string;
  patientId: string;
  contentId?: string;
  progressType: 'content_viewed' | 'quiz_completed' | 'milestone_reached';
  progressValue: number;
  notes?: string;
  completedAt: string;
  createdAt: string;
  patient?: Patient;
  content?: EducationContent;
}

export interface NotificationPreferences {
  id: string;
  userId: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  medicationReminders: boolean;
  appointmentReminders: boolean;
  appointmentReminders24h: boolean;
  appointmentReminders1h: boolean;
  educationalContent: boolean;
  systemAnnouncements: boolean;
  timezone: string;
  reminderTiming: {
    medicationBeforeMinutes: number;
    appointmentBeforeHours: number;
  };
  createdAt: string;
  updatedAt: string;
  user?: User;
}

export interface IntakeForm {
  id: string;
  patientId: string;
  providerId: string;
  formType: 'initial_consultation' | 'medical_history' | 'fertility_assessment' | 'treatment_plan';
  formData: Record<string, any>;
  status: 'draft' | 'submitted' | 'reviewed' | 'approved';
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  provider?: Provider;
  reviewer?: Provider;
}

export interface TreatmentOutcome {
  id: string;
  patientId: string;
  protocolId?: string;
  treatmentCycle: number;
  startDate: string;
  endDate?: string;
  outcome?: 'ongoing' | 'cancelled' | 'no_eggs' | 'no_fertilization' | 'no_transfer' | 'biochemical_pregnancy' | 'clinical_pregnancy' | 'live_birth' | 'miscarriage';
  eggsRetrieved?: number;
  eggsFertilized?: number;
  embryosTransferred?: number;
  embryoQuality?: 'poor' | 'fair' | 'good' | 'excellent';
  pregnancyTestDate?: string;
  pregnancyTestResult?: boolean;
  betaHCG?: number;
  ultrasoundDate?: string;
  fetalHeartbeat?: boolean;
  dueDate?: string;
  birthDate?: string;
  birthWeight?: number;
  complications?: string[];
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  protocol?: Protocol;
  provider?: Provider;
}

export interface LabResult {
  id: string;
  patientId: string;
  testType: 'hormone_panel' | 'semen_analysis' | 'genetic_testing' | 'blood_work';
  testName: string;
  testDate: string;
  results: Record<string, any>;
  normalRanges?: Record<string, any>;
  interpretation?: string;
  flagged: boolean;
  providerNotes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  provider?: Provider;
}

// Message types
export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  updatedAt: string;
  sender?: User;
  recipient?: User;
}

// Protocol types
export interface Protocol {
  id: string;
  name: string;
  description?: string;
  category?: string;
  steps: any[];
  duration?: number;
  medicationSchedule?: any;
  monitoringSchedule?: any;
  successRate?: number;
  contraindications?: any[];
  sideEffects?: any[];
  isActive: boolean;
  isCustom?: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientProtocol {
  id: string;
  patientId: string;
  protocolId: string;
  startDate: string;
  currentStep: number;
  status: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  protocol?: Protocol;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'patient' | 'provider';
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Dashboard types
export interface PatientDashboardData {
  upcomingAppointments: Appointment[];
  todayMedications: PatientMedication[];
  recentMessages: Message[];
  currentProtocol?: PatientProtocol;
}

export interface ProviderDashboardData {
  todayAppointments: Appointment[];
  activePatients: Patient[];
  unreadMessages: Message[];
  recentActivity: any[];
}

// Calendar types
export interface CalendarEvent {
  id: string;
  title: string;
  type: 'appointment' | 'medication' | 'milestone';
  date: string;
  time?: string;
  description?: string;
  status?: string;
  color?: string;
}

// Example response type for /api/demo
export interface DemoResponse {
  message: string;
}
