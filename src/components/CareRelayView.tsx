import { useEffect, useState } from 'react';
import {
  Share2,
  FileUp,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Check,
  Eye,
} from 'lucide-react';
import {
  buildCaregiverSummaryText,
  buildCareRelayPreviewKey,
  buildDoctorBriefText,
  buildPvpiDraft,
  exportReportPdf,
  generateMultilingualPdf,
  PATIENT_PREPARED_NOTICE,
  PVPI_DRAFT_STATUS_LABEL,
  PVPI_OFFICIAL_URL,
  validateAdrReportForExport,
} from '../domain/careRelay';
import {
  RegisteredMedicine,
  SupportedLanguage,
  SymptomReport,
  TimelineEvent,
} from '../types/sunocare';

interface CareRelayViewProps {
  caseId?: string;
  language: SupportedLanguage;
  medicines: RegisteredMedicine[];
  reports: SymptomReport[];
  timelineEvents: TimelineEvent[];
  initialReportId?: string;
}

type RelayTab = 'doctor' | 'caregiver' | 'pvpi';

export function CareRelayView({
  caseId,
  language,
  medicines,
  reports,
  timelineEvents,
  initialReportId,
}: CareRelayViewProps) {
  const [selectedReportId, setSelectedReportId] = useState(
    initialReportId && reports.some((r) => r.id === initialReportId)
      ? initialReportId
      : reports[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<RelayTab>('doctor');
  const [recipientLabel, setRecipientLabel] = useState('Treating Doctor / Clinic Pharmacist');
  const [includePatientIdentifier, setIncludePatientIdentifier] = useState(false);
  const [previewConfirmed, setPreviewConfirmed] = useState(false);
  const [busyPdf, setBusyPdf] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [copied, setCopied] = useState(false);

  const report = reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null;
  const suspectedMed = report?.suspectedMedicineId
    ? medicines.find((m) => m.id === report.suspectedMedicineId)
    : undefined;
  const validation = report
    ? validateAdrReportForExport(report, medicines, timelineEvents, {
        activeCaseId: caseId,
      })
    : null;

  const privacyOptions = { includePatientIdentifier };
  const doctorText =
    report && validation
      ? buildDoctorBriefText(
          report,
          medicines,
          validation.scopedTimeline,
          privacyOptions,
          caseId
        )
      : '';
  const caregiverText = report
    ? buildCaregiverSummaryText(report, language, privacyOptions, suspectedMed)
    : '';
  const pvpiDraft = report ? buildPvpiDraft(report, privacyOptions, suspectedMed) : null;

  const currentContent =
    activeTab === 'doctor'
      ? doctorText
      : activeTab === 'caregiver'
      ? caregiverText
      : pvpiDraft?.formattedText ?? '';

  useEffect(() => {
    if (initialReportId && reports.some((r) => r.id === initialReportId)) {
      setSelectedReportId(initialReportId);
    }
  }, [initialReportId, reports]);

  const previewSignature = buildCareRelayPreviewKey({
    reportId: report?.id ?? '',
    recipientType: activeTab,
    recipientLabel,
    includePatientIdentifier,
    content: currentContent,
  });

  useEffect(() => {
    setPreviewConfirmed(false);
  }, [previewSignature]);

  if (!report || !pvpiDraft) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">CareRelay Sharing</h1>
        <p className="mt-2 text-base text-slate-600">
          Create or save a symptom report first in Voice Interview or ADR Report Builder to prepare a Doctor Brief, Caregiver Summary, or PvPI Draft.
        </p>
      </section>
    );
  }

  const pdfTitle = `SUNOCARE CareRelay — ${
    activeTab === 'doctor'
      ? 'Doctor Brief'
      : activeTab === 'caregiver'
      ? 'Caregiver Summary'
      : 'PvPI Preparation Draft'
  }`;
  const pdfFileName = `sunocare-${activeTab}-${report.id}.pdf`;

  const ensureReportValid = (): boolean => {
    if (validation && !validation.valid) {
      setShareFeedback(
        `Export/share blocked by integrity validation: ${validation.issues
          .map((i) => i.message)
          .join(' ')}`
      );
      return false;
    }
    return true;
  };

  const handleCopy = async () => {
    if (!ensureReportValid()) return;
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      setShareFeedback(`Copied ${activeTab} summary to your clipboard.`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareFeedback('Clipboard access unavailable. Use Download PDF or Download Text instead.');
    }
  };

  const handleDownloadText = () => {
    if (!ensureReportValid()) return;
    const blob = new Blob([currentContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sunocare-${activeTab}-${report.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setShareFeedback(`Downloaded UTF-8 text file (sunocare-${activeTab}-${report.id}.txt) locally.`);
  };

  const handleDownloadPdf = async () => {
    if (!ensureReportValid()) return;
    setBusyPdf(true);
    setShareFeedback('Generating multilingual PDF locally...');
    try {
      const result = await exportReportPdf(pdfTitle, currentContent, pdfFileName);
      const warningNote =
        result.fontLoadWarnings.length > 0 ? ` (${result.fontLoadWarnings.join(' ')})` : '';
      setShareFeedback(`Downloaded PDF (${pdfFileName}) locally.${warningNote}`);
    } catch (err) {
      setShareFeedback(
        `Could not generate PDF (${err instanceof Error ? err.message : 'unknown error'}). Use Download Text (UTF-8) below.`
      );
    } finally {
      setBusyPdf(false);
    }
  };

  const handleShareTextSummary = async () => {
    if (!ensureReportValid()) return;
    if (!previewConfirmed) {
      setShareFeedback('Please confirm you have reviewed the exact preview below before opening the share sheet.');
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: pdfTitle,
          text: currentContent,
        });
        setShareFeedback(
          `Share sheet opened for "${recipientLabel}". SUNOCARE does not track or confirm whether the recipient received or read it.`
        );
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setShareFeedback('Share sheet closed without sending.');
          return;
        }
      }
    }
    await handleCopy();
  };

  const handleSharePdfAttachment = async () => {
    if (!ensureReportValid()) return;
    if (!previewConfirmed) {
      setShareFeedback('Please confirm you have reviewed the exact preview below before sharing a PDF attachment.');
      return;
    }
    setBusyPdf(true);
    setShareFeedback('Preparing PDF attachment...');
    try {
      const generated = await generateMultilingualPdf(pdfTitle, currentContent, pdfFileName);
      const pdfFile = new File([generated.blob], pdfFileName, { type: 'application/pdf' });

      const canShareFiles =
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pdfFile] }) &&
        typeof navigator.share === 'function';

      if (canShareFiles) {
        try {
          await navigator.share({
            title: pdfTitle,
            files: [pdfFile],
          });
          setShareFeedback(
            `PDF share sheet opened for "${recipientLabel}". SUNOCARE does not receive delivery or read receipts.`
          );
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            setShareFeedback('PDF share sheet closed without sending.');
            return;
          }
        }
      }

      // Genuine download fallback when file sharing is unsupported
      const url = URL.createObjectURL(generated.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdfFileName;
      a.click();
      URL.revokeObjectURL(url);
      setShareFeedback(
        'PDF file sharing is not supported in this browser/device. Downloaded the PDF locally instead so you can attach it manually.'
      );
    } catch (err) {
      setShareFeedback(
        `Could not prepare PDF attachment (${err instanceof Error ? err.message : 'unknown error'}). Use Download Text (UTF-8) instead.`
      );
    } finally {
      setBusyPdf(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          CareRelay Patient-Controlled Handoff
        </h1>
        <p className="mt-1.5 text-base text-slate-700">
          {PATIENT_PREPARED_NOTICE} Review the exact content and recipient before choosing how to export or share.
        </p>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div className="space-y-1">
            <p>
              Home address, phone number, and exact GPS coordinates are excluded by default from all outputs. SUNOCARE has no doctor directory, messaging integration, or delivery tracking.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-slate-800">Select Report</label>
            <select
              value={report.id}
              onChange={(e) => {
                setSelectedReportId(e.target.value);
                setPreviewConfirmed(false);
              }}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.suspectedMedicineName} ({r.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800">Intended Recipient (for your reference)</label>
            <input
              type="text"
              value={recipientLabel}
              onChange={(e) => setRecipientLabel(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
        </div>

        <div className="mt-4 border-t border-slate-200 pt-4">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={includePatientIdentifier}
              onChange={(e) => {
                setIncludePatientIdentifier(e.target.checked);
                setPreviewConfirmed(false);
              }}
              className="h-5 w-5 shrink-0 accent-[#0F5C5E]"
            />
            <span className="text-sm font-medium text-slate-800">
              Include patient name / initials ({report.patientDisplayName || 'Not set'}) in generated output
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('doctor');
              setPreviewConfirmed(false);
            }}
            className={`min-h-[44px] flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'doctor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            A. Doctor Brief
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('caregiver');
              setPreviewConfirmed(false);
            }}
            className={`min-h-[44px] flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'caregiver' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            B. Caregiver Summary ({language})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('pvpi');
              setPreviewConfirmed(false);
            }}
            className={`min-h-[44px] flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'pvpi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            C. PvPI Preparation
          </button>
        </div>

        {activeTab === 'pvpi' && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <p className="text-base font-bold">{PVPI_DRAFT_STATUS_LABEL}</p>
            <p className="mt-1">
              {pvpiDraft.disclaimer} Official Indian Pharmacopoeia Commission (IPC / PvPI) consumer ADR page:
            </p>
            <a
              href={PVPI_OFFICIAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[#0F5C5E] underline"
            >
              <span>{PVPI_OFFICIAL_URL}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {validation && !validation.valid && (
          <div
            className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950"
            role="alert"
          >
            <p className="font-semibold">
              Export and sharing are blocked due to report validation issues:
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {validation.issues.map((issue, idx) => (
                <li key={`${issue.code}-${idx}`}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Eye className="h-4 w-4 text-[#0F5C5E]" aria-hidden="true" />
              <span>Exact Preview for: {recipientLabel}</span>
            </p>
            <span className="text-xs text-slate-500">
              Identifier included: {includePatientIdentifier ? 'Yes' : 'Omitted'}
            </span>
          </div>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 font-mono text-sm leading-relaxed text-slate-800">
            {currentContent}
          </pre>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={previewConfirmed}
              onChange={(e) => setPreviewConfirmed(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#0F5C5E]"
            />
            <span className="text-sm font-medium text-slate-800">
              I have reviewed the exact text above and want to share it with {recipientLabel || 'my chosen recipient'}.
            </span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleShareTextSummary}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F5C5E] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Share Text Summary</span>
          </button>

          <button
            type="button"
            onClick={handleSharePdfAttachment}
            disabled={busyPdf}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#0F5C5E] bg-white px-5 py-2.5 text-base font-semibold text-[#0F5C5E] hover:bg-[#0F5C5E]/5 disabled:opacity-50 whitespace-nowrap"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            <span>{busyPdf ? 'Preparing PDF...' : 'Share PDF Attachment'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={busyPdf}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadText}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Text (UTF-8)</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
        </div>

        {shareFeedback && (
          <p className="mt-3 text-sm font-medium text-[#0F5C5E]" role="status">
            {shareFeedback}
          </p>
        )}
      </section>
    </div>
  );
}
