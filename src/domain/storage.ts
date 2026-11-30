import {
  RegisteredMedicine,
  SunocareRecordsState,
  SymptomReport,
  TimelineEvent,
} from '../types/sunocare';

export const PERSONAL_STORAGE_KEY = 'sunocare_personal_records_v1';
export const DEMO_STORAGE_KEY = 'sunocare_demo_records_v1';
export const PERSONAL_CASE_ID = 'personal_local_v1';

export function createEmptyState(isDemoMode = false): SunocareRecordsState {
  return {
    caseId: isDemoMode ? 'demo_ramesh_kulkarni_v1' : PERSONAL_CASE_ID,
    consent: {
      accepted: false,
      acceptedAt: null,
      role: 'patient',
      language: 'en-IN',
      readAloudEnabled: true,
    },
    patientName: '',
    medicines: [],
    reports: [],
    timelineEvents: [],
    overlapResolutions: {},
    isDemoMode,
  };
}

export function loadStateFromStorage(
  storage: Pick<Storage, 'getItem'> | null | undefined,
  key = PERSONAL_STORAGE_KEY
): SunocareRecordsState {
  if (!storage) return createEmptyState(key === DEMO_STORAGE_KEY);
  try {
    const raw = storage.getItem(key);
    if (!raw) return createEmptyState(key === DEMO_STORAGE_KEY);
    const parsed = JSON.parse(raw) as Partial<SunocareRecordsState>;
    const base = createEmptyState(key === DEMO_STORAGE_KEY);
    return {
      ...base,
      ...parsed,
      caseId: parsed.caseId ?? base.caseId,
      consent: {
        ...base.consent,
        ...(parsed.consent ?? {}),
      },
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      timelineEvents: Array.isArray(parsed.timelineEvents) ? parsed.timelineEvents : [],
      overlapResolutions: parsed.overlapResolutions ?? {},
      isDemoMode: key === DEMO_STORAGE_KEY ? true : Boolean(parsed.isDemoMode),
    };
  } catch {
    return createEmptyState(key === DEMO_STORAGE_KEY);
  }
}

export function saveStateToStorage(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  state: SunocareRecordsState,
  key?: string
): void {
  if (!storage) return;
  const targetKey = key ?? (state.isDemoMode ? DEMO_STORAGE_KEY : PERSONAL_STORAGE_KEY);
  storage.setItem(targetKey, JSON.stringify(state));
}

export function deleteMedicineRecord(
  state: SunocareRecordsState,
  medicineId: string
): SunocareRecordsState {
  const remainingMedicines = state.medicines.filter((m) => m.id !== medicineId);
  const cleanedResolutions = Object.fromEntries(
    Object.entries(state.overlapResolutions).filter(([key]) => !key.includes(medicineId))
  );
  const remainingEvents = state.timelineEvents.filter((ev) => ev.relatedMedicineId !== medicineId);

  return {
    ...state,
    medicines: remainingMedicines,
    overlapResolutions: cleanedResolutions,
    timelineEvents: remainingEvents,
  };
}

export function deleteSymptomReport(
  state: SunocareRecordsState,
  reportId: string
): SunocareRecordsState {
  return {
    ...state,
    reports: state.reports.filter((r) => r.id !== reportId),
    timelineEvents: state.timelineEvents.filter((ev) => ev.relatedReportId !== reportId),
  };
}

export function deleteTimelineEventRecord(
  state: SunocareRecordsState,
  eventId: string
): SunocareRecordsState {
  return {
    ...state,
    timelineEvents: state.timelineEvents.filter((ev) => ev.id !== eventId),
  };
}

export function clearAllRecords(
  storage: Pick<Storage, 'removeItem'> | null | undefined,
  includeDemo = true
): SunocareRecordsState {
  if (storage) {
    storage.removeItem(PERSONAL_STORAGE_KEY);
    if (includeDemo) {
      storage.removeItem(DEMO_STORAGE_KEY);
    }
  }
  return createEmptyState(false);
}

export function upsertMedicine(
  state: SunocareRecordsState,
  med: RegisteredMedicine
): SunocareRecordsState {
  const exists = state.medicines.some((m) => m.id === med.id);
  return {
    ...state,
    medicines: exists
      ? state.medicines.map((m) => (m.id === med.id ? med : m))
      : [med, ...state.medicines],
  };
}

export function upsertReport(
  state: SunocareRecordsState,
  report: SymptomReport
): SunocareRecordsState {
  const exists = state.reports.some((r) => r.id === report.id);
  return {
    ...state,
    reports: exists
      ? state.reports.map((r) => (r.id === report.id ? report : r))
      : [report, ...state.reports],
  };
}

export function upsertTimelineEvent(
  state: SunocareRecordsState,
  event: TimelineEvent
): SunocareRecordsState {
  const exists = state.timelineEvents.some((e) => e.id === event.id);
  return {
    ...state,
    timelineEvents: exists
      ? state.timelineEvents.map((e) => (e.id === event.id ? event : e))
      : [...state.timelineEvents, event],
  };
}
