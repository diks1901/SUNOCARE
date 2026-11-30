import { useEffect, useRef, useState } from 'react';
import { FileText, Download, CheckCircle2, Trash2, Plus, Share2, AlertTriangle } from 'lucide-react';
import {
  exportValidatedReportPdf,
  filterOutSuspectedMedicine,
  validateAdrReportForExport,
} from '../domain/careRelay';
import { checkEmergencySignals } from '../domain/emergencyDetector';
import { formatSavedPrescriptionSchedule } from '../domain/medicineLinking';
import {
  EmergencyCheckResult,
  RegisteredMedicine,
  SymptomReport,
  TimelineEvent,
} from '../types/sunocare';

interface AdrReportViewProps {
  caseId?: string;
  patientName: string;
  medicines: RegisteredMedicine[];
  reports: SymptomReport[];
  timelineEvents: TimelineEvent[];
  initialReportId?: string;
  onSaveReport: (report: SymptomReport) => void;
  onDeleteReport: (id: string) => void;
  onOpenCareRelay: (reportId: string) => void;
  onTriggerEmergencyAlert?: (result: EmergencyCheckResult) => void;
}

export function AdrReportView({
  caseId,
  patientName,
  medicines,
  reports,
  timelineEvents,
  initialReportId,
  onSaveReport,
  onDeleteReport,
  onOpenCareRelay,
  onTriggerEmergencyAlert,
}: AdrReportViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialReportId && reports.some((r) => r.id === initialReportId)
      ? initialReportId
      : reports[0]?.id ?? ''
  );
  const activeReport = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  const [formState, setFormState] = useState<SymptomReport | null>(activeReport);

  useEffect(() => {
    if (initialReportId && reports.some((r) => r.id === initialReportId)) {
      const target = reports.find((r) => r.id === initialReportId) ?? null;
      setSelectedId(initialReportId);
      setFormState(target);
    }
  }, [initialReportId, reports]);

  const selectReport = (rep: SymptomReport) => {
    setSelectedId(rep.id);
    setFormState(rep);
  };

  const handleCreateBlank = () => {
    const now = new Date().toISOString();
    const blank: SymptomReport = {
      id: `rep_${Date.now()}`,
      caseId,
      reportSource: 'manual-draft',
      patientDisplayName: patientName || 'Patient',
      ageGroup: '',
      suspectedMedicineId: null,
      suspectedMedicineName: '',
      patientOriginalStatement: undefined,
      patientReportedFrequency: undefined,
      patientReportedFrequencyVerified: undefined,
      savedPrescriptionSchedule: undefined,
      medicineStartDate: '',
      medicineRestartDate: '',
      doseOrFormulationChanges: '',
      symptoms: [],
      symptomsSkipped: false,
      reportedInterviewSymptoms: [],
      onsetDateTime: '',
      onsetSkipped: false,
      duration: '',
      durationSkipped: false,
      frequency: '',
      patientDescribedSeverity: 'Not specified',
      severityDescription: '',
      severitySkipped: false,
      otherMedicines: [],
      otherMedicinesSkipped: false,
      relevantComments: '',
      unknowns: [],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    onSaveReport(blank);
    setSelectedId(blank.id);
    setFormState(blank);
  };

  const current = formState && activeReport && formState.id === activeReport.id ? formState : activeReport;

  const currentSuspectedMed = current?.suspectedMedicineId
    ? medicines.find((m) => m.id === current.suspectedMedicineId)
    : undefined;

  const validation = current
    ? validateAdrReportForExport(current, medicines, timelineEvents, {
        activeCaseId: caseId,
      })
    : null;

  const handleSaveChanges = (statusOverride?: 'draft' | 'approved') => {
    if (!current) return;
    const sanitizedOthers = filterOutSuspectedMedicine(
      current.otherMedicines,
      current,
      currentSuspectedMed
    );
    const updated: SymptomReport = {
      ...current,
      otherMedicines: sanitizedOthers,
      status: statusOverride ?? current.status,
      updatedAt: new Date().toISOString(),
    };
    onSaveReport(updated);
    setFormState(updated);
  };

  const [pdfStatus, setPdfStatus] = useState('');
  const lastDraftAlertKeyRef = useRef('');

  const draftCombinedText = current
    ? [
        current.symptoms.join(', '),
        current.severityDescription,
        current.relevantComments,
      ]
        .filter(Boolean)
        .join('. ')
    : '';
  const draftEmergency = checkEmergencySignals(draftCombinedText);

  useEffect(() => {
    if (!current || (!draftEmergency.triggered && !draftEmergency.ambiguous)) {
      lastDraftAlertKeyRef.current = '';
      return;
    }
    const key = [
      current.id,
      ...draftEmergency.matchedPhrases,
      ...draftEmergency.ambiguousPhrases,
    ].join('|');
    if (key !== lastDraftAlertKeyRef.current) {
      lastDraftAlertKeyRef.current = key;
      onTriggerEmergencyAlert?.(draftEmergency);
    }
  }, [
    current?.id,
    draftEmergency.triggered,
    draftEmergency.ambiguous,
    draftEmergency.matchedPhrases.join('|'),
    draftEmergency.ambiguousPhrases.join('|'),
    onTriggerEmergencyAlert,
  ]);

  const handleDownloadPdf = async () => {
    if (!current) return;
    if (validation && !validation.valid) {
      setPdfStatus(
        `Export blocked by integrity validation: ${validation.issues.map((i) => i.message).join(' ')}`
      );
      return;
    }
    setPdfStatus('Generating PDF with embedded multilingual fonts...');
    try {
      const { pdf } = await exportValidatedReportPdf({
        report: current,
        medicines,
        timeline: timelineEvents,
        activeCaseId: caseId,
        privacyOptions: { includePatientIdentifier: false },
        recipientType: 'doctor',
        fileName: `sunocare-report-${current.id}.pdf`,
      });
      const warningNote =
        pdf.fontLoadWarnings.length > 0 ? ` (${pdf.fontLoadWarnings.join(' ')})` : '';
      setPdfStatus(`Downloaded sunocare-report-${current.id}.pdf locally (patient identifier omitted).${warningNote}`);
    } catch (err) {
      setPdfStatus(
        `PDF export blocked/failed (${err instanceof Error ? err.message : 'unknown error'}).`
      );
    }
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            ADR Report Builder
          </h1>
          <p className="mt-1 text-base text-slate-700">
            Review and edit every field before approving or sharing your report. This is a patient-prepared suspected ADR record, not a diagnosis or causality determination.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateBlank}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F5C5E] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap shrink-0"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>New Draft Report</span>
        </button>
      </section>

      {pdfStatus && (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-[#0F5C5E]" role="status">
          {pdfStatus}
        </p>
      )}

      {validation && !validation.valid && (
        <div
          className="rounded-xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-950"
          role="alert"
        >
          <p className="font-semibold">
            Report validation detected data integrity issues (export is blocked until resolved):
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {validation.issues.map((issue, idx) => (
              <li key={`${issue.code}-${idx}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {(draftEmergency.triggered || draftEmergency.ambiguous) && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-950"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {draftEmergency.triggered
                  ? `Urgent symptom phrase in report draft: ${draftEmergency.matchedPhrases.join(', ')}`
                  : `Uncertain urgent phrase in report draft: ${draftEmergency.ambiguousPhrases.join(', ')}`}
              </p>
              <p className="text-xs text-red-900">
                Keyword warning is not clinically validated triage. Call 112 immediately if someone needs urgent medical help.
              </p>
            </div>
          </div>
          <a
            href="tel:112"
            className="inline-flex min-h-[40px] items-center rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
          >
            Call 112 (Emergency)
          </a>
        </div>
      )}

      {reports.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No reports yet</h2>
          <p className="mt-1 text-base text-slate-600">
            Complete a Guided Voice Interview or click "New Draft Report" above to build an editable report.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-3 lg:col-span-4">
            <h2 className="text-sm font-semibold text-slate-700">Saved Reports ({reports.length})</h2>
            {reports.map((rep) => {
              const isSelected = current?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isSelected ? 'border-[#0F5C5E] bg-white' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectReport(rep)}
                    className="w-full text-left"
                  >
                    <p className="text-base font-semibold text-slate-900">
                      {rep.suspectedMedicineName || 'Untitled Report'}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {rep.symptoms.join(', ') || 'No symptoms listed'}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-slate-500">
                      Status: {rep.status === 'approved' ? 'Approved by patient' : 'Draft'} ·{' '}
                      <span className="font-mono-tabular">{rep.updatedAt.slice(0, 10)}</span>
                    </p>
                  </button>
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => onDeleteReport(rep.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete Report</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </aside>

          {current && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveChanges();
              }}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Edit Report Details</h2>
                  <p className="text-sm text-slate-600">
                    Current status: <span className="font-semibold">{current.status === 'approved' ? 'Approved by patient' : 'Draft'}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Export PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCareRelay(current.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F5C5E] bg-white px-4 py-2 text-sm font-semibold text-[#0F5C5E] hover:bg-[#0F5C5E]/5 whitespace-nowrap"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>Prepare CareRelay</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Patient Name / Initials</label>
                  <input
                    type="text"
                    value={current.patientDisplayName}
                    onChange={(e) => setFormState({ ...current, patientDisplayName: e.target.value })}
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Age Group (optional)</label>
                  <input
                    type="text"
                    value={current.ageGroup ?? ''}
                    onChange={(e) => setFormState({ ...current, ageGroup: e.target.value })}
                    placeholder="e.g., 64 years"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Suspected / Focus Medicine</label>
                  <input
                    type="text"
                    value={current.suspectedMedicineName}
                    onChange={(e) => setFormState({ ...current, suspectedMedicineName: e.target.value })}
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Linked Registered Medicine Record (by ID)
                  </label>
                  <select
                    value={current.suspectedMedicineId ?? ''}
                    onChange={(e) => {
                      const nextId = e.target.value || null;
                      const nextMed = nextId ? medicines.find((m) => m.id === nextId) : undefined;
                      setFormState({
                        ...current,
                        suspectedMedicineId: nextId,
                        suspectedMedicineName:
                          current.suspectedMedicineName.trim() ||
                          (nextMed ? `${nextMed.displayName} ${nextMed.strength}`.trim() : ''),
                        savedPrescriptionSchedule: nextMed
                          ? formatSavedPrescriptionSchedule(nextMed)
                          : undefined,
                        medicineStartDate: current.medicineStartDate || nextMed?.startDate || '',
                      });
                    }}
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                  >
                    <option value="">Not linked to a registered entry</option>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName} {m.strength} ({m.id}) — {formatSavedPrescriptionSchedule(m)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Medicine Start Date</label>
                  <input
                    type="text"
                    value={current.medicineStartDate}
                    onChange={(e) => setFormState({ ...current, medicineStartDate: e.target.value })}
                    placeholder="YYYY-MM-DD"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Patient-Reported Frequency (unverified)
                  </label>
                  <input
                    type="text"
                    value={current.patientReportedFrequency ?? ''}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        patientReportedFrequency: e.target.value,
                        patientReportedFrequencyVerified: false,
                      })
                    }
                    placeholder="Unavailable / Not provided"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Saved Prescription Schedule (registered record)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={
                      currentSuspectedMed
                        ? formatSavedPrescriptionSchedule(currentSuspectedMed)
                        : 'Unavailable (no linked medicine record)'
                    }
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-700"
                  />
                </div>
                {current.patientOriginalStatement && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-slate-800">
                      Patient&apos;s Original Statement (patient-reported)
                    </label>
                    <input
                      type="text"
                      value={current.patientOriginalStatement}
                      onChange={(e) =>
                        setFormState({ ...current, patientOriginalStatement: e.target.value })
                      }
                      className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Symptom Onset Date & Time</label>
                  <input
                    type="text"
                    value={current.onsetDateTime}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        onsetDateTime: e.target.value,
                        onsetSkipped: !e.target.value.trim(),
                      })
                    }
                    placeholder="Unknown / Not provided"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Duration & Frequency</label>
                  <input
                    type="text"
                    value={current.duration}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        duration: e.target.value,
                        durationSkipped: !e.target.value.trim(),
                      })
                    }
                    placeholder="Unknown / Not provided"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Patient-Reported Symptoms (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={current.symptoms.join(', ')}
                    onChange={(e) => {
                      const nextSymptoms = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setFormState({
                        ...current,
                        symptoms: nextSymptoms,
                        symptomsSkipped: nextSymptoms.length === 0,
                        reportedInterviewSymptoms: nextSymptoms,
                      });
                    }}
                    placeholder="Unknown / Not provided"
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Patient-Described Severity</label>
                  <select
                    value={current.patientDescribedSeverity}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        patientDescribedSeverity: e.target.value as SymptomReport['patientDescribedSeverity'],
                      })
                    }
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                  >
                    <option value="Not specified">Not specified</option>
                    <option value="Mild">Mild</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Severe">Severe</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">Dose / Formulation Changes</label>
                  <input
                    type="text"
                    value={current.doseOrFormulationChanges}
                    onChange={(e) => setFormState({ ...current, doseOrFormulationChanges: e.target.value })}
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Other Concomitant Medicines (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={current.otherMedicines.join(', ')}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        otherMedicines: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">Relevant Patient Comments</label>
                  <textarea
                    rows={3}
                    value={current.relevantComments}
                    onChange={(e) => setFormState({ ...current, relevantComments: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Unknowns / Questions for Doctor (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={current.unknowns.join(', ')}
                    onChange={(e) =>
                      setFormState({
                        ...current,
                        unknowns: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="submit"
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveChanges('approved')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F5C5E] px-6 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <span>Approve Report for CareRelay</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
