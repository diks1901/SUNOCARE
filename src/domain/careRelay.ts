import { jsPDF } from 'jspdf';
import { getCatalogueMedicineById, NO_VERIFIED_INFO_MESSAGE } from '../data/medicineCatalogue';
import {
  formatSavedPrescriptionSchedule,
  isScheduleMatchingRegisteredRecord,
} from './medicineLinking';
import { parseMedicineUtterance } from './voiceParser';
import {
  CareRelayPrivacyOptions,
  RegisteredMedicine,
  SupportedLanguage,
  SymptomReport,
  TimelineEvent,
} from '../types/sunocare';

export const PVPI_OFFICIAL_URL = 'https://ipc.gov.in/PvPI/adr.html';
export const PVPI_DRAFT_STATUS_LABEL = 'Draft prepared — not submitted';
export const PATIENT_PREPARED_NOTICE =
  'Patient-prepared suspected ADR record — NOT a medical diagnosis or causality determination.';
export const UNKNOWN_NOT_PROVIDED = 'Unknown / Not provided';

export interface RedactedReportPayload {
  patientDisplayName: string;
  ageGroup: string;
  suspectedMedicineName: string;
  patientOriginalStatement: string;
  patientReportedFrequency: string;
  savedPrescriptionSchedule: string;
  medicineStartDate: string;
  medicineRestartDate: string;
  doseOrFormulationChanges: string;
  symptoms: string[];
  onsetDateTime: string;
  duration: string;
  frequency: string;
  patientDescribedSeverity: string;
  severityDescription: string;
  otherMedicines: string[];
  otherMedicinesSkipped: boolean;
  relevantComments: string;
  unknowns: string[];
  redactedFieldsNotice: string;
}

export interface ReportValidationIssue {
  code:
    | 'case-mismatch'
    | 'conflicting-medicine-record'
    | 'unsupported-symptom'
    | 'unlinked-timeline-event'
    | 'suspected-in-concomitant'
    | 'missing-suspected-medicine';
  message: string;
}

export interface ReportValidationResult {
  valid: boolean;
  issues: ReportValidationIssue[];
  scopedTimeline: TimelineEvent[];
  sanitizedOtherMedicines: string[];
}

function normalizeMedicineToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)\b/gi, ' ')
    .replace(/\b(hydrochloride|hcl|besylate|besilate|calcium|sodium|tablet|tablets|capsule|capsules|oral)\b/gi, ' ')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function isPlaceholderOrUnknownText(value: string): boolean {
  const t = value.trim().toLowerCase();
  if (!t) return true;
  if (t.includes('skipped — marked as unknown')) return true;
  return /^(skip|skipped|unknown|unknown\s*\/\s*not\s+provided|not\s+provided|not\s+specified|none|n\/?a)$/i.test(
    t
  );
}

export function isSameAsSuspectedMedicine(
  candidate: string,
  report: SymptomReport,
  suspectedMed?: RegisteredMedicine
): boolean {
  const normCandidate = normalizeMedicineToken(candidate);
  if (!normCandidate) return false;

  const suspectedCandidates = [
    report.suspectedMedicineName,
    suspectedMed?.displayName,
    suspectedMed?.genericName,
    suspectedMed?.saltOrFormulation,
  ]
    .filter((v): v is string => Boolean(v))
    .map(normalizeMedicineToken)
    .filter(Boolean);

  for (const s of suspectedCandidates) {
    if (normCandidate === s) return true;
    // Match single-ingredient medicine names even if strength/salt varies, without eating multi-ingredient combos
    const candidateIsCombo = normCandidate.includes('+') || candidate.includes('+');
    const suspectedIsCombo = s.includes('+');
    if (candidateIsCombo === suspectedIsCombo) {
      const candWords = normCandidate.split(' ');
      const suspWords = s.split(' ');
      if (candWords[0] && suspWords[0] && candWords[0] === suspWords[0] && !candidateIsCombo) {
        return true;
      }
    }
  }
  return false;
}

export function filterOutSuspectedMedicine(
  otherMedicines: string[],
  report: SymptomReport,
  suspectedMed?: RegisteredMedicine
): string[] {
  return otherMedicines
    .map((m) => m.trim())
    .filter((m) => m.length > 0 && !isSameAsSuspectedMedicine(m, report, suspectedMed));
}

export function scopeTimelineForReport(
  report: SymptomReport,
  medicines: RegisteredMedicine[],
  timeline: TimelineEvent[],
  activeCaseId?: string
): TimelineEvent[] {
  const effectiveCaseId = activeCaseId ?? report.caseId;
  const suspectedMed = report.suspectedMedicineId
    ? medicines.find((m) => m.id === report.suspectedMedicineId)
    : undefined;

  return timeline.filter((ev) => {
    if (!ev.id || !ev.sourceKind) return false;

    if (effectiveCaseId && ev.caseId && ev.caseId !== effectiveCaseId) {
      return false;
    }

    // Never include symptom-onset events if the report has no recorded symptoms or skipped symptoms
    if (ev.type === 'symptom-onset' && (report.symptomsSkipped || report.symptoms.length === 0)) {
      return false;
    }

    if (ev.relatedReportId) {
      if (ev.relatedReportId !== report.id) return false;
      if (effectiveCaseId && !ev.caseId && report.caseId && report.caseId !== effectiveCaseId) {
        return false;
      }
      return true;
    }

    if (ev.relatedMedicineId) {
      if (!report.suspectedMedicineId || ev.relatedMedicineId !== report.suspectedMedicineId) {
        return false;
      }
      if (effectiveCaseId && suspectedMed?.caseId && suspectedMed.caseId !== effectiveCaseId) {
        return false;
      }
      return true;
    }

    // Unlinked manual events without explicit report or suspected-medicine linkage are excluded
    return false;
  });
}

function isSymptomSupportedByReport(event: TimelineEvent, report: SymptomReport): boolean {
  if (event.type !== 'symptom-onset') return true;
  if (report.symptomsSkipped || report.symptoms.length === 0) return false;

  const prefix = 'Patient-reported symptom:';
  const rawTitle = event.title.startsWith(prefix)
    ? event.title.slice(prefix.length).trim()
    : event.title.trim();

  const normalizedReportSymptoms = report.symptoms.map((s) => s.toLowerCase().trim());
  const eventSymptoms = rawTitle
    .split(',')
    .map((s) => s.toLowerCase().trim())
    .filter(Boolean);

  if (eventSymptoms.length === 0) return false;
  return eventSymptoms.every((es) =>
    normalizedReportSymptoms.some((rs) => rs === es || rs.includes(es) || es.includes(rs))
  );
}

function doesNameMatchRegisteredMedicine(
  candidate: string,
  med: RegisteredMedicine
): boolean {
  const normCandidate = normalizeMedicineToken(candidate);
  if (!normCandidate) return false;

  const medCandidates = [
    med.displayName,
    med.genericName,
    med.saltOrFormulation,
    med.matchedAlias,
  ]
    .filter((v): v is string => Boolean(v))
    .map(normalizeMedicineToken)
    .filter(Boolean);

  for (const s of medCandidates) {
    if (normCandidate === s) return true;
    const candidateIsCombo = normCandidate.includes('+') || candidate.includes('+');
    const suspectedIsCombo = s.includes('+');
    if (candidateIsCombo === suspectedIsCombo) {
      const candWords = normCandidate.split(' ');
      const suspWords = s.split(' ');
      if (candWords[0] && suspWords[0] && candWords[0] === suspWords[0] && !candidateIsCombo) {
        return true;
      }
    }
  }
  return false;
}

export function validateAdrReportForExport(
  report: SymptomReport,
  medicines: RegisteredMedicine[],
  timeline: TimelineEvent[],
  options: {
    activeCaseId?: string;
    enforceStrictTimelineScope?: boolean;
  } = {}
): ReportValidationResult {
  const issues: ReportValidationIssue[] = [];
  const effectiveCaseId = options.activeCaseId ?? report.caseId;

  if (options.activeCaseId && report.caseId && report.caseId !== options.activeCaseId) {
    issues.push({
      code: 'case-mismatch',
      message: `Report case (${report.caseId}) does not match the currently selected case (${options.activeCaseId}).`,
    });
  }

  if (!report.suspectedMedicineName || isPlaceholderOrUnknownText(report.suspectedMedicineName)) {
    issues.push({
      code: 'missing-suspected-medicine',
      message: 'Suspected / focus medicine is not specified.',
    });
  }

  const suspectedMed = report.suspectedMedicineId
    ? medicines.find((m) => m.id === report.suspectedMedicineId)
    : undefined;

  if (report.suspectedMedicineId && !suspectedMed) {
    issues.push({
      code: 'conflicting-medicine-record',
      message: `Linked suspected medicine record (${report.suspectedMedicineId}) was not found in the active case.`,
    });
  }

  if (suspectedMed) {
    if (effectiveCaseId && suspectedMed.caseId && suspectedMed.caseId !== effectiveCaseId) {
      issues.push({
        code: 'case-mismatch',
        message: `Suspected medicine record (${suspectedMed.displayName}) belongs to a different case.`,
      });
    }

    if (
      report.suspectedMedicineName &&
      !doesNameMatchRegisteredMedicine(report.suspectedMedicineName, suspectedMed)
    ) {
      issues.push({
        code: 'conflicting-medicine-record',
        message: `Report medicine "${report.suspectedMedicineName}" conflicts with linked registered medicine "${suspectedMed.displayName}".`,
      });
    }

    if (
      report.savedPrescriptionSchedule &&
      suspectedMed.prescriptionInstructions.frequency &&
      !isScheduleMatchingRegisteredRecord(report.savedPrescriptionSchedule, suspectedMed)
    ) {
      issues.push({
        code: 'conflicting-medicine-record',
        message: `Report saved prescription schedule ("${report.savedPrescriptionSchedule}") conflicts with registered prescription schedule ("${formatSavedPrescriptionSchedule(suspectedMed)}").`,
      });
    }
  } else if (
    report.savedPrescriptionSchedule?.trim() &&
    !report.savedPrescriptionSchedule.trim().toLowerCase().startsWith('unavailable')
  ) {
    issues.push({
      code: 'conflicting-medicine-record',
      message: `Report claims saved prescription schedule ("${report.savedPrescriptionSchedule}") without a valid linked registered medicine record.`,
    });
  }

  // Unsupported symptom checks
  if (report.symptomsSkipped && report.symptoms.length > 0) {
    issues.push({
      code: 'unsupported-symptom',
      message: 'Report is marked as symptoms skipped/unknown, but symptom entries are present.',
    });
  }

  for (const sym of report.symptoms) {
    if (isPlaceholderOrUnknownText(sym)) {
      issues.push({
        code: 'unsupported-symptom',
        message: `Invalid placeholder symptom "${sym}" cannot be exported as a patient symptom.`,
      });
    }
  }

  if (Array.isArray(report.reportedInterviewSymptoms)) {
    const allowed = new Set(report.reportedInterviewSymptoms.map((s) => s.toLowerCase().trim()));
    const unrecorded = report.symptoms.filter((s) => !allowed.has(s.toLowerCase().trim()));
    if (unrecorded.length > 0) {
      issues.push({
        code: 'unsupported-symptom',
        message: `Report contains unsupported symptom(s) not recorded in the interview: ${unrecorded.join(', ')}.`,
      });
    }
  }

  // Check any timeline events explicitly claiming linkage to this report
  const linkedToThisReport = timeline.filter((ev) => ev.relatedReportId === report.id);
  for (const ev of linkedToThisReport) {
    if (effectiveCaseId && ev.caseId && ev.caseId !== effectiveCaseId) {
      issues.push({
        code: 'case-mismatch',
        message: `Linked timeline event "${ev.title}" belongs to a different case.`,
      });
    }
    if (!isSymptomSupportedByReport(ev, report)) {
      issues.push({
        code: 'unsupported-symptom',
        message: `Linked timeline symptom event "${ev.title}" is not supported by the report's symptom entries.`,
      });
    }
  }

  const scopedTimeline = scopeTimelineForReport(report, medicines, timeline, effectiveCaseId);

  if (options.enforceStrictTimelineScope && timeline.length !== scopedTimeline.length) {
    const scopedIds = new Set(scopedTimeline.map((e) => e.id));
    const rejected = timeline.filter((e) => !scopedIds.has(e.id));
    for (const ev of rejected) {
      issues.push({
        code: ev.caseId && effectiveCaseId && ev.caseId !== effectiveCaseId ? 'case-mismatch' : 'unlinked-timeline-event',
        message: `Unlinked or unrelated timeline event blocked from export: "${ev.title}" (${ev.date || 'no date'}).`,
      });
    }
  }

  const sanitizedOtherMedicines = filterOutSuspectedMedicine(
    report.otherMedicines,
    report,
    suspectedMed
  );

  return {
    valid: issues.length === 0,
    issues,
    scopedTimeline,
    sanitizedOtherMedicines,
  };
}

/**
 * Excludes home address, phone number, and exact GPS coordinates by default.
 * Patient name/initials inclusion is explicitly controllable.
 * Preserves distinction between patient-reported info, registered medicine records, and unknowns.
 */
export function redactReportForSharing(
  report: SymptomReport,
  options: CareRelayPrivacyOptions = { includePatientIdentifier: false },
  suspectedMed?: RegisteredMedicine
): RedactedReportPayload {
  const safeName = options.includePatientIdentifier
    ? report.patientDisplayName || 'Patient (name not entered)'
    : 'Patient identifier omitted by user';

  const savedSchedule = suspectedMed
    ? formatSavedPrescriptionSchedule(suspectedMed)
    : 'Unavailable (no linked medicine record)';

  const rawPatientFrequency =
    report.patientReportedFrequency?.trim() ||
    (report.patientOriginalStatement?.trim()
      ? parseMedicineUtterance(report.patientOriginalStatement).frequency ?? ''
      : '');

  const patientFrequency = rawPatientFrequency
    ? `${rawPatientFrequency} (patient-reported, unverified)`
    : 'Unavailable / Not provided';

  const cleanOtherMedicines = report.otherMedicinesSkipped
    ? []
    : filterOutSuspectedMedicine(report.otherMedicines, report, suspectedMed);

  return {
    patientDisplayName: safeName,
    ageGroup: report.ageGroup || 'Not specified',
    suspectedMedicineName: report.suspectedMedicineName || 'Not specified',
    patientOriginalStatement: report.patientOriginalStatement || '',
    patientReportedFrequency: patientFrequency,
    savedPrescriptionSchedule: savedSchedule,
    medicineStartDate: report.medicineStartDate || UNKNOWN_NOT_PROVIDED,
    medicineRestartDate: report.medicineRestartDate || 'Not applicable / unknown',
    doseOrFormulationChanges: report.doseOrFormulationChanges || 'None reported',
    symptoms: report.symptoms.length > 0 ? report.symptoms : [UNKNOWN_NOT_PROVIDED],
    onsetDateTime: report.onsetDateTime || UNKNOWN_NOT_PROVIDED,
    duration: report.duration || UNKNOWN_NOT_PROVIDED,
    frequency: report.frequency || UNKNOWN_NOT_PROVIDED,
    patientDescribedSeverity: report.patientDescribedSeverity || 'Not specified',
    severityDescription: report.severityDescription || '',
    otherMedicines: cleanOtherMedicines,
    otherMedicinesSkipped: Boolean(report.otherMedicinesSkipped),
    relevantComments: report.relevantComments || 'None',
    unknowns:
      report.unknowns.length > 0
        ? report.unknowns
        : ['Confirm clinical assessment with a qualified healthcare professional.'],
    redactedFieldsNotice: options.includePatientIdentifier
      ? 'Privacy protection active: home address, phone contact, and exact GPS coordinates are excluded by default.'
      : 'Privacy protection active: patient name/initials, home address, phone contact, and exact GPS coordinates are excluded.',
  };
}

export function buildDoctorBriefText(
  report: SymptomReport,
  medicines: RegisteredMedicine[],
  timeline: TimelineEvent[],
  options: CareRelayPrivacyOptions = { includePatientIdentifier: false },
  activeCaseId?: string
): string {
  const suspectedMed = report.suspectedMedicineId
    ? medicines.find((m) => m.id === report.suspectedMedicineId)
    : undefined;
  const safe = redactReportForSharing(report, options, suspectedMed);
  const scopedTimeline = scopeTimelineForReport(report, medicines, timeline, activeCaseId);
  const cat = suspectedMed ? getCatalogueMedicineById(suspectedMed.catalogueId) : undefined;
  const sourceRef = cat?.intelligence.source
    ? `${cat.intelligence.source.sourceName} (${cat.intelligence.source.jurisdiction}) — ${cat.intelligence.source.url}`
    : NO_VERIFIED_INFO_MESSAGE;

  const severityLine = safe.severityDescription
    ? `Severity: ${safe.patientDescribedSeverity} (${safe.severityDescription})`
    : `Severity: ${safe.patientDescribedSeverity}`;

  const lines: string[] = [
    'SUNOCARE — DOCTOR BRIEF',
    PATIENT_PREPARED_NOTICE,
    '------------------------------------------------------------',
    `Patient: ${safe.patientDisplayName}`,
    `Age group: ${safe.ageGroup}`,
    safe.redactedFieldsNotice,
    '',
    '1. REGISTERED MEDICINE RECORD & PATIENT-REPORTED DOSING',
    `Suspected / focus medicine: ${safe.suspectedMedicineName}`,
    suspectedMed
      ? `Registered medicine record: ${suspectedMed.displayName} (ID: ${
          suspectedMed.id
        }) | Active ingredients: ${
          suspectedMed.activeIngredientNames.join(', ') || 'Unverified'
        } | Identity status: ${suspectedMed.identityStatus} | Strength: ${
          suspectedMed.strength || 'Not specified'
        } | Form: ${suspectedMed.dosageForm || 'Not specified'}${
          suspectedMed.prescriptionInstructions.route
            ? ` | Route: ${suspectedMed.prescriptionInstructions.route}`
            : ''
        }`
      : 'Registered medicine record: Not linked to a registered entry.',
    `Saved prescription schedule: ${safe.savedPrescriptionSchedule}`,
    `Patient-reported frequency: ${safe.patientReportedFrequency}`,
    ...(safe.patientOriginalStatement
      ? [`Patient's original statement (patient-reported): "${safe.patientOriginalStatement}"`]
      : []),
    `Start date: ${safe.medicineStartDate}`,
    `Restart date: ${safe.medicineRestartDate}`,
    `Dose or formulation changes: ${safe.doseOrFormulationChanges}`,
    '',
    '2. PATIENT-REPORTED SYMPTOMS (CURRENT INTERVIEW)',
    `Symptoms: ${safe.symptoms.join(', ')}`,
    `Symptom onset: ${safe.onsetDateTime}`,
    `Duration: ${safe.duration}`,
    `Symptom frequency: ${safe.frequency}`,
    severityLine,
    '',
    '3. LINKED HISTORICAL TIMELINE EVENTS',
    ...(scopedTimeline.length > 0
      ? scopedTimeline.map(
          (ev) => `- [${ev.date || 'Date unknown'}] (${ev.sourceKind}) ${ev.title}: ${ev.details}`
        )
      : ['- No linked historical timeline events recorded for this report.']),
    '',
    '4. OTHER CONCOMITANT MEDICINES',
    ...(safe.otherMedicines.length > 0
      ? safe.otherMedicines.map((m) => `- ${m}`)
      : [
          safe.otherMedicinesSkipped
            ? `- ${UNKNOWN_NOT_PROVIDED} (question skipped in interview)`
            : '- None reported',
        ]),
    '',
    '5. PATIENT OBSERVATIONS & UNKNOWNS',
    `Observations: ${safe.relevantComments}`,
    ...safe.unknowns.map((u) => `Unknown / to verify: ${u}`),
    '',
    '6. DOCUMENTED REFERENCE SOURCE',
    sourceRef,
    '',
    `Notice: ${PATIENT_PREPARED_NOTICE} Temporal overlap or listed label effects do not establish causation.`,
  ];

  return lines.join('\n');
}

export function buildCaregiverSummaryText(
  report: SymptomReport,
  language: SupportedLanguage,
  options: CareRelayPrivacyOptions = { includePatientIdentifier: false },
  suspectedMed?: RegisteredMedicine
): string {
  const safe = redactReportForSharing(report, options, suspectedMed);

  const otherMedicinesEn =
    safe.otherMedicines.length > 0
      ? safe.otherMedicines.join(', ')
      : safe.otherMedicinesSkipped
      ? UNKNOWN_NOT_PROVIDED
      : 'None recorded';

  if (language === 'hi-IN') {
    const hiSymptoms =
      report.symptoms.length > 0 ? report.symptoms.join(', ') : 'अज्ञात / प्रदान नहीं किया गया';
    const hiOnset = report.onsetDateTime || 'अज्ञात / प्रदान नहीं किया गया';
    const hiDuration = report.duration || 'अज्ञात / प्रदान नहीं किया गया';
    const hiOthers =
      safe.otherMedicines.length > 0
        ? safe.otherMedicines.join(', ')
        : safe.otherMedicinesSkipped
        ? 'अज्ञात / प्रदान नहीं किया गया'
        : 'कोई दर्ज नहीं';

    return [
      'SUNOCARE — परिवार / देखभालकर्ता सारांश',
      PATIENT_PREPARED_NOTICE,
      'मरीज द्वारा तैयार संदिग्ध ADR रिकॉर्ड — यह कोई चिकित्सा निदान नहीं है।',
      '----------------------------------------',
      `मरीज: ${safe.patientDisplayName}`,
      `दवा: ${safe.suspectedMedicineName}`,
      `सहेजा गया प्रिस्क्रिप्शन शेड्यूल: ${safe.savedPrescriptionSchedule}`,
      `मरीज द्वारा बताई गई आवृत्ति (असत्यापित): ${safe.patientReportedFrequency}`,
      `लक्षण: ${hiSymptoms}`,
      `शुरुआत: ${hiOnset} · अवधि: ${hiDuration}`,
      `मरीज द्वारा बताई गई गंभीरता: ${safe.patientDescribedSeverity}`,
      `अन्य दवाएं: ${hiOthers}`,
      `गोपनीयता: ${safe.redactedFieldsNotice}`,
      '',
      'अगले कदम:',
      '- कृपया डॉक्टर या फार्मासिस्ट से सलाह लिए बिना कोई भी दवा बंद न करें या खुराक न बदलें।',
      '- डॉक्टर के पास जाते समय यह सारांश और दवा के पत्ते साथ ले जाएं।',
      '- यदि तेज सीने में दर्द, सांस लेने में तकलीफ या बेहोशी हो तो तुरंत 112 पर कॉल करें।',
    ].join('\n');
  }

  if (language === 'kn-IN') {
    const knSymptoms =
      report.symptoms.length > 0 ? report.symptoms.join(', ') : 'ತಿಳಿದಿಲ್ಲ / ಒದಗಿಸಲಾಗಿಲ್ಲ';
    const knOnset = report.onsetDateTime || 'ತಿಳಿದಿಲ್ಲ / ಒದಗಿಸಲಾಗಿಲ್ಲ';
    const knDuration = report.duration || 'ತಿಳಿದಿಲ್ಲ / ಒದಗಿಸಲಾಗಿಲ್ಲ';
    const knOthers =
      safe.otherMedicines.length > 0
        ? safe.otherMedicines.join(', ')
        : safe.otherMedicinesSkipped
        ? 'ತಿಳಿದಿಲ್ಲ / ಒದಗಿಸಲಾಗಿಲ್ಲ'
        : 'ಯಾವುದೂ ದಾಖಲಾಗಿಲ್ಲ';

    return [
      'SUNOCARE — ಕುಟುಂಬ / ಆರೈಕೆದಾರರ ಸಾರಾಂಶ',
      PATIENT_PREPARED_NOTICE,
      'ರೋಗಿ ಸಿದ್ಧಪಡಿಸಿದ ಸಂಶಯಿತ ADR ದಾಖಲೆ — ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ.',
      '----------------------------------------',
      `ರೋಗಿ: ${safe.patientDisplayName}`,
      `ಔಷಧಿ: ${safe.suspectedMedicineName}`,
      `ಉಳಿಸಿದ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ವೇಳಾಪಟ್ಟಿ: ${safe.savedPrescriptionSchedule}`,
      `ರೋಗಿ ತಿಳಿಸಿದ ಆವರ್ತನ (ಪರಿಶೀಲಿಸಿಲ್ಲ): ${safe.patientReportedFrequency}`,
      `ಲಕ್ಷಣಗಳು: ${knSymptoms}`,
      `ಪ್ರಾರಂಭ: ${knOnset} · ಅವಧಿ: ${knDuration}`,
      `ರೋಗಿ ವಿವರಿಸಿದ ತೀವ್ರತೆ: ${safe.patientDescribedSeverity}`,
      `ಇತರ ಔಷಧಿಗಳು: ${knOthers}`,
      `ಗೌಪ್ಯತೆ: ${safe.redactedFieldsNotice}`,
      '',
      'ಮುಂದಿನ ಹಂತಗಳು:',
      '- ದಯವಿಟ್ಟು ವೈದ್ಯರು ಅಥವಾ ಔಷಧಿಕಾರರ ಸಲಹೆಯಿಲ್ಲದೆ ಯಾವುದೇ ಔಷಧಿಯನ್ನು ನಿಲ್ಲಿಸಬೇಡಿ ಅಥವಾ ಪ್ರಮಾಣ ಬದಲಾಯಿಸಬೇಡಿ.',
      '- ವೈದ್ಯರ ಭೇಟಿಯ ಸಮಯದಲ್ಲಿ ಈ ಸಾರಾಂಶ ಮತ್ತು ಔಷಧಿ ಪಟ್ಟಿಯನ್ನು ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
      '- ತೀವ್ರ ಎದೆ ನೋವು, ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ಮೂರ್ಛೆ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ 112 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
    ].join('\n');
  }

  return [
    'SUNOCARE — CAREGIVER SUMMARY',
    PATIENT_PREPARED_NOTICE,
    '----------------------------------------',
    `Patient: ${safe.patientDisplayName}`,
    `Medicine discussed: ${safe.suspectedMedicineName}`,
    `Saved prescription schedule: ${safe.savedPrescriptionSchedule}`,
    `Patient-reported frequency: ${safe.patientReportedFrequency}`,
    `Reported symptoms: ${safe.symptoms.join(', ')}`,
    `Symptom onset: ${safe.onsetDateTime} · Duration: ${safe.duration}`,
    `Severity: ${safe.patientDescribedSeverity}`,
    `Other concomitant medicines: ${otherMedicinesEn}`,
    `Privacy: ${safe.redactedFieldsNotice}`,
    '',
    'Suggested next steps for professional review:',
    '- Do not stop or change any prescribed medicine without speaking to the treating doctor.',
    '- Bring this summary and all medicine strips to the clinic or pharmacy review.',
    '- If urgent warning signs appear (severe chest pain, trouble breathing, facial swelling, fainting), call 112 immediately.',
  ].join('\n');
}

export interface PvpiDraftDocument {
  status: 'Draft prepared — not submitted';
  officialSubmissionUrl: string;
  disclaimer: string;
  fields: {
    patientInitialsOrName: string;
    ageGroup: string;
    suspectedMedicine: string;
    savedPrescriptionSchedule: string;
    patientReportedFrequency: string;
    startDate: string;
    reactionDescription: string;
    reactionOnset: string;
    durationAndFrequency: string;
    concomitantMedicines: string;
    additionalNotesAndUnknowns: string;
    privacyRedactionApplied: string;
  };
  formattedText: string;
}

export function buildPvpiDraft(
  report: SymptomReport,
  options: CareRelayPrivacyOptions = { includePatientIdentifier: false },
  suspectedMed?: RegisteredMedicine
): PvpiDraftDocument {
  const safe = redactReportForSharing(report, options, suspectedMed);

  const concomitantLabel =
    safe.otherMedicines.length > 0
      ? safe.otherMedicines.join(', ')
      : safe.otherMedicinesSkipped
      ? UNKNOWN_NOT_PROVIDED
      : 'None recorded';

  const fields = {
    patientInitialsOrName: safe.patientDisplayName,
    ageGroup: safe.ageGroup,
    suspectedMedicine: safe.suspectedMedicineName,
    savedPrescriptionSchedule: safe.savedPrescriptionSchedule,
    patientReportedFrequency: safe.patientReportedFrequency,
    startDate: safe.medicineStartDate,
    reactionDescription: `${safe.symptoms.join(', ')} (Severity: ${safe.patientDescribedSeverity})`,
    reactionOnset: safe.onsetDateTime,
    durationAndFrequency: `${safe.duration} / ${safe.frequency}`,
    concomitantMedicines: concomitantLabel,
    additionalNotesAndUnknowns: [safe.relevantComments, ...safe.unknowns].filter(Boolean).join(' | '),
    privacyRedactionApplied: safe.redactedFieldsNotice,
  };

  const formattedText = [
    `PVPI CONSUMER ADR PREPARATION — ${PVPI_DRAFT_STATUS_LABEL.toUpperCase()}`,
    PATIENT_PREPARED_NOTICE,
    `Official Indian Pharmacopoeia Commission (IPC / PvPI) Resource: ${PVPI_OFFICIAL_URL}`,
    'Notice: SUNOCARE does NOT submit reports directly to PvPI. Review and submit manually via the official IPC portal.',
    '------------------------------------------------------------',
    `Patient Identifier: ${fields.patientInitialsOrName}`,
    `Age Group: ${fields.ageGroup}`,
    `Suspected Medicine: ${fields.suspectedMedicine}`,
    `Saved Prescription Schedule: ${fields.savedPrescriptionSchedule}`,
    `Patient-Reported Frequency: ${fields.patientReportedFrequency}`,
    `Medicine Start Date: ${fields.startDate}`,
    `Suspected Reaction / Symptoms: ${fields.reactionDescription}`,
    `Reaction Onset Date/Time: ${fields.reactionOnset}`,
    `Duration & Frequency: ${fields.durationAndFrequency}`,
    `Concomitant Medicines: ${fields.concomitantMedicines}`,
    `Additional Notes & Unknowns: ${fields.additionalNotesAndUnknowns}`,
    `Privacy Notice: ${fields.privacyRedactionApplied}`,
  ].join('\n');

  return {
    status: PVPI_DRAFT_STATUS_LABEL,
    officialSubmissionUrl: PVPI_OFFICIAL_URL,
    disclaimer:
      'This is an offline preparation draft only. SUNOCARE does not transmit or submit reports to IPC/PvPI.',
    fields,
    formattedText,
  };
}

export function buildCareRelayPreviewKey(params: {
  reportId: string;
  recipientType: 'doctor' | 'caregiver' | 'pvpi';
  recipientLabel: string;
  includePatientIdentifier: boolean;
  content: string;
}): string {
  return JSON.stringify([
    params.reportId,
    params.recipientType,
    params.recipientLabel,
    params.includePatientIdentifier,
    params.content,
  ]);
}

export type FontBytesLoader = (fontFileName: string) => Promise<Uint8Array>;

const defaultBrowserFontLoader: FontBytesLoader = async (fontFileName: string) => {
  const res = await fetch(`/fonts/${fontFileName}`);
  if (!res.ok) {
    throw new Error(`Unable to load font ${fontFileName} (HTTP ${res.status})`);
  }
  const buffer = await res.arrayBuffer();
  return new Uint8Array(buffer);
};

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

type ScriptFontName = 'NotoSans' | 'NotoSansDevanagari' | 'NotoSansKannada';

interface ScriptSegment {
  text: string;
  font: ScriptFontName;
}

function classifyCharScript(ch: string): ScriptFontName {
  const code = ch.charCodeAt(0);
  if (code >= 0x0900 && code <= 0x097f) return 'NotoSansDevanagari';
  if (code >= 0x0c80 && code <= 0x0cff) return 'NotoSansKannada';
  return 'NotoSans';
}

function splitByScript(text: string): ScriptSegment[] {
  if (!text) return [];
  const segments: ScriptSegment[] = [];
  let currentFont: ScriptFontName = classifyCharScript(text[0]);
  let buffer = '';

  for (const ch of text) {
    const isNeutral = ch === ' ' || ch === '·' || ch === '-' || ch === ':' || ch === ',' || ch === '.';
    const detected = isNeutral ? currentFont : classifyCharScript(ch);
    if (detected !== currentFont && buffer) {
      segments.push({ text: buffer, font: currentFont });
      buffer = ch;
      currentFont = detected;
    } else {
      buffer += ch;
    }
  }
  if (buffer) {
    segments.push({ text: buffer, font: currentFont });
  }
  return segments;
}

function wrapMultilingualParagraph(
  doc: jsPDF,
  paragraph: string,
  maxWidth: number,
  resolveFont: (preferred: ScriptFontName) => string
): string[] {
  if (!paragraph.trim()) return [''];
  const words = paragraph.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  const measureLineWidth = (line: string): number => {
    let total = 0;
    for (const seg of splitByScript(line)) {
      doc.setFont(resolveFont(seg.font), 'normal');
      total += doc.getTextWidth(seg.text);
    }
    return total;
  };

  const pushLongWord = (word: string) => {
    let chunk = '';
    for (const ch of Array.from(word)) {
      const next = chunk + ch;
      if (chunk && measureLineWidth(next) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) {
      currentLine = chunk;
    }
  };

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (measureLineWidth(candidate) <= maxWidth) {
      currentLine = candidate;
    } else {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = '';
      }
      if (measureLineWidth(word) <= maxWidth) {
        currentLine = word;
      } else {
        pushLongWord(word);
      }
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

export interface GeneratedPdfResult {
  blob: Blob;
  bytes: Uint8Array;
  fileName: string;
  pageCount: number;
  embeddedFonts: string[];
  fontLoadWarnings: string[];
}

export async function generateMultilingualPdf(
  title: string,
  bodyText: string,
  fileName: string,
  fontLoader: FontBytesLoader = defaultBrowserFontLoader
): Promise<GeneratedPdfResult> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const embeddedFonts: string[] = [];
  const fontLoadWarnings: string[] = [];
  const availableFontFamilies = new Set<ScriptFontName>();

  const fontSpecs: { file: string; family: ScriptFontName }[] = [
    { file: 'NotoSans-Regular.ttf', family: 'NotoSans' },
    { file: 'NotoSansDevanagari-Regular.ttf', family: 'NotoSansDevanagari' },
    { file: 'NotoSansKannada-Regular.ttf', family: 'NotoSansKannada' },
  ];

  for (const spec of fontSpecs) {
    try {
      const bytes = await fontLoader(spec.file);
      if (!bytes || bytes.length === 0) {
        throw new Error('Font payload was empty');
      }
      doc.addFileToVFS(spec.file, uint8ToBase64(bytes));
      doc.addFont(spec.file, spec.family, 'normal');
      embeddedFonts.push(spec.family);
      availableFontFamilies.add(spec.family);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unavailable';
      fontLoadWarnings.push(`Missing/unavailable font ${spec.family} (${reason}); using fallback font.`);
    }
  }

  const resolveFont = (preferred: ScriptFontName): string => {
    if (availableFontFamilies.has(preferred)) return preferred;
    if (availableFontFamilies.has('NotoSans')) return 'NotoSans';
    return 'helvetica';
  };

  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = pageWidth - margin * 2;
  let y = 56;

  // Render Title
  doc.setFontSize(13.5);
  const titleLines = wrapMultilingualParagraph(doc, title, maxWidth, resolveFont);
  for (const tLine of titleLines) {
    let x = margin;
    for (const seg of splitByScript(tLine)) {
      doc.setFont(resolveFont(seg.font), 'normal');
      doc.text(seg.text, x, y);
      x += doc.getTextWidth(seg.text);
    }
    y += 20;
  }

  y += 6;
  doc.setFontSize(10.5);

  const paragraphs = bodyText.split('\n');
  for (const para of paragraphs) {
    const wrapped = wrapMultilingualParagraph(doc, para, maxWidth, resolveFont);
    for (const line of wrapped) {
      if (y > pageHeight - 52) {
        doc.addPage();
        y = 52;
      }
      if (line === '') {
        y += 10;
        continue;
      }
      let x = margin;
      for (const seg of splitByScript(line)) {
        doc.setFont(resolveFont(seg.font), 'normal');
        doc.text(seg.text, x, y);
        x += doc.getTextWidth(seg.text);
      }
      y += 15.5;
    }
  }

  const arrayBuffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(arrayBuffer);
  const blob = new Blob([bytes], { type: 'application/pdf' });

  return {
    blob,
    bytes,
    fileName,
    pageCount: doc.getNumberOfPages(),
    embeddedFonts,
    fontLoadWarnings,
  };
}

export async function exportReportPdf(
  title: string,
  bodyText: string,
  fileName: string,
  fontLoader?: FontBytesLoader
): Promise<GeneratedPdfResult> {
  const result = await generateMultilingualPdf(title, bodyText, fileName, fontLoader);
  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
  return result;
}

export async function generateValidatedReportPdf(params: {
  report: SymptomReport;
  medicines: RegisteredMedicine[];
  timeline: TimelineEvent[];
  activeCaseId?: string;
  enforceStrictTimelineScope?: boolean;
  privacyOptions?: CareRelayPrivacyOptions;
  recipientType?: 'doctor' | 'caregiver' | 'pvpi';
  language?: SupportedLanguage;
  fileName?: string;
  fontLoader?: FontBytesLoader;
}): Promise<{
  validation: ReportValidationResult;
  pdf: GeneratedPdfResult;
  bodyText: string;
}> {
  const validation = validateAdrReportForExport(
    params.report,
    params.medicines,
    params.timeline,
    {
      activeCaseId: params.activeCaseId,
      enforceStrictTimelineScope: params.enforceStrictTimelineScope,
    }
  );

  if (!validation.valid) {
    throw new Error(
      `ADR report export blocked: ${validation.issues.map((i) => i.message).join(' ')}`
    );
  }

  const privacy = params.privacyOptions ?? { includePatientIdentifier: false };
  const suspectedMed = params.report.suspectedMedicineId
    ? params.medicines.find((m) => m.id === params.report.suspectedMedicineId)
    : undefined;
  const recipientType = params.recipientType ?? 'doctor';

  const bodyText =
    recipientType === 'caregiver'
      ? buildCaregiverSummaryText(params.report, params.language ?? 'en-IN', privacy, suspectedMed)
      : recipientType === 'pvpi'
      ? buildPvpiDraft(params.report, privacy, suspectedMed).formattedText
      : buildDoctorBriefText(
          params.report,
          params.medicines,
          validation.scopedTimeline,
          privacy,
          params.activeCaseId
        );

  const title =
    recipientType === 'caregiver'
      ? 'SUNOCARE CareRelay — Caregiver Summary'
      : recipientType === 'pvpi'
      ? 'SUNOCARE CareRelay — PvPI Preparation Draft'
      : `SUNOCARE Report — ${params.report.suspectedMedicineName || 'Medicine Review'}`;

  const fileName = params.fileName ?? `sunocare-${recipientType}-${params.report.id}.pdf`;
  const pdf = await generateMultilingualPdf(title, bodyText, fileName, params.fontLoader);

  return { validation, pdf, bodyText };
}

export async function exportValidatedReportPdf(
  params: Parameters<typeof generateValidatedReportPdf>[0]
): Promise<Awaited<ReturnType<typeof generateValidatedReportPdf>>> {
  const result = await generateValidatedReportPdf(params);
  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(result.pdf.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.pdf.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
  return result;
}
