export type SupportedLanguage = 'en-IN' | 'hi-IN' | 'kn-IN';

export type UserRole = 'patient' | 'caregiver';

export type AppRoute =
  | 'dashboard'
  | 'medicines'
  | 'medicine-detail'
  | 'doseguard'
  | 'voice-interview'
  | 'timeline'
  | 'adr-report'
  | 'carerelay'
  | 'privacy';

export interface LocalizedText {
  'en-IN': string;
  'hi-IN': string;
  'kn-IN': string;
}

export type MedicineIdentityStatus =
  | 'generic-identity'
  | 'reference-linked-label'
  | 'unverified-alias'
  | 'patient-entered'
  | 'unknown';

export interface CanonicalIngredient {
  id: string;
  canonicalName: string;
  saltOrFormulation?: string;
  aliases: string[];
}

export interface MedicineSourceCitation {
  sourceName: string;
  jurisdiction: string;
  jurisdictionNotice: string;
  labelDate: string;
  labelDateVerified: boolean;
  url: string;
  setId: string;
}

export interface MedicineIntelligence {
  hasVerifiedInfo: boolean;
  unavailableMessage?: string;
  documentedPossibleEffects: string[];
  sourceClassifiedCommonEffects: string[];
  commonEffectsBasisNote: string;
  otherDocumentedEffects: string[];
  seriousWarningsAndPrecautions: string[];
  simpleExplanation: LocalizedText;
  translationReviewStatus: 'reviewed' | 'unreviewed-prototype';
  source: MedicineSourceCitation | null;
  completenessNote: string;
}

export interface CatalogueMedicine {
  id: string;
  brandName: string | null;
  referenceProductLabelTitles: string[];
  genericName: string;
  activeIngredientIds: string[];
  activeIngredientNames: string[];
  saltOrFormulation: string;
  availableStrengths: string[];
  dosageForm: string;
  isCombination: boolean;
  combinationIngredients: { ingredientId: string; name: string; defaultStrength?: string }[];
  unverifiedAliases: string[];
  intelligence: MedicineIntelligence;
}

export interface CatalogueSearchMatch {
  medicine: CatalogueMedicine;
  matchKind: 'generic-identity' | 'reference-linked-label' | 'unverified-alias';
  matchedTerm: string;
}

export interface PrescriptionInstruction {
  amountPerAdministration: string;
  frequency: string;
  timing: string;
  route: string;
  prescriptionSource: string;
  lastConfirmedDate: string;
}

export interface RegisteredMedicine {
  id: string;
  caseId?: string;
  catalogueId: string | null;
  identityStatus: MedicineIdentityStatus;
  matchedAlias?: string | null;
  ocrDerived?: boolean;
  displayName: string;
  brandName: string | null;
  genericName: string;
  activeIngredientIds: string[];
  activeIngredientNames: string[];
  saltOrFormulation: string;
  strength: string;
  dosageForm: string;
  isCombination: boolean;
  startDate: string;
  restartDate?: string;
  changeDate?: string;
  doseOrFormulationChanges?: string;
  patientEnteredInstructions: string;
  prescriptionInstructions: PrescriptionInstruction;
  confirmedByPatient: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OverlapResolutionStatus = 'unresolved' | 'same-medicine' | 'separate-prescriptions' | 'unsure';

export interface CollisionOverlap {
  id: string;
  ingredientId: string;
  ingredientName: string;
  medicineAId: string;
  medicineAName: string;
  medicineBId: string;
  medicineBName: string;
  viaCombination: boolean;
  explanation: string;
  promptMessage: string;
  resolution: OverlapResolutionStatus;
}

export type DoseGuardFindingType =
  | 'duplicate-ingredient'
  | 'combination-duplicate-ingredient'
  | 'missing-information'
  | 'ambiguous-information'
  | 'as-needed-recorded'
  | 'instruction-mismatch';

export type DoseGuardSeverity = 'caution' | 'review' | 'info';

export interface DoseGuardFinding {
  id: string;
  type: DoseGuardFindingType;
  severity: DoseGuardSeverity;
  title: string;
  description: string;
  affectedMedicineIds: string[];
  affectedMedicineNames: string[];
  overlapId?: string;
}

export interface CareRelayPrivacyOptions {
  includePatientIdentifier: boolean;
}

export interface SymptomReport {
  id: string;
  caseId?: string;
  reportSource?: 'voice-interview' | 'manual-draft' | 'demo-fixture';
  patientDisplayName: string;
  ageGroup?: string;
  homeAddress?: string;
  phoneNumber?: string;
  gpsCoordinates?: string;
  suspectedMedicineId: string | null;
  suspectedMedicineName: string;
  patientOriginalStatement?: string;
  patientReportedFrequency?: string;
  patientReportedFrequencyVerified?: boolean;
  patientReportedTiming?: string;
  savedPrescriptionSchedule?: string;
  medicineStartDate: string;
  medicineRestartDate: string;
  doseOrFormulationChanges: string;
  symptoms: string[];
  symptomsSkipped?: boolean;
  reportedInterviewSymptoms?: string[];
  onsetDateTime: string;
  onsetSkipped?: boolean;
  duration: string;
  durationSkipped?: boolean;
  frequency: string;
  patientDescribedSeverity: 'Mild' | 'Moderate' | 'Severe' | 'Not specified';
  severityDescription: string;
  severitySkipped?: boolean;
  otherMedicines: string[];
  otherMedicinesSkipped?: boolean;
  relevantComments: string;
  unknowns: string[];
  status: 'draft' | 'approved';
  createdAt: string;
  updatedAt: string;
}

export type TimelineEventType = 'medicine-start' | 'medicine-change' | 'symptom-onset' | 'other-medicine';

export interface TimelineEvent {
  id: string;
  caseId?: string;
  date: string;
  type: TimelineEventType;
  sourceKind: 'patient-reported' | 'medicine-record';
  title: string;
  details: string;
  relatedMedicineId?: string;
  relatedReportId?: string;
  editable: boolean;
}

export interface TimelineOverlapGroup {
  id: string;
  dateLabel: string;
  events: TimelineEvent[];
  neutralNote: string;
}

export interface EmergencyCheckResult {
  triggered: boolean;
  ambiguous: boolean;
  matchedPhrases: string[];
  negatedPhrases: string[];
  ambiguousPhrases: string[];
  languageDetected: SupportedLanguage | 'mixed';
  disclaimer: string;
}

export interface AppConsent {
  accepted: boolean;
  acceptedAt: string | null;
  role: UserRole;
  language: SupportedLanguage;
  readAloudEnabled: boolean;
}

export interface SunocareRecordsState {
  caseId?: string;
  consent: AppConsent;
  patientName: string;
  medicines: RegisteredMedicine[];
  reports: SymptomReport[];
  timelineEvents: TimelineEvent[];
  overlapResolutions: Record<string, OverlapResolutionStatus>;
  isDemoMode: boolean;
}
