import {
  RegisteredMedicine,
  SymptomReport,
  TimelineEvent,
  TimelineOverlapGroup,
} from '../types/sunocare';

function parseDateSafe(dateStr: string): number {
  if (!dateStr) return 0;
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function normalizeDateDay(dateStr: string): string {
  if (!dateStr) return '';
  const match = dateStr.match(/(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr.trim();
  return parsed.toISOString().slice(0, 10);
}

export function buildTimelineFromRecords(
  medicines: RegisteredMedicine[],
  reports: SymptomReport[],
  manualEvents: TimelineEvent[] = []
): TimelineEvent[] {
  const derived: TimelineEvent[] = [];

  for (const med of medicines) {
    if (med.startDate) {
      derived.push({
        id: `tl_med_start_${med.id}`,
        caseId: med.caseId,
        date: normalizeDateDay(med.startDate),
        type: 'medicine-start',
        sourceKind: 'medicine-record',
        title: `Started ${med.displayName}${med.strength ? ` (${med.strength})` : ''}`,
        details: med.prescriptionInstructions.frequency
          ? `Recorded schedule: ${med.prescriptionInstructions.frequency}${
              med.prescriptionInstructions.timing ? ` · ${med.prescriptionInstructions.timing}` : ''
            }`
          : 'Medicine start date recorded by patient/caregiver.',
        relatedMedicineId: med.id,
        editable: false,
      });
    }

    if (med.restartDate) {
      derived.push({
        id: `tl_med_restart_${med.id}`,
        caseId: med.caseId,
        date: normalizeDateDay(med.restartDate),
        type: 'medicine-change',
        sourceKind: 'medicine-record',
        title: `Restarted ${med.displayName}`,
        details: med.doseOrFormulationChanges || 'Medicine restart recorded.',
        relatedMedicineId: med.id,
        editable: false,
      });
    } else if (med.doseOrFormulationChanges) {
      derived.push({
        id: `tl_med_change_${med.id}`,
        caseId: med.caseId,
        date: normalizeDateDay(
          med.changeDate || med.prescriptionInstructions.lastConfirmedDate || med.startDate || ''
        ),
        type: 'medicine-change',
        sourceKind: 'medicine-record',
        title: `Change noted for ${med.displayName}`,
        details: med.doseOrFormulationChanges,
        relatedMedicineId: med.id,
        editable: false,
      });
    }
  }

  for (const report of reports) {
    if (report.onsetDateTime && !report.onsetSkipped) {
      derived.push({
        id: `tl_rep_onset_${report.id}`,
        caseId: report.caseId,
        date: normalizeDateDay(report.onsetDateTime),
        type: 'symptom-onset',
        sourceKind: 'patient-reported',
        title: `Patient-reported symptom: ${report.symptoms.join(', ') || 'Symptom noticed'}`,
        details: `Onset: ${report.onsetDateTime}${
          report.duration ? ` · Duration: ${report.duration}` : ''
        }${
          report.patientDescribedSeverity !== 'Not specified'
            ? ` · Patient-described severity: ${report.patientDescribedSeverity}`
            : ''
        }`,
        relatedReportId: report.id,
        relatedMedicineId: report.suspectedMedicineId ?? undefined,
        editable: false,
      });
    }
  }

  const combined = [...derived, ...manualEvents];
  return combined.sort((a, b) => parseDateSafe(a.date) - parseDateSafe(b.date));
}

export function detectTemporalOverlaps(events: TimelineEvent[]): TimelineOverlapGroup[] {
  const groups: TimelineOverlapGroup[] = [];
  const validEvents = events.filter((e) => parseDateSafe(e.date) > 0);

  const visitedPairs = new Set<string>();
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < validEvents.length; i++) {
    const a = validEvents[i];
    const cluster: TimelineEvent[] = [a];

    for (let j = i + 1; j < validEvents.length; j++) {
      const b = validEvents[j];
      const diff = Math.abs(parseDateSafe(b.date) - parseDateSafe(a.date));
      if (diff <= SEVEN_DAYS_MS && a.type !== b.type) {
        cluster.push(b);
      }
    }

    const hasSymptom = cluster.some((e) => e.type === 'symptom-onset');
    const hasMedicine = cluster.some((e) => e.type === 'medicine-start' || e.type === 'medicine-change');

    if (cluster.length >= 2 && hasSymptom && hasMedicine) {
      const signature = cluster
        .map((c) => c.id)
        .sort()
        .join('|');
      if (!visitedPairs.has(signature)) {
        visitedPairs.add(signature);
        groups.push({
          id: `overlap_${groups.length + 1}`,
          dateLabel: `${cluster[0].date} – ${cluster[cluster.length - 1].date}`,
          events: cluster,
          neutralNote:
            'These events occurred around the same time. Temporal overlap alone does not confirm that a medicine caused a symptom.',
        });
      }
    }
  }

  return groups;
}
