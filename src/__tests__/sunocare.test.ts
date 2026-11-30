import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getCatalogueMedicineById,
  NO_VERIFIED_INFO_MESSAGE,
  resolveCanonicalIngredientsFromText,
  searchMedicineCatalogue,
  searchMedicineCatalogueWithContext,
} from '../data/medicineCatalogue';
import { buildFictionalDemoState, DEMO_CASE_ID } from '../data/demoCase';
import {
  buildCaregiverSummaryText,
  buildCareRelayPreviewKey,
  buildDoctorBriefText,
  buildPvpiDraft,
  filterOutSuspectedMedicine,
  generateMultilingualPdf,
  generateValidatedReportPdf,
  PATIENT_PREPARED_NOTICE,
  PVPI_DRAFT_STATUS_LABEL,
  PVPI_OFFICIAL_URL,
  redactReportForSharing,
  scopeTimelineForReport,
  validateAdrReportForExport,
} from '../domain/careRelay';
import { detectIngredientCollisions } from '../domain/collisionGuard';
import { runDoseGuard } from '../domain/doseGuard';
import { checkEmergencySignals } from '../domain/emergencyDetector';
import {
  formatSavedPrescriptionSchedule,
  resolveUniqueRegisteredMedicineMatch,
} from '../domain/medicineLinking';
import {
  clearAllRecords,
  deleteMedicineRecord,
  deleteSymptomReport,
  DEMO_STORAGE_KEY,
  PERSONAL_STORAGE_KEY,
  saveStateToStorage,
} from '../domain/storage';
import { buildTimelineFromRecords, detectTemporalOverlaps } from '../domain/timelineEngine';
import {
  looksLikeRepeatedMedicineResponse,
  doesAnswerIndicateMedicineChange,
  handleVoiceCaptureFailure,
  isSkippedOrUnknownResponse,
  parseDateFromUtterance,
  parseMedicineUtterance,
  VoiceCaptureErrorReason,
} from '../domain/voiceParser';
import { RegisteredMedicine, SymptomReport } from '../types/sunocare';

function makeMedicine(overrides: Partial<RegisteredMedicine>): RegisteredMedicine {
  const now = '2026-11-20T09:00:00.000Z';
  return {
    id: 'med_test_1',
    catalogueId: 'cat_amlodipine',
    identityStatus: 'generic-identity',
    displayName: 'Amlodipine Besylate',
    brandName: null,
    genericName: 'Amlodipine',
    activeIngredientIds: ['ing_amlodipine'],
    activeIngredientNames: ['Amlodipine'],
    saltOrFormulation: 'Amlodipine Besylate',
    strength: '5 mg',
    dosageForm: 'Tablet (Oral)',
    isCombination: false,
    startDate: '2026-11-10',
    patientEnteredInstructions: '',
    prescriptionInstructions: {
      amountPerAdministration: '1 tablet',
      frequency: 'Once daily',
      timing: 'Morning',
      route: 'Oral',
      prescriptionSource: 'Clinic Slip',
      lastConfirmedDate: '2026-11-10',
    },
    confirmedByPatient: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Voice interview answer relevance guards', () => {
  it('recognizes repeated Metformin speech despite browser transcription spelling drift', () => {
    const original = 'I take Metformin 500 mg two times per day.';
    expect(looksLikeRepeatedMedicineResponse('met farm in five hundred m g', original)).toBe(true);
    expect(looksLikeRepeatedMedicineResponse('I take midparmin five hundred mg two times per day', original)).toBe(true);
    expect(looksLikeRepeatedMedicineResponse('high take midfermin by hundred mg', original)).toBe(true);
    expect(looksLikeRepeatedMedicineResponse('high take midfermin by hundred mg', 'I take midparmin five hundred mg two times per day')).toBe(true);
    expect(looksLikeRepeatedMedicineResponse("I'll take medfarm in five hundred m g", original)).toBe(true);
  });

  it('allows relevant symptom and different-medicine answers', () => {
    const original = 'I take Metformin 500 mg two times per day.';
    expect(looksLikeRepeatedMedicineResponse('I have nausea and stomach pain', original)).toBe(false);
    expect(looksLikeRepeatedMedicineResponse('I also take Atorvastatin 10 mg at night', original)).toBe(false);
  });
});

describe('SUNOCARE Core Safety & Domain Suite', () => {
  it('1. separates generic identities, reference-linked labels, unverified aliases, patient-entered, and unknown entries', () => {
    const genericMatch = searchMedicineCatalogueWithContext('Amlodipine')[0];
    expect(genericMatch.medicine.id).toBe('cat_amlodipine');
    expect(genericMatch.matchKind).toBe('generic-identity');

    const refLabelMatch = searchMedicineCatalogueWithContext('Amlodipine Besylate Tablets (US DailyMed)')[0];
    expect(refLabelMatch.matchKind).toBe('reference-linked-label');

    const aliasMatch = searchMedicineCatalogueWithContext('Glycomet 500')[0];
    expect(aliasMatch.medicine.id).toBe('cat_metformin');
    expect(aliasMatch.matchKind).toBe('unverified-alias');

    expect(searchMedicineCatalogue('Stamlo 5')[0]?.id).toBe('cat_amlodipine');
    expect(searchMedicineCatalogue('Atorva')[0]?.id).toBe('cat_atorvastatin');
    expect(resolveCanonicalIngredientsFromText('अम्लोडिपिन')[0]?.id).toBe('ing_amlodipine');
    expect(resolveCanonicalIngredientsFromText('ಮೆಟ್‌ಫಾರ್ಮಿನ್')[0]?.id).toBe('ing_metformin');
  });

  it('2. detects duplicate active ingredient across two single-ingredient entries', () => {
    const medA = makeMedicine({ id: 'm1', displayName: 'Amlodipine Besylate', strength: '5 mg' });
    const medB = makeMedicine({ id: 'm2', displayName: 'Amlodipine', strength: '5 mg' });
    const collisions = detectIngredientCollisions([medA, medB]);

    expect(collisions).toHaveLength(1);
    expect(collisions[0].ingredientId).toBe('ing_amlodipine');
    expect(collisions[0].promptMessage).toContain('confirm whether both are separately prescribed');
    expect(collisions[0].explanation.toLowerCase()).not.toContain('dangerous');
  });

  it('3. detects hidden ingredient overlap inside combination medicines', () => {
    const amlodipine = makeMedicine({ id: 'm1', displayName: 'Amlodipine 5 mg' });
    const telmaAm = makeMedicine({
      id: 'm2',
      catalogueId: 'cat_combo_telma_am',
      identityStatus: 'unverified-alias',
      displayName: 'Telmisartan + Amlodipine',
      activeIngredientIds: ['ing_telmisartan', 'ing_amlodipine'],
      activeIngredientNames: ['Telmisartan', 'Amlodipine'],
      isCombination: true,
    });

    const collisions = detectIngredientCollisions([amlodipine, telmaAm]);
    expect(collisions).toHaveLength(1);
    expect(collisions[0].viaCombination).toBe(true);
    expect(collisions[0].ingredientName).toBe('Amlodipine');
    expect(collisions[0].explanation.toLowerCase()).not.toContain('dangerous');
  });

  it('4. handles missing information, ambiguous information, and legitimate PRN/as-needed instructions distinctly', () => {
    const missingMed = makeMedicine({
      id: 'm_missing',
      strength: '',
      startDate: '',
      prescriptionInstructions: {
        amountPerAdministration: '',
        frequency: '',
        timing: '',
        route: '',
        prescriptionSource: '',
        lastConfirmedDate: '',
      },
    });
    const missingFindings = runDoseGuard([missingMed]).findings.filter(
      (f) => f.type === 'missing-information'
    );
    expect(missingFindings).toHaveLength(4);
    expect(missingFindings.some((f) => f.title === 'Prescription amount not recorded')).toBe(true);
    expect(missingFindings.some((f) => f.title.includes('Missing medicine strength'))).toBe(true);
    expect(missingFindings.some((f) => f.title.includes('Missing schedule frequency'))).toBe(true);
    expect(missingFindings.some((f) => f.title.includes('Missing administration route'))).toBe(true);

    const prnMed = makeMedicine({
      id: 'm_prn',
      startDate: '',
      prescriptionInstructions: {
        amountPerAdministration: '1 tablet',
        frequency: 'As needed (PRN)',
        timing: '',
        route: 'Oral',
        prescriptionSource: '',
        lastConfirmedDate: '',
      },
    });
    const prnFindings = runDoseGuard([prnMed]).findings;
    expect(prnFindings.some((f) => f.type === 'as-needed-recorded')).toBe(true);
    expect(prnFindings.some((f) => f.type === 'missing-information')).toBe(false);
    expect(prnFindings.some((f) => f.severity === 'caution')).toBe(false);

    const ambiguousMed = makeMedicine({
      id: 'm_ambig',
      identityStatus: 'unverified-alias',
      matchedAlias: 'Stamlo 5',
      prescriptionInstructions: {
        amountPerAdministration: '1 tablet',
        frequency: 'sometimes',
        timing: '',
        route: 'Oral',
        prescriptionSource: '',
        lastConfirmedDate: '',
      },
    });
    const ambigFindings = runDoseGuard([ambiguousMed]).findings;
    expect(ambigFindings.filter((f) => f.type === 'ambiguous-information').length).toBeGreaterThanOrEqual(2);
  });

  it('5. flags contradictory patient-entered instructions vs saved prescription instructions', () => {
    const med = makeMedicine({
      id: 'm_contradict',
      displayName: 'Metformin',
      catalogueId: 'cat_metformin',
      activeIngredientIds: ['ing_metformin'],
      patientEnteredInstructions: '1 tablet twice daily with food',
      prescriptionInstructions: {
        amountPerAdministration: '1 tablet',
        frequency: 'Once daily',
        timing: 'Night',
        route: 'Oral',
        prescriptionSource: 'OPD',
        lastConfirmedDate: '2026-11-15',
      },
    });

    const { findings } = runDoseGuard([med]);
    expect(findings.some((f) => f.type === 'instruction-mismatch')).toBe(true);
  });

  it('6. handles patient-entered and unknown medicines safely without fabricated data', () => {
    expect(searchMedicineCatalogue('FictionalNonExistentPillXYZ')).toHaveLength(0);
    const manualUnknown = makeMedicine({
      id: 'm_unknown',
      catalogueId: null,
      identityStatus: 'unknown',
      displayName: 'Unknown Medicine',
      activeIngredientIds: [],
      activeIngredientNames: [],
      strength: '10 mg',
    });

    const { findings } = runDoseGuard([manualUnknown]);
    expect(findings.some((f) => f.type === 'ambiguous-information' && f.title.includes('Unknown medicine identity'))).toBe(true);
    expect(NO_VERIFIED_INFO_MESSAGE).toBe('No verified medicine information is available in this prototype.');
  });

  it('7. displays official US DailyMed source citation, exact unverified date notice, and unreviewed translation status', () => {
    const amlo = getCatalogueMedicineById('cat_amlodipine');
    const met = getCatalogueMedicineById('cat_metformin');
    const ator = getCatalogueMedicineById('cat_atorvastatin');

    expect(amlo?.intelligence.source?.url).toContain('00a037f6-b17f-4d21-9a9a-0e682f68d483');
    expect(met?.intelligence.source?.url).toContain('902d1bc4-3f1f-4a1a-86d7-cf98c56a3684');
    expect(ator?.intelligence.source?.url).toContain('5a7594ca-30be-4350-827f-ef745a2a7e18');
    expect(amlo?.intelligence.source?.jurisdiction).toContain('United States');
    expect(amlo?.intelligence.source?.jurisdictionNotice).toContain('NOT Indian CDSCO');
    expect(amlo?.intelligence.source?.labelDate).toBe('Publication date not verified in this prototype.');
    expect(amlo?.intelligence.source?.labelDateVerified).toBe(false);
    expect(amlo?.intelligence.translationReviewStatus).toBe('unreviewed-prototype');
  });

  it('8. generates chronological timeline and neutral temporal overlap notes without claiming causation', () => {
    const demo = buildFictionalDemoState('en-IN', 'patient');
    const events = buildTimelineFromRecords(demo.medicines, demo.reports, demo.timelineEvents);
    expect(events.length).toBeGreaterThanOrEqual(4);

    for (let i = 1; i < events.length; i++) {
      expect(Date.parse(events[i].date)).toBeGreaterThanOrEqual(Date.parse(events[i - 1].date));
    }

    const overlaps = detectTemporalOverlaps(events);
    expect(overlaps.length).toBeGreaterThanOrEqual(1);
    expect(overlaps[0].neutralNote).toContain('These events occurred around the same time.');
  });

  it('9. falls back cleanly on all voice capture failures and never treats speech failure as absence of symptoms', () => {
    const parsed = parseMedicineUtterance('I take Amlodipine five milligrams every morning');
    expect(parsed.medicineName).toBe('Amlodipine');
    expect(parsed.strength).toBe('5 mg');
    expect(parsed.frequency).toBe('Once daily');

    const reasons: VoiceCaptureErrorReason[] = [
      'unsupported-browser',
      'permission-denied',
      'no-speech',
      'audio-capture',
      'network',
      'interrupted',
      'unknown',
    ];
    for (const reason of reasons) {
      const outcome = handleVoiceCaptureFailure(reason);
      expect(outcome.useTextFallback).toBe(true);
      expect(outcome.shouldTreatAsNoSymptoms).toBe(false);
      expect(outcome.userMessage.length).toBeGreaterThan(10);
    }
  });

  it('10. handles English, Hindi, Kannada, Romanised, and ambiguous emergency regression cases accurately', () => {
    // English positive, negated, inability, and ambiguous
    expect(checkEmergencySignals('I have chest pain.').triggered).toBe(true);
    expect(checkEmergencySignals('I do not have chest pain.').triggered).toBe(false);
    expect(checkEmergencySignals('I have no chest pain and no trouble breathing.').triggered).toBe(false);
    expect(checkEmergencySignals('I have no fever but I have chest pain.').triggered).toBe(true);
    expect(checkEmergencySignals('My throat is closing.').triggered).toBe(true);
    expect(checkEmergencySignals('I cannot breathe.').triggered).toBe(true);

    const ambigWhether = checkEmergencySignals('I am not sure whether I have chest pain.');
    expect(ambigWhether.triggered).toBe(false);
    expect(ambigWhether.ambiguous).toBe(true);
    expect(ambigWhether.ambiguousPhrases).toContain('chest pain / tightness');

    // Hindi positive & negated
    expect(checkEmergencySignals('सीने में दर्द है।').triggered).toBe(true);
    expect(checkEmergencySignals('सीने में दर्द नहीं है।').triggered).toBe(false);
    expect(checkEmergencySignals('सांस लेने में तकलीफ हो रही है।').triggered).toBe(true);
    expect(checkEmergencySignals('मुझे सीने में दर्द नहीं है और सांस लेने में कोई दिक्कत नहीं है।').triggered).toBe(false);

    // Kannada positive & negated
    expect(checkEmergencySignals('ಎದೆಯಲ್ಲಿ ನೋವು ಇದೆ.').triggered).toBe(true);
    expect(checkEmergencySignals('ಎದೆಯಲ್ಲಿ ನೋವು ಇಲ್ಲ.').triggered).toBe(false);
    expect(checkEmergencySignals('ಉಸಿರಾಟದ ತೊಂದರೆ ಆಗುತ್ತಿದೆ.').triggered).toBe(true);

    // Romanised Hindi & Romanised Kannada
    expect(checkEmergencySignals('seene mein dard hai').triggered).toBe(true);
    expect(checkEmergencySignals('seene mein dard nahi hai').triggered).toBe(false);
    expect(checkEmergencySignals('saans nahi aa rahi').triggered).toBe(true);
    expect(checkEmergencySignals('ede novu').triggered).toBe(true);
    expect(checkEmergencySignals('ede novu illa').triggered).toBe(false);
    expect(checkEmergencySignals('usiratada tondare').triggered).toBe(true);
  });

  it('11. defaults ALL CareRelay helpers to omit identifiers, requires explicit opt-in, redacts address/phone/GPS, and invalidates preview signature on changes', () => {
    const demo = buildFictionalDemoState('en-IN', 'patient');
    const report: SymptomReport = demo.reports[0];

    // Default arguments (no options passed) MUST omit patient identifiers across ALL helpers
    const defaultRedacted = redactReportForSharing(report);
    const defaultDoctor = buildDoctorBriefText(report, demo.medicines, demo.timelineEvents);
    const defaultCaregiver = buildCaregiverSummaryText(report, 'hi-IN');
    const defaultPvpi = buildPvpiDraft(report);

    expect(defaultRedacted.patientDisplayName).toBe('Patient identifier omitted by user');
    for (const output of [
      JSON.stringify(defaultRedacted),
      defaultDoctor,
      defaultCaregiver,
      defaultPvpi.formattedText,
    ]) {
      expect(output).not.toContain('Ramesh Kulkarni');
      expect(output).not.toContain('14 Fictional Lane');
      expect(output).not.toContain('+91-90000-00000');
      expect(output).not.toContain('12.9716, 77.5946');
    }

    expect(defaultDoctor).toContain(PATIENT_PREPARED_NOTICE);
    expect(defaultCaregiver).toContain(PATIENT_PREPARED_NOTICE);
    expect(defaultPvpi.formattedText).toContain(PATIENT_PREPARED_NOTICE);

    // Explicit opt-in includes chosen patient name/initials, still excluding address/phone/GPS
    const optInDoctor = buildDoctorBriefText(report, demo.medicines, demo.timelineEvents, {
      includePatientIdentifier: true,
    });
    const optInCaregiver = buildCaregiverSummaryText(report, 'kn-IN', {
      includePatientIdentifier: true,
    });
    const optInPvpi = buildPvpiDraft(report, { includePatientIdentifier: true });

    expect(optInDoctor).toContain('Ramesh Kulkarni');
    expect(optInCaregiver).toContain('Ramesh Kulkarni');
    expect(optInPvpi.fields.patientInitialsOrName).toContain('Ramesh Kulkarni');
    expect(optInDoctor).not.toContain('14 Fictional Lane');
    expect(optInDoctor).not.toContain('+91-90000-00000');
    expect(optInDoctor).not.toContain('12.9716, 77.5946');

    // Preview confirmation reset key changes whenever report, recipient, identifier toggle, or content changes
    const baseKey = buildCareRelayPreviewKey({
      reportId: report.id,
      recipientType: 'doctor',
      recipientLabel: 'Treating Doctor',
      includePatientIdentifier: false,
      content: defaultDoctor,
    });
    expect(
      buildCareRelayPreviewKey({
        reportId: 'rep_other',
        recipientType: 'doctor',
        recipientLabel: 'Treating Doctor',
        includePatientIdentifier: false,
        content: defaultDoctor,
      })
    ).not.toBe(baseKey);
    expect(
      buildCareRelayPreviewKey({
        reportId: report.id,
        recipientType: 'caregiver',
        recipientLabel: 'Treating Doctor',
        includePatientIdentifier: false,
        content: defaultCaregiver,
      })
    ).not.toBe(baseKey);
    expect(
      buildCareRelayPreviewKey({
        reportId: report.id,
        recipientType: 'doctor',
        recipientLabel: 'Treating Doctor',
        includePatientIdentifier: true,
        content: optInDoctor,
      })
    ).not.toBe(baseKey);
    expect(
      buildCareRelayPreviewKey({
        reportId: report.id,
        recipientType: 'doctor',
        recipientLabel: 'Treating Doctor',
        includePatientIdentifier: false,
        content: `${defaultDoctor}\nUpdated symptom note`,
      })
    ).not.toBe(baseKey);
  });

  it('12. marks PvPI preparation clearly as Draft prepared — not submitted with official IPC URL', () => {
    const demo = buildFictionalDemoState('en-IN', 'patient');
    const pvpi = buildPvpiDraft(demo.reports[0]);

    expect(pvpi.status).toBe(PVPI_DRAFT_STATUS_LABEL);
    expect(pvpi.status).toBe('Draft prepared — not submitted');
    expect(pvpi.officialSubmissionUrl).toBe(PVPI_OFFICIAL_URL);
    expect(pvpi.officialSubmissionUrl).toBe('https://ipc.gov.in/PvPI/adr.html');
    expect(pvpi.formattedText).toContain('DRAFT PREPARED — NOT SUBMITTED');
    expect(pvpi.formattedText).toContain(PATIENT_PREPARED_NOTICE);
    expect(pvpi.formattedText).not.toContain('Ramesh Kulkarni');
  });

  it('13. embeds NotoSans, NotoSansDevanagari, and NotoSansKannada TTF fonts, wraps long/special text across pages, and handles missing font fallback', async () => {
    const nodeFontLoader = async (fileName: string): Promise<Uint8Array> => {
      const fullPath = path.resolve(process.cwd(), 'public', 'fonts', fileName);
      return new Uint8Array(fs.readFileSync(fullPath));
    };

    const longMultilingualBody = [
      'English section: Patient-prepared suspected ADR summary (special chars: — – ° µg/mL & +10%).',
      'Hindi section: मरीज ने टखनों में हल्की सूजन और चक्कर आने की जानकारी दी।',
      'Kannada section: ರೋಗಿಯು ಪಾದಗಳಲ್ಲಿ ಸೌಮ್ಯ ಊತ ಮತ್ತು ತಲೆತಿರುಗುವಿಕೆ ಗಮನಿಸಿದ್ದಾರೆ.',
      'Long unbroken reference URL wrapping test: https://dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=00a037f6-b17f-4d21-9a9a-0e682f68d483&type=pdf&extra=unbroken-long-segment-for-wrapping-validation',
      ...Array.from(
        { length: 65 },
        (_, i) => `Line ${i + 1}: Multi-page wrapping verification line for English, हिन्दी, and ಕನ್ನಡ text.`
      ),
    ].join('\n');

    const result = await generateMultilingualPdf(
      'SUNOCARE Multilingual Test Report — हिन्दी · ಕನ್ನಡ',
      longMultilingualBody,
      'test-multilingual.pdf',
      nodeFontLoader
    );

    expect(result.embeddedFonts).toEqual(['NotoSans', 'NotoSansDevanagari', 'NotoSansKannada']);
    expect(result.fontLoadWarnings).toEqual([]);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);
    const header = new TextDecoder('ascii').decode(result.bytes.slice(0, 8));
    expect(header).toContain('%PDF-');
    const pdfAscii = new TextDecoder('latin1').decode(result.bytes);
    expect(pdfAscii).toContain('NotoSansDevanagari');
    expect(pdfAscii).toContain('NotoSansKannada');

    // Missing font fallback must NOT throw and must report fontLoadWarnings cleanly
    const partialFontLoader = async (fileName: string): Promise<Uint8Array> => {
      if (fileName === 'NotoSansKannada-Regular.ttf') {
        throw new Error('Simulated missing Kannada font');
      }
      return nodeFontLoader(fileName);
    };

    const fallbackResult = await generateMultilingualPdf(
      'Fallback Check — ಕನ್ನಡ',
      'English + ಕನ್ನಡ fallback test.',
      'test-fallback.pdf',
      partialFontLoader
    );
    expect(fallbackResult.embeddedFonts).toEqual(['NotoSans', 'NotoSansDevanagari']);
    expect(fallbackResult.fontLoadWarnings).toHaveLength(1);
    expect(fallbackResult.fontLoadWarnings[0]).toContain('NotoSansKannada');
    expect(fallbackResult.bytes.length).toBeGreaterThan(1000);
  });

  it('14. supports individual record deletion and full browser-storage clearing', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };

    const demo = buildFictionalDemoState('en-IN', 'patient');
    saveStateToStorage(mockStorage, demo, PERSONAL_STORAGE_KEY);
    saveStateToStorage(mockStorage, demo, DEMO_STORAGE_KEY);

    const afterMedDelete = deleteMedicineRecord(demo, 'demo_med_amlodipine');
    expect(afterMedDelete.medicines.some((m) => m.id === 'demo_med_amlodipine')).toBe(false);

    const afterRepDelete = deleteSymptomReport(afterMedDelete, 'demo_rep_1');
    expect(afterRepDelete.reports).toHaveLength(0);

    const cleared = clearAllRecords(mockStorage, true);
    expect(cleared.medicines).toHaveLength(0);
    expect(cleared.reports).toHaveLength(0);
    expect(mockStorage.getItem(PERSONAL_STORAGE_KEY)).toBeNull();
    expect(mockStorage.getItem(DEMO_STORAGE_KEY)).toBeNull();
  });

  it('15. regression: skipped-symptom Metformin interview preserves Twice daily vs Once daily separately and never leaks unrelated demo timeline/symptom data', async () => {
    const nodeFontLoader = async (fileName: string): Promise<Uint8Array> => {
      const fullPath = path.resolve(process.cwd(), 'public', 'fonts', fileName);
      return new Uint8Array(fs.readFileSync(fullPath));
    };

    const demo = buildFictionalDemoState('en-IN', 'patient');
    const statement = 'I take Metformin 500 mg two times per day.';
    const parsedMed = parseMedicineUtterance(statement);
    expect(parsedMed.medicineName).toBe('Metformin');
    expect(parsedMed.strength).toBe('500 mg');
    expect(parsedMed.frequency).toBe('Twice daily');

    const parsedStartDate = parseDateFromUtterance('1 August 2026');
    expect(parsedStartDate).toBe('2026-08-01');
    expect(doesAnswerIndicateMedicineChange('1 August 2026')).toBe(false);
    expect(isSkippedOrUnknownResponse('(Skipped — marked as unknown / not provided)')).toBe(true);

    const metforminRecord = demo.medicines.find((m) => m.id === 'demo_med_metformin')!;
    expect(metforminRecord.prescriptionInstructions.frequency).toBe('Once daily');

    const interviewReport: SymptomReport = {
      id: 'rep_metformin_skipped_test',
      caseId: demo.caseId,
      reportSource: 'voice-interview',
      patientDisplayName: demo.patientName,
      suspectedMedicineId: metforminRecord.id,
      suspectedMedicineName: 'Metformin 500 mg',
      patientOriginalStatement: statement,
      patientReportedFrequency: parsedMed.frequency ?? undefined,
      patientReportedFrequencyVerified: false,
      savedPrescriptionSchedule: metforminRecord.prescriptionInstructions.frequency,
      medicineStartDate: parsedStartDate!,
      medicineRestartDate: '',
      doseOrFormulationChanges: '',
      symptoms: [],
      symptomsSkipped: true,
      reportedInterviewSymptoms: [],
      onsetDateTime: '',
      onsetSkipped: true,
      duration: '',
      durationSkipped: true,
      frequency: '',
      patientDescribedSeverity: 'Not specified',
      severityDescription: '',
      severitySkipped: true,
      otherMedicines: [],
      otherMedicinesSkipped: true,
      relevantComments: '',
      unknowns: [
        'Symptoms: Unknown / Not provided',
        'Symptom onset: Unknown / Not provided',
        'Symptom duration: Unknown / Not provided',
        'Other concomitant medicines: Unknown / Not provided (question skipped in interview)',
      ],
      status: 'draft',
      createdAt: '2026-11-30T06:00:00.000Z',
      updatedAt: '2026-11-30T06:00:00.000Z',
    };

    const mergedTimeline = buildTimelineFromRecords(
      demo.medicines,
      [interviewReport, ...demo.reports],
      demo.timelineEvents
    );

    // Ensure demo medicine change does NOT synthesize today's updatedAt date (e.g. Nov 30)
    const telmaChange = mergedTimeline.find((e) => e.id === 'tl_med_change_demo_med_telma_am');
    expect(telmaChange?.date).toBe('2026-11-22');

    const { validation, pdf, bodyText } = await generateValidatedReportPdf({
      report: interviewReport,
      medicines: demo.medicines,
      timeline: mergedTimeline,
      activeCaseId: demo.caseId,
      privacyOptions: { includePatientIdentifier: false },
      recipientType: 'doctor',
      fontLoader: nodeFontLoader,
    });

    expect(validation.valid).toBe(true);
    expect(new TextDecoder('ascii').decode(pdf.bytes.slice(0, 8))).toContain('%PDF-');

    // Required acceptance criteria assertions
    expect(bodyText).toContain('Registered medicine record: Metformin Hydrochloride (ID: demo_med_metformin)');
    expect(bodyText).toContain('Symptoms: Unknown / Not provided');
    expect(bodyText).toContain('Symptom onset: Unknown / Not provided');
    expect(bodyText).toContain('Duration: Unknown / Not provided');
    expect(bodyText).toContain('Severity: Not specified');
    expect(bodyText).toContain('Patient-reported frequency: Twice daily (patient-reported, unverified)');
    expect(bodyText).toContain('Saved prescription schedule: Once daily (With dinner)');
    expect(bodyText).toContain('I take Metformin 500 mg two times per day.');
    expect(bodyText).toContain('Start date: 2026-08-01');

    // Unrelated demo data and leaked events MUST NOT appear
    for (const forbidden of [
      'Ankle swelling',
      'dizziness',
      '2026-11-24',
      '4 days',
      'footwear',
      '2026-11-25',
      'Telmisartan',
      'Telma-AM',
      '2026-11-30',
      'Amlodipine',
      'Atorvastatin',
      'Ramesh Kulkarni',
    ]) {
      expect(bodyText).not.toContain(forbidden);
    }

    // Caregiver summary and PvPI draft also respect skipped fields and separate schedules
    const caregiverText = buildCaregiverSummaryText(
      interviewReport,
      'en-IN',
      { includePatientIdentifier: false },
      metforminRecord
    );
    expect(caregiverText).toContain('Reported symptoms: Unknown / Not provided');
    expect(caregiverText).toContain('Patient-reported frequency: Twice daily (patient-reported, unverified)');
    expect(caregiverText).toContain('Saved prescription schedule: Once daily (With dinner)');
    expect(caregiverText).not.toContain('Ankle swelling');

    const pvpi = buildPvpiDraft(
      interviewReport,
      { includePatientIdentifier: false },
      metforminRecord
    );
    expect(pvpi.fields.reactionDescription).toContain('Unknown / Not provided');
    expect(pvpi.fields.reactionOnset).toBe('Unknown / Not provided');
    expect(pvpi.fields.savedPrescriptionSchedule).toBe('Once daily (With dinner)');
    expect(pvpi.fields.patientReportedFrequency).toContain('Twice daily (patient-reported, unverified)');

    // Suspected medicine MUST be excluded from Other Concomitant Medicines even if present in raw array
    const filteredOthers = filterOutSuspectedMedicine(
      ['Metformin Hydrochloride 500 mg', 'Metformin 500 mg', 'Atorvastatin Calcium 10 mg'],
      interviewReport,
      metforminRecord
    );
    expect(filteredOthers).toEqual(['Atorvastatin Calcium 10 mg']);
  });

  it('16. blocks export on unsupported symptoms or conflicting case records while preserving explicitly linked historical events for their own report', async () => {
    const demo = buildFictionalDemoState('en-IN', 'patient');
    const metforminRecord = demo.medicines.find((m) => m.id === 'demo_med_metformin')!;

    // Case A: Unsupported symptom when interview marked symptoms skipped
    const tamperedSkippedReport: SymptomReport = {
      id: 'rep_tampered_1',
      caseId: DEMO_CASE_ID,
      reportSource: 'voice-interview',
      patientDisplayName: demo.patientName,
      suspectedMedicineId: metforminRecord.id,
      suspectedMedicineName: 'Metformin 500 mg',
      medicineStartDate: '2026-08-01',
      medicineRestartDate: '',
      doseOrFormulationChanges: '',
      symptoms: ['Ankle swelling'],
      symptomsSkipped: true,
      reportedInterviewSymptoms: [],
      onsetDateTime: '',
      duration: '',
      frequency: '',
      patientDescribedSeverity: 'Not specified',
      severityDescription: '',
      otherMedicines: [],
      relevantComments: '',
      unknowns: [],
      status: 'draft',
      createdAt: '2026-11-30T06:00:00.000Z',
      updatedAt: '2026-11-30T06:00:00.000Z',
    };

    const unsupportedValidation = validateAdrReportForExport(
      tamperedSkippedReport,
      demo.medicines,
      demo.timelineEvents,
      { activeCaseId: DEMO_CASE_ID }
    );
    expect(unsupportedValidation.valid).toBe(false);
    expect(unsupportedValidation.issues.some((i) => i.code === 'unsupported-symptom')).toBe(true);
    await expect(
      generateValidatedReportPdf({
        report: tamperedSkippedReport,
        medicines: demo.medicines,
        timeline: demo.timelineEvents,
        activeCaseId: DEMO_CASE_ID,
      })
    ).rejects.toThrow(/ADR report export blocked/i);

    // Case B: Conflicting case / conflicting suspected medicine record
    const conflictingReport: SymptomReport = {
      ...tamperedSkippedReport,
      caseId: 'personal_local_v1',
      symptoms: [],
      symptomsSkipped: true,
      suspectedMedicineId: 'demo_med_telma_am',
      suspectedMedicineName: 'Metformin 500 mg',
    };
    const conflictValidation = validateAdrReportForExport(
      conflictingReport,
      demo.medicines,
      demo.timelineEvents,
      { activeCaseId: DEMO_CASE_ID }
    );
    expect(conflictValidation.valid).toBe(false);
    expect(conflictValidation.issues.some((i) => i.code === 'case-mismatch')).toBe(true);
    expect(conflictValidation.issues.some((i) => i.code === 'conflicting-medicine-record')).toBe(
      true
    );

    // Case C: Strict timeline scope check blocks unlinked or cross-report timeline injection
    const cleanMetforminReport: SymptomReport = {
      ...tamperedSkippedReport,
      symptoms: [],
      reportedInterviewSymptoms: [],
    };
    const strictLeakValidation = validateAdrReportForExport(
      cleanMetforminReport,
      demo.medicines,
      demo.timelineEvents,
      { activeCaseId: DEMO_CASE_ID, enforceStrictTimelineScope: true }
    );
    expect(strictLeakValidation.valid).toBe(false);
    expect(strictLeakValidation.issues.some((i) => i.code === 'unlinked-timeline-event')).toBe(true);

    // Case D: Legitimate linked historical events ARE preserved for demo_rep_1 when demo_rep_1 is selected
    const demoMergedTimeline = buildTimelineFromRecords(
      demo.medicines,
      demo.reports,
      demo.timelineEvents
    );
    const demoRep1 = demo.reports[0];
    const scopedForDemoRep1 = scopeTimelineForReport(
      demoRep1,
      demo.medicines,
      demoMergedTimeline,
      DEMO_CASE_ID
    );
    expect(scopedForDemoRep1.some((e) => e.id === 'demo_tl_note_1')).toBe(true);
    expect(scopedForDemoRep1.some((e) => e.id === 'tl_rep_onset_demo_rep_1')).toBe(true);
    expect(scopedForDemoRep1.some((e) => e.id === 'tl_med_start_demo_med_metformin')).toBe(false);

    const demoBrief = buildDoctorBriefText(
      demoRep1,
      demo.medicines,
      scopedForDemoRep1,
      { includePatientIdentifier: false },
      DEMO_CASE_ID
    );
    expect(demoBrief).toContain('Checked footwear tightness in evening');
    expect(demoBrief).toContain('Ankle swelling');
  });

  it('17. regression: stable-ID medicine linking handles matched, missing/ambiguous links, conflicting schedules, and skipped answers cleanly', () => {
    const demo = buildFictionalDemoState('en-IN', 'patient');
    const statement = 'I take Metformin 500 mg two times per day.';

    // 1. Successful stable-ID record linking (even via brand alias) & independent frequencies
    const exactMatch = resolveUniqueRegisteredMedicineMatch(statement, demo.medicines, demo.caseId);
    expect(exactMatch.status).toBe('matched');
    expect(exactMatch.medicineId).toBe('demo_med_metformin');
    expect(exactMatch.savedPrescriptionSchedule).toBe('Once daily (With dinner)');

    const aliasMatch = resolveUniqueRegisteredMedicineMatch(
      'I take Glycomet 500 twice daily',
      demo.medicines,
      demo.caseId
    );
    expect(aliasMatch.status).toBe('matched');
    expect(aliasMatch.medicineId).toBe('demo_med_metformin');

    // Backfill patient-reported frequency from patientOriginalStatement without overwriting saved schedule
    const statementOnlyReport: SymptomReport = {
      id: 'rep_met_link_check',
      caseId: demo.caseId,
      reportSource: 'voice-interview',
      patientDisplayName: demo.patientName,
      suspectedMedicineId: exactMatch.medicineId,
      suspectedMedicineName: 'Metformin 500 mg',
      patientOriginalStatement: statement,
      savedPrescriptionSchedule: exactMatch.savedPrescriptionSchedule,
      medicineStartDate: '2026-08-01',
      medicineRestartDate: '',
      doseOrFormulationChanges: '',
      symptoms: [],
      symptomsSkipped: true,
      reportedInterviewSymptoms: [],
      onsetDateTime: '',
      onsetSkipped: true,
      duration: '',
      durationSkipped: true,
      frequency: '',
      patientDescribedSeverity: 'Not specified',
      severityDescription: '',
      severitySkipped: true,
      otherMedicines: [],
      otherMedicinesSkipped: true,
      relevantComments: '',
      unknowns: [],
      status: 'draft',
      createdAt: '2026-11-30T06:00:00.000Z',
      updatedAt: '2026-11-30T06:00:00.000Z',
    };
    const linkedBrief = buildDoctorBriefText(
      statementOnlyReport,
      demo.medicines,
      [],
      { includePatientIdentifier: false },
      demo.caseId
    );
    expect(linkedBrief).toContain('Registered medicine record: Metformin Hydrochloride (ID: demo_med_metformin)');
    expect(linkedBrief).toContain('Saved prescription schedule: Once daily (With dinner)');
    expect(linkedBrief).toContain('Patient-reported frequency: Twice daily (patient-reported, unverified)');
    expect(linkedBrief).toContain('Symptoms: Unknown / Not provided');
    expect(linkedBrief).toContain('Symptom onset: Unknown / Not provided');
    expect(linkedBrief).toContain('Duration: Unknown / Not provided');
    expect(linkedBrief).toContain('Severity: Not specified');

    // Legitimate discrepancy between patient-reported and saved schedule passes validation
    expect(
      validateAdrReportForExport(statementOnlyReport, demo.medicines, [], {
        activeCaseId: demo.caseId,
      }).valid
    ).toBe(true);

    // 2. Missing & ambiguous links retain "Not linked" and explicit "Unavailable" notices
    const strengthMismatch = resolveUniqueRegisteredMedicineMatch(
      'I take Metformin 850 mg twice daily',
      demo.medicines,
      demo.caseId
    );
    expect(strengthMismatch.status).toBe('not-found');
    expect(strengthMismatch.medicineId).toBeNull();

    const duplicateMetformin = makeMedicine({
      ...demo.medicines.find((m) => m.id === 'demo_med_metformin')!,
      id: 'demo_med_metformin_dup',
      caseId: demo.caseId,
    });
    const ambiguousMatch = resolveUniqueRegisteredMedicineMatch(
      statement,
      [...demo.medicines, duplicateMetformin],
      demo.caseId
    );
    expect(ambiguousMatch.status).toBe('ambiguous');
    expect(ambiguousMatch.medicineId).toBeNull();
    expect(ambiguousMatch.candidateIds).toEqual(['demo_med_metformin', 'demo_med_metformin_dup']);

    const unlinkedNoFreqReport: SymptomReport = {
      ...statementOnlyReport,
      id: 'rep_unlinked_nofreq',
      suspectedMedicineId: null,
      suspectedMedicineName: 'Unknown Pill 10 mg',
      patientOriginalStatement: 'I started Unknown Pill 10 mg',
      patientReportedFrequency: undefined,
      savedPrescriptionSchedule: undefined,
    };
    const unlinkedBrief = buildDoctorBriefText(
      unlinkedNoFreqReport,
      demo.medicines,
      [],
      { includePatientIdentifier: false },
      demo.caseId
    );
    expect(unlinkedBrief).toContain('Registered medicine record: Not linked to a registered entry.');
    expect(unlinkedBrief).toContain('Saved prescription schedule: Unavailable (no linked medicine record)');
    expect(unlinkedBrief).toContain('Patient-reported frequency: Unavailable / Not provided');
    expect(formatSavedPrescriptionSchedule(null)).toBe('Unavailable (no linked medicine record)');

    // 3. Conflicting schedules are blocked by validation
    const conflictingScheduleReport: SymptomReport = {
      ...statementOnlyReport,
      savedPrescriptionSchedule: 'Twice daily',
    };
    const conflictingScheduleValidation = validateAdrReportForExport(
      conflictingScheduleReport,
      demo.medicines,
      [],
      { activeCaseId: demo.caseId }
    );
    expect(conflictingScheduleValidation.valid).toBe(false);
    expect(
      conflictingScheduleValidation.issues.some((i) => i.code === 'conflicting-medicine-record')
    ).toBe(true);

    const missingIdReport: SymptomReport = {
      ...statementOnlyReport,
      suspectedMedicineId: 'demo_med_nonexistent',
      savedPrescriptionSchedule: undefined,
    };
    const missingIdValidation = validateAdrReportForExport(
      missingIdReport,
      demo.medicines,
      [],
      { activeCaseId: demo.caseId }
    );
    expect(missingIdValidation.valid).toBe(false);
    expect(missingIdValidation.issues.some((i) => i.code === 'conflicting-medicine-record')).toBe(
      true
    );

    const fabricatedScheduleUnlinked: SymptomReport = {
      ...unlinkedNoFreqReport,
      savedPrescriptionSchedule: 'Once daily (With dinner)',
    };
    const fabricatedScheduleValidation = validateAdrReportForExport(
      fabricatedScheduleUnlinked,
      demo.medicines,
      [],
      { activeCaseId: demo.caseId }
    );
    expect(fabricatedScheduleValidation.valid).toBe(false);
    expect(
      fabricatedScheduleValidation.issues.some((i) => i.code === 'conflicting-medicine-record')
    ).toBe(true);
  });
});
