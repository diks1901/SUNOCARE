import { resolveCanonicalIngredientsFromText } from '../data/medicineCatalogue';
import { RegisteredMedicine } from '../types/sunocare';
import { parseMedicineUtterance } from './voiceParser';

export interface MedicineLinkResolution {
  status: 'matched' | 'ambiguous' | 'not-found';
  medicine: RegisteredMedicine | null;
  medicineId: string | null;
  candidateIds: string[];
  savedPrescriptionSchedule: string;
}

function normalizeStrengthToken(strength: string | null | undefined): string {
  if (!strength) return '';
  return strength.toLowerCase().replace(/\s+/g, '').trim();
}

function normalizeNameToken(name: string | null | undefined): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function sameIngredientSet(a: string[], b: string[]): boolean {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
}

export function formatSavedPrescriptionSchedule(
  med: RegisteredMedicine | null | undefined
): string {
  if (!med) return 'Unavailable (no linked medicine record)';
  const freq = med.prescriptionInstructions.frequency?.trim();
  const timing = med.prescriptionInstructions.timing?.trim();
  if (!freq) return 'Unavailable (not recorded on linked medicine record)';
  return timing ? `${freq} (${timing})` : freq;
}

export function isScheduleMatchingRegisteredRecord(
  scheduleText: string,
  med: RegisteredMedicine
): boolean {
  const normalized = scheduleText.trim().toLowerCase();
  if (!normalized) return true;
  const freq = med.prescriptionInstructions.frequency?.trim().toLowerCase() ?? '';
  const formatted = formatSavedPrescriptionSchedule(med).toLowerCase();
  if (!freq) return false;
  return normalized === freq || normalized === formatted;
}

/**
 * Resolves a unique registered medicine record for an interview statement or medicine query.
 * - Prefers active case records when activeCaseId is provided.
 * - Matches by catalogue ID, canonical ingredient set, or normalized medicine name + strength.
 * - Returns 'ambiguous' (and null ID) if multiple distinct records match equally so nothing is invented.
 */
export function resolveUniqueRegisteredMedicineMatch(
  inputText: string,
  medicines: RegisteredMedicine[],
  activeCaseId?: string
): MedicineLinkResolution {
  const scopedMedicines = activeCaseId
    ? medicines.filter((m) => !m.caseId || m.caseId === activeCaseId)
    : medicines;

  if (scopedMedicines.length === 0 || !inputText.trim()) {
    return {
      status: 'not-found',
      medicine: null,
      medicineId: null,
      candidateIds: [],
      savedPrescriptionSchedule: '',
    };
  }

  const parsed = parseMedicineUtterance(inputText);
  const canonicalIngredients = resolveCanonicalIngredientsFromText(inputText);
  const canonicalIds = canonicalIngredients.map((i) => i.id);
  const spokenStrength = normalizeStrengthToken(parsed.strength);
  const parsedNameNorm = normalizeNameToken(parsed.medicineName);
  const rawInputNorm = normalizeNameToken(inputText);

  const matchesIdentity = (m: RegisteredMedicine): boolean => {
    if (parsed.matchedCatalogue && m.catalogueId === parsed.matchedCatalogue.id) {
      return true;
    }
    if (canonicalIds.length > 0 && sameIngredientSet(canonicalIds, m.activeIngredientIds)) {
      return true;
    }
    const medGeneric = normalizeNameToken(m.genericName);
    const medDisplay = normalizeNameToken(m.displayName);
    if (parsedNameNorm) {
      if (!m.isCombination && medGeneric && medGeneric === parsedNameNorm) return true;
      if (medDisplay && (medDisplay === parsedNameNorm || medDisplay.startsWith(`${parsedNameNorm} `))) {
        return true;
      }
    }
    if (rawInputNorm && medDisplay && medDisplay === rawInputNorm) {
      return true;
    }
    return false;
  };

  const identityMatches = scopedMedicines.filter(matchesIdentity);
  if (identityMatches.length === 0) {
    return {
      status: 'not-found',
      medicine: null,
      medicineId: null,
      candidateIds: [],
      savedPrescriptionSchedule: '',
    };
  }

  // Tier 1: Patient specified a strength -> require exact strength match (do not guess a different strength)
  if (spokenStrength) {
    const strengthMatches = identityMatches.filter(
      (m) => normalizeStrengthToken(m.strength) === spokenStrength
    );
    if (strengthMatches.length === 1) {
      const med = strengthMatches[0];
      return {
        status: 'matched',
        medicine: med,
        medicineId: med.id,
        candidateIds: [med.id],
        savedPrescriptionSchedule: formatSavedPrescriptionSchedule(med),
      };
    }
    if (strengthMatches.length > 1) {
      return {
        status: 'ambiguous',
        medicine: null,
        medicineId: null,
        candidateIds: strengthMatches.map((m) => m.id),
        savedPrescriptionSchedule: '',
      };
    }
    return {
      status: 'not-found',
      medicine: null,
      medicineId: null,
      candidateIds: [],
      savedPrescriptionSchedule: '',
    };
  }

  // Tier 2: No strength specified -> require a unique identity match
  if (identityMatches.length === 1) {
    const med = identityMatches[0];
    return {
      status: 'matched',
      medicine: med,
      medicineId: med.id,
      candidateIds: [med.id],
      savedPrescriptionSchedule: formatSavedPrescriptionSchedule(med),
    };
  }

  return {
    status: 'ambiguous',
    medicine: null,
    medicineId: null,
    candidateIds: identityMatches.map((m) => m.id),
    savedPrescriptionSchedule: '',
  };
}
