import { PhoneCall, AlertTriangle, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { EmergencyCheckResult, SupportedLanguage } from '../types/sunocare';

interface EmergencyBannerModalProps {
  isOpen: boolean;
  language: SupportedLanguage;
  detectedAlert: EmergencyCheckResult | null;
  onClose: () => void;
}

export function EmergencyBannerModal({
  isOpen,
  language,
  detectedAlert,
  onClose,
}: EmergencyBannerModalProps) {
  if (!isOpen) return null;

  const t = TRANSLATIONS[language].emergency;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-red-300 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 id="emergency-modal-title" className="text-xl font-bold text-red-900 text-balance">
              {t.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeButton}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {detectedAlert?.triggered && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-semibold">
                Urgent phrase noticed: {detectedAlert.matchedPhrases.join(', ')}
              </p>
              <p className="mt-1">
                Do not wait to finish an interview or report if someone needs immediate emergency care.
              </p>
            </div>
          )}
          {!detectedAlert?.triggered && detectedAlert?.ambiguous && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-semibold">
                Unclear or uncertain urgent phrase noticed: {detectedAlert.ambiguousPhrases.join(', ')}
              </p>
              <p className="mt-1">
                If you are unsure whether an urgent symptom is happening right now, do not rely on this keyword check—call 112 or seek medical help immediately.
              </p>
            </div>
          )}

          <a
            href="tel:112"
            className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-red-700 px-6 py-3.5 text-lg font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
          >
            <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t.call112}</span>
          </a>

          <div>
            <h3 className="text-base font-semibold text-slate-900">{t.warningSignsTitle}</h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-base text-slate-800">
              {t.warningSigns.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-700">
            <p className="font-medium text-slate-900">{t.limitationsNote}</p>
            <p>{t.noDispatchNote}</p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {t.closeButton}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
