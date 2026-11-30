import {
  CollisionOverlap,
  DoseGuardFinding,
  OverlapResolutionStatus,
  RegisteredMedicine,
} from '../types/sunocare';
import { detectIngredientCollisions } from './collisionGuard';

const PRN_FREQUENCY_PATTERNS = [
  /\bas needed\b/i,
  /\bprn\b/i,
  /\bsos\b/i,
  /\bwhen required\b/i,
  /\bwhen needed\b/i,
  /\bwhenever needed\b/i,
  /ज़रूरत पड़ने पर/i,
  /जरूरत पड़ने पर/i,
  /ಅಗತ್ಯವಿದ್ದಾಗ/i,
];

const AMBIGUOUS_FREQUENCY_PATTERNS = [
  /\bunknown\b/i,
  /\bnot sure\b/i,
  /\bunsure\b/i,
  /\bsometimes\b/i,
  /\bwhenever\b/i,
  /\bunclear\b/i,
  /पता नहीं/i,
  /गೊತ್ತಿಲ್ಲ/i,
  /ಗೊತ್ತಿಲ್ಲ/i,
];

export function isPrnInstruction(frequencyText: string): boolean {
  const trimmed = frequencyText.trim();
  if (!trimmed) return false;
  return PRN_FREQUENCY_PATTERNS.some((p) => p.test(trimmed));
}

function extractFrequencyCount(text: string): number | null {
  const t = text.toLowerCase().trim();
  if (!t) return null;
  if (/\b(4\s*times|four times|qid|1-1-1-1)\b/.test(t)) return 4;
  if (/\b(thrice|3\s*times|three times|tds|tid|1-1-1)\b/.test(t)) return 3;
  if (/\b(twice|2\s*times|two times|bd|bid|1-0-1|morning and night|morning and evening)\b/.test(t)) return 2;
  if (/\b(once|1\s*time|one time|od|daily|every morning|every night|once a day|1-0-0|0-0-1|0-1-0)\b/.test(t)) return 1;
  return null;
}

function extractStrengthValue(text: string): string | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml)/i);
  if (!match) return null;
  return `${match[1]} ${match[2].toLowerCase()}`;
}

export function detectInstructionContradiction(med: RegisteredMedicine): string | null {
  const entered = med.patientEnteredInstructions.trim();
  const prescribedFreq = med.prescriptionInstructions.frequency.trim();
  const prescribedAmt = med.prescriptionInstructions.amountPerAdministration.trim();

  if (!entered || (!prescribedFreq && !prescribedAmt)) {
    return null;
  }

  // PRN saved vs fixed regular schedule entered by patient
  if (isPrnInstruction(prescribedFreq) && extractFrequencyCount(entered) !== null) {
    return `Patient-entered instructions mention a fixed schedule ("${entered}"), while the saved prescription specifies as-needed / PRN ("${prescribedFreq}"). Please review with your prescriber or pharmacist.`;
  }

  const enteredFreqCount = extractFrequencyCount(entered);
  const prescribedFreqCount = extractFrequencyCount(prescribedFreq);

  if (
    enteredFreqCount !== null &&
    prescribedFreqCount !== null &&
    enteredFreqCount !== prescribedFreqCount
  ) {
    return `Patient-entered instructions mention taking it ${enteredFreqCount} time(s) per day, while the saved prescription notes "${prescribedFreq}". Please review with your prescriber or pharmacist.`;
  }

  const enteredStrength = extractStrengthValue(entered);
  const savedStrength = extractStrengthValue(med.strength);
  if (enteredStrength && savedStrength && enteredStrength !== savedStrength) {
    return `Patient-entered instructions mention "${enteredStrength}", which differs from the saved strength "${med.strength}".`;
  }

  if (
    prescribedAmt &&
    /\b(half|1\/2|two|2 tablets|2 tabs)\b/i.test(entered) &&
    !/\b(half|1\/2|two|2 tablets|2 tabs)\b/i.test(prescribedAmt)
  ) {
    return `Patient-entered amount ("${entered}") differs from the saved prescription amount ("${prescribedAmt}").`;
  }

  return null;
}

export function runDoseGuard(
  medicines: RegisteredMedicine[],
  overlapResolutions: Record<string, OverlapResolutionStatus> = {}
): { findings: DoseGuardFinding[]; collisions: CollisionOverlap[] } {
  const findings: DoseGuardFinding[] = [];
  const collisions = detectIngredientCollisions(medicines, overlapResolutions);

  for (const col of collisions) {
    findings.push({
      id: `finding_col_${col.id}`,
      type: col.viaCombination ? 'combination-duplicate-ingredient' : 'duplicate-ingredient',
      severity: 'caution',
      title: col.viaCombination
        ? `Possible duplicate ingredient via combination medicine: ${col.ingredientName}`
        : `Possible duplicate active ingredient: ${col.ingredientName}`,
      description: `${col.explanation} ${col.promptMessage}`,
      affectedMedicineIds: [col.medicineAId, col.medicineBId],
      affectedMedicineNames: [col.medicineAName, col.medicineBName],
      overlapId: col.id,
    });
  }

  for (const med of medicines) {
    if (
      med.identityStatus === 'patient-entered' ||
      med.identityStatus === 'unverified-alias' ||
      med.identityStatus === 'unknown'
    ) {
      const title =
        med.identityStatus === 'unverified-alias'
          ? `Unverified commercial or phonetic alias: ${med.displayName}`
          : med.identityStatus === 'unknown'
          ? `Unknown medicine identity: ${med.displayName}`
          : `Patient-entered medicine identity: ${med.displayName}`;

      const description =
        med.identityStatus === 'unverified-alias'
          ? `This entry matched via an unverified commercial or phonetic alias${
              med.matchedAlias ? ` ("${med.matchedAlias}")` : ''
            } rather than an authoritative brand-to-ingredient source. Confirm the active ingredient printed on your strip or ask a pharmacist.`
          : med.identityStatus === 'unknown'
          ? 'This medicine could not be matched to a known catalogue identity. Do not assume its active ingredients; ask a pharmacist or doctor to confirm the physical strip.'
          : 'This medicine was entered manually without a catalogue match. Check the strip label or ask a pharmacist to confirm the exact active ingredient and strength.';

      findings.push({
        id: `finding_identity_${med.id}`,
        type: 'ambiguous-information',
        severity: 'review',
        title,
        description,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }

    if (!med.strength.trim() || /unknown|not specified/i.test(med.strength)) {
      findings.push({
        id: `finding_strength_${med.id}`,
        type: 'missing-information',
        severity: 'review',
        title: `Missing medicine strength for ${med.displayName}`,
        description:
          'Medicine strength (for example, 5 mg or 500 mg) is not recorded. Adding the exact strength printed on your strip or prescription helps avoid confusion.',
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }

    const amount = med.prescriptionInstructions.amountPerAdministration.trim();
    if (!amount || /unknown|not specified/i.test(amount)) {
      findings.push({
        id: `finding_amount_${med.id}`,
        type: 'missing-information',
        severity: 'review',
        title: 'Prescription amount not recorded',
        description: `The prescribed amount per dose (for example, 1 tablet or 5 mL) is not recorded for ${med.displayName}. Check your prescription slip or ask a pharmacist to confirm.`,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }

    const freq = med.prescriptionInstructions.frequency.trim();
    if (!freq) {
      findings.push({
        id: `finding_freq_missing_${med.id}`,
        type: 'missing-information',
        severity: 'review',
        title: `Missing schedule frequency for ${med.displayName}`,
        description:
          'No prescribed frequency (for example, once daily or as needed / PRN) is recorded yet. Confirm the schedule written on your prescription.',
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    } else if (isPrnInstruction(freq)) {
      findings.push({
        id: `finding_freq_prn_${med.id}`,
        type: 'as-needed-recorded',
        severity: 'info',
        title: `As-needed (PRN) instruction recorded for ${med.displayName}`,
        description: `Schedule recorded as "${freq}". Follow the symptom trigger and maximum daily limit written on your prescription; ask your pharmacist if those limits are unclear.`,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    } else if (AMBIGUOUS_FREQUENCY_PATTERNS.some((p) => p.test(freq))) {
      findings.push({
        id: `finding_freq_ambig_${med.id}`,
        type: 'ambiguous-information',
        severity: 'review',
        title: `Unclear schedule frequency for ${med.displayName}`,
        description: `The recorded schedule ("${freq}") is unclear. Confirm the exact timing and frequency written on your prescription.`,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }

    const route = med.prescriptionInstructions.route.trim();
    if (!route || /unknown|not specified/i.test(route)) {
      findings.push({
        id: `finding_route_${med.id}`,
        type: 'missing-information',
        severity: 'review',
        title: `Missing administration route for ${med.displayName}`,
        description: `The administration route (for example, Oral or Topical) is not recorded for ${med.displayName}. Confirm the route on your strip or prescription.`,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }

    const contradiction = detectInstructionContradiction(med);
    if (contradiction) {
      findings.push({
        id: `finding_contradict_${med.id}`,
        type: 'instruction-mismatch',
        severity: 'caution',
        title: `Instruction mismatch for ${med.displayName}`,
        description: contradiction,
        affectedMedicineIds: [med.id],
        affectedMedicineNames: [med.displayName],
      });
    }
  }

  return { findings, collisions };
}
