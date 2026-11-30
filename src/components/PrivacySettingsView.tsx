import { useState } from 'react';
import { Shield, Download, Trash2, AlertTriangle } from 'lucide-react';
import { SunocareRecordsState, SupportedLanguage } from '../types/sunocare';

interface PrivacySettingsViewProps {
  state: SunocareRecordsState;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  onToggleReadAloud: () => void;
  onDeleteMedicine: (id: string) => void;
  onDeleteReport: (id: string) => void;
  onRevokeConsent: () => void;
  onClearAll: () => void;
}

export function PrivacySettingsView({
  state,
  onChangeLanguage,
  onToggleReadAloud,
  onDeleteMedicine,
  onDeleteReport,
  onRevokeConsent,
  onClearAll,
}: PrivacySettingsViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleExportJson = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sunocare-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-[#0F5C5E]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Records & Privacy Settings
          </h1>
        </div>
        <div className="mt-4 space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">
          <p className="font-semibold">Important Browser-Storage Disclosures:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Local browser records are NOT encrypted medical-record storage.</li>
            <li>Clearing browser storage or site data can permanently delete your records.</li>
            <li>Do not enter real sensitive patient records into this prototype.</li>
            <li>No background GPS location is collected and no report is shared automatically.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <h2 className="text-lg font-semibold text-slate-900">Language, Voice & Consent</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-slate-800">Display & Voice Language</label>
            <select
              value={state.consent.language}
              onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
            >
              <option value="en-IN">English (en-IN)</option>
              <option value="hi-IN">हिन्दी (hi-IN)</option>
              <option value="kn-IN">ಕನ್ನಡ (kn-IN)</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={onToggleReadAloud}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Read Interview Questions Aloud: {state.consent.readAloudEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-sm text-slate-700">
          <div>
            <p>
              Consent accepted: <span className="font-semibold">{state.consent.accepted ? 'Yes' : 'No'}</span> · Role:{' '}
              <span className="font-semibold">{state.consent.role}</span>
            </p>
            {state.consent.acceptedAt && (
              <p className="text-xs text-slate-500 font-mono-tabular">
                Timestamp: {state.consent.acceptedAt}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onRevokeConsent}
            className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            Return to Consent Screen
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Export & Individual Record Deletion</h2>
            <p className="text-sm text-slate-600">
              Download your local JSON backup or delete individual medicines and reports.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F5C5E] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export All Data (JSON)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Registered Medicines ({state.medicines.length})
            </h3>
            {state.medicines.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">None stored.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200">
                {state.medicines.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="font-medium text-slate-900">
                      {m.displayName} {m.strength}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteMedicine(m.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Symptom Reports ({state.reports.length})
            </h3>
            {state.reports.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">None stored.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200">
                {state.reports.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="font-medium text-slate-900">
                      {r.suspectedMedicineName} ({r.status})
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteReport(r.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-5 py-2.5 text-base font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear All Local Records</span>
            </button>
          ) : (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4">
              <div className="flex items-start gap-2.5 text-red-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Are you sure? This permanently deletes all local medicines, reports, and timeline entries in this browser.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClearAll(false);
                      }}
                      className="min-h-[44px] rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                    >
                      Yes, Delete Everything
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
