import { useState } from 'react';
import { ShieldCheck, User, Users, PlayCircle, ArrowRight, PhoneCall } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { SupportedLanguage, UserRole } from '../types/sunocare';

interface OnboardingViewProps {
  initialLanguage: SupportedLanguage;
  initialRole: UserRole;
  onAcceptConsent: (params: {
    role: UserRole;
    language: SupportedLanguage;
    patientName: string;
  }) => void;
  onLoadDemoCase: (params: { role: UserRole; language: SupportedLanguage }) => void;
  onOpenEmergency: () => void;
}

const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string; native: string }[] = [
  { code: 'en-IN', label: 'English (India)', native: 'English' },
  { code: 'hi-IN', label: 'Hindi', native: 'हिन्दी' },
  { code: 'kn-IN', label: 'Kannada', native: 'ಕನ್ನಡ' },
];

export function OnboardingView({
  initialLanguage,
  initialRole,
  onAcceptConsent,
  onLoadDemoCase,
  onOpenEmergency,
}: OnboardingViewProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [patientName, setPatientName] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  const t = TRANSLATIONS[language];

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setShowConsentError(true);
      return;
    }
    onAcceptConsent({ role, language, patientName: patientName.trim() });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-xl font-bold tracking-tight text-[#0F5C5E] whitespace-nowrap shrink-0">
            SUNOCARE
          </span>
          <div className="hidden text-sm text-slate-600 sm:block truncate">
            {t.tagline}
          </div>
          <button
            type="button"
            onClick={onOpenEmergency}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
          >
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.urgentHelpButton}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <p className="text-sm font-medium text-[#0F5C5E]">
              {t.tagline}
            </p>
            <h1 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-4xl text-balance">
              {t.onboarding.heading}
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-slate-700">
              {t.onboarding.subheading}
            </p>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 shrink-0 text-[#0F5C5E]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-slate-900">
                  {t.onboarding.safetyTitle}
                </h2>
              </div>
              <ul className="mt-4 space-y-3 text-base leading-relaxed text-slate-700">
                {t.onboarding.safetyPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F5C5E]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                {t.onboarding.loadDemoTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {t.onboarding.loadDemoDesc}
              </p>
              <button
                type="button"
                onClick={() => onLoadDemoCase({ role, language })}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F5C5E] bg-white px-5 py-2.5 text-base font-semibold text-[#0F5C5E] transition-colors hover:bg-[#0F5C5E]/5 whitespace-nowrap"
              >
                <PlayCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.onboarding.loadDemoButton}</span>
              </button>
            </section>
          </div>

          <form
            onSubmit={handleStart}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5"
          >
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                {t.onboarding.languageLabel}
              </span>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLanguage(opt.code)}
                      className={`min-h-[48px] rounded-xl border px-3 py-2 text-center text-sm font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#0F5C5E] bg-[#0F5C5E] text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {opt.native}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-900">
                {t.onboarding.roleLabel}
              </span>
              <div className="mt-2.5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setRole('patient')}
                  className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-base font-medium transition-colors ${
                    role === 'patient'
                      ? 'border-[#0F5C5E] bg-[#0F5C5E]/8 text-[#0F5C5E]'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <User className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.onboarding.rolePatient}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('caregiver')}
                  className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-base font-medium transition-colors ${
                    role === 'caregiver'
                      ? 'border-[#0F5C5E] bg-[#0F5C5E]/8 text-[#0F5C5E]'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Users className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.onboarding.roleCaregiver}</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="patient-name-input" className="block text-sm font-semibold text-slate-900">
                {t.onboarding.nameLabel}
              </label>
              <input
                id="patient-name-input"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={t.onboarding.namePlaceholder}
                className="mt-2 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="border-t border-slate-200 pt-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => {
                    setConsentChecked(e.target.checked);
                    if (e.target.checked) setShowConsentError(false);
                  }}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-slate-400 accent-[#0F5C5E]"
                />
                <span className="text-sm leading-relaxed text-slate-800">
                  {t.onboarding.consentCheckbox}
                </span>
              </label>
              {showConsentError && (
                <p className="mt-2 text-sm font-medium text-red-700" role="alert">
                  Please check the consent box above to confirm you understand before continuing.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C5E] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#0B4648] whitespace-nowrap"
            >
              <span>{t.onboarding.startPersonal}</span>
              <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
