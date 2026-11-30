import { useState } from 'react';
import { Search, Camera, CheckCircle2, Trash2, Eye, Plus, AlertTriangle } from 'lucide-react';
import {
  NO_VERIFIED_INFO_MESSAGE,
  resolveCanonicalIngredientsFromText,
  searchMedicineCatalogueWithContext,
} from '../data/medicineCatalogue';
import {
  CatalogueMedicine,
  CatalogueSearchMatch,
  MedicineIdentityStatus,
  RegisteredMedicine,
} from '../types/sunocare';

interface MedicineRegistryViewProps {
  initialQuery: string;
  medicines: RegisteredMedicine[];
  onSaveMedicine: (med: RegisteredMedicine) => void;
  onDeleteMedicine: (id: string) => void;
  onInspectCatalogue: (cat: CatalogueMedicine) => void;
  onInspectRegistered: (med: RegisteredMedicine) => void;
}

function getIdentityBadgeLabel(status: MedicineIdentityStatus): string {
  switch (status) {
    case 'generic-identity':
      return 'Generic identity (US DailyMed reference)';
    case 'reference-linked-label':
      return 'Reference-linked product-label identity (US DailyMed)';
    case 'unverified-alias':
      return 'Unverified commercial or phonetic alias — confirm strip';
    case 'patient-entered':
      return 'Patient-entered medicine (unverified)';
    case 'unknown':
      return 'Unknown medicine (unverified)';
  }
}

export function MedicineRegistryView({
  initialQuery,
  medicines,
  onSaveMedicine,
  onDeleteMedicine,
  onInspectCatalogue,
  onInspectRegistered,
}: MedicineRegistryViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [ocrStatus, setOcrStatus] = useState<string>('');
  const [ocrRawText, setOcrRawText] = useState<string>('');
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrUsedForCurrentSearch, setOcrUsedForCurrentSearch] = useState(false);

  const [pendingCandidate, setPendingCandidate] = useState<{
    match: CatalogueSearchMatch | null;
    customName: string;
    manualKind: 'patient-entered' | 'unknown';
  } | null>(null);

  const [strength, setStrength] = useState('');
  const [amountPerAdmin, setAmountPerAdmin] = useState('');
  const [frequency, setFrequency] = useState('');
  const [timing, setTiming] = useState('');
  const [route, setRoute] = useState('');
  const [prescriptionSource, setPrescriptionSource] = useState('');
  const [lastConfirmedDate, setLastConfirmedDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [patientEnteredInstructions, setPatientEnteredInstructions] = useState('');
  const [confirmedCheckbox, setConfirmedCheckbox] = useState(false);

  const candidateMatches = searchMedicineCatalogueWithContext(query);

  const resetInstructionFields = () => {
    setStrength('');
    setAmountPerAdmin('');
    setFrequency('');
    setTiming('');
    setRoute('');
    setPrescriptionSource('');
    setLastConfirmedDate('');
    setStartDate('');
    setPatientEnteredInstructions('');
    setConfirmedCheckbox(false);
  };

  const openConfirmForMatch = (match: CatalogueSearchMatch) => {
    setPendingCandidate({ match, customName: match.medicine.genericName, manualKind: 'patient-entered' });
    resetInstructionFields();
  };

  const openConfirmForCustom = (kind: 'patient-entered' | 'unknown' = 'patient-entered') => {
    setPendingCandidate({
      match: null,
      customName: kind === 'unknown' ? 'Unknown Medicine' : query.trim() || 'Patient-Entered Medicine',
      manualKind: kind,
    });
    resetInstructionFields();
  };

  const handleScanImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrScanning(true);
    setOcrStatus(
      'Reading English ("eng") packaging text locally in browser. First run may require internet access to download Tesseract worker/language data...'
    );
    setOcrRawText('');

    try {
      const Tesseract = await import('tesseract.js');
      const result = await Tesseract.recognize(file, 'eng');
      const extracted = result.data.text.trim();
      setOcrRawText(extracted);
      setOcrUsedForCurrentSearch(true);

      const resolved = resolveCanonicalIngredientsFromText(extracted);
      if (resolved.length > 0) {
        const firstName = resolved[0].canonicalName;
        setQuery(firstName);
        setOcrStatus(
          `Unverified OCR suggestion: "${firstName}" detected in English text. OCR is NOT verification — inspect your physical strip and confirm manually below before saving.`
        );
      } else {
        setOcrStatus(
          'Unverified OCR text extracted, but no ingredient matched. Please type and verify the exact medicine name manually below.'
        );
      }
    } catch {
      setOcrStatus(
        'Could not complete English OCR (image unclear or offline worker/language data unavailable). Please type the medicine name manually below.'
      );
    } finally {
      setOcrScanning(false);
      e.target.value = '';
    }
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCandidate || !confirmedCheckbox) return;

    const now = new Date().toISOString();
    const match = pendingCandidate.match;
    const cat = match?.medicine ?? null;

    const identityStatus: MedicineIdentityStatus = match
      ? match.matchKind
      : pendingCandidate.manualKind;

    const displayName = cat
      ? cat.genericName
      : pendingCandidate.customName.trim();

    const inferredIngredients = cat
      ? cat.activeIngredientIds
      : resolveCanonicalIngredientsFromText(displayName).map((i) => i.id);
    const inferredIngredientNames = cat
      ? cat.activeIngredientNames
      : resolveCanonicalIngredientsFromText(displayName).map((i) => i.canonicalName);

    const newRecord: RegisteredMedicine = {
      id: `med_${Date.now()}`,
      catalogueId: cat ? cat.id : null,
      identityStatus,
      matchedAlias: match?.matchKind === 'unverified-alias' ? match.matchedTerm : null,
      ocrDerived: ocrUsedForCurrentSearch,
      displayName,
      brandName: match?.matchKind === 'reference-linked-label' ? match.matchedTerm : null,
      genericName: cat?.genericName ?? displayName,
      activeIngredientIds: inferredIngredients,
      activeIngredientNames: inferredIngredientNames,
      saltOrFormulation: cat?.saltOrFormulation ?? 'Unverified',
      strength: strength.trim(),
      dosageForm: cat?.dosageForm ?? 'Not specified',
      isCombination: cat?.isCombination ?? false,
      startDate,
      patientEnteredInstructions: patientEnteredInstructions.trim(),
      prescriptionInstructions: {
        amountPerAdministration: amountPerAdmin.trim(),
        frequency: frequency.trim(),
        timing: timing.trim(),
        route: route.trim(),
        prescriptionSource: prescriptionSource.trim(),
        lastConfirmedDate,
      },
      confirmedByPatient: true,
      createdAt: now,
      updatedAt: now,
    };

    onSaveMedicine(newRecord);
    setPendingCandidate(null);
    setOcrUsedForCurrentSearch(false);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Medicine Search & Registry
        </h1>
        <p className="mt-1.5 text-base text-slate-700">
          Search by generic name, alias, or active ingredient. You must review and confirm every match and enter your actual prescription details before saving.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOcrUsedForCurrentSearch(false);
              }}
              placeholder="Type medicine name (e.g., Amlodipine, Glycomet, Atorvastatin, Telma-AM)..."
              aria-label="Search medicine name"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-[#FAF9F6] pl-11 pr-4 text-base text-slate-900 focus:bg-white"
            />
          </div>

          <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0F5C5E] bg-white px-5 py-2.5 text-base font-semibold text-[#0F5C5E] hover:bg-[#0F5C5E]/5 whitespace-nowrap shrink-0">
            <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{ocrScanning ? 'Scanning (English)...' : 'Scan Packaging (English OCR)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleScanImage}
              disabled={ocrScanning}
              className="sr-only"
            />
          </label>
        </div>

        <p className="mt-2.5 text-xs text-slate-600">
          OCR notice: Packaging text recognition currently supports English (<span className="font-mono-tabular">eng</span>) only—Hindi and Kannada strip OCR are not supported. Tesseract worker and English language-data downloads may require internet access. OCR never auto-verifies or auto-saves a medicine.
        </p>

        {ocrStatus && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold">{ocrStatus}</p>
            {ocrRawText && (
              <p className="mt-1.5 font-mono-tabular text-xs text-amber-900">
                Unverified extracted text preview: {ocrRawText.slice(0, 180)}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Matching Candidates ({candidateMatches.length})
            </h2>
            {query.trim() && (
              <button
                type="button"
                onClick={() => openConfirmForCustom('patient-entered')}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#0F5C5E] hover:underline whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add "{query.trim()}" as patient-entered medicine</span>
              </button>
            )}
          </div>

          {candidateMatches.length === 0 ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-base text-amber-950">
              <p className="font-semibold">{NO_VERIFIED_INFO_MESSAGE}</p>
              <p className="mt-1 text-sm text-amber-900">
                No catalogue match was found for "{query}". You can record it as a patient-entered or unknown medicine for your doctor or pharmacist to confirm.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openConfirmForCustom('patient-entered')}
                  className="min-h-[44px] rounded-xl border border-amber-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-100 whitespace-nowrap"
                >
                  Record "{query.trim() || 'Patient-Entered Medicine'}" (Patient-Entered)
                </button>
                <button
                  type="button"
                  onClick={() => openConfirmForCustom('unknown')}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Record as Unknown Medicine
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {candidateMatches.map((match) => {
                const cat = match.medicine;
                return (
                  <div
                    key={cat.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-slate-900">
                        {cat.genericName}
                        {match.matchKind === 'unverified-alias' && query.trim()
                          ? ` · matched alias "${match.matchedTerm}" (unverified brand mapping)`
                          : ''}
                      </p>
                      <p className="text-sm text-slate-600">
                        Identity status: {getIdentityBadgeLabel(match.matchKind)} · Active ingredient(s):{' '}
                        {cat.activeIngredientNames.join(' + ')} · Salt: {cat.saltOrFormulation}
                      </p>
                      <p className="text-xs text-slate-500">
                        Reference strengths: {cat.availableStrengths.join(', ')} · Form: {cat.dosageForm}
                        {cat.isCombination ? ' · Combination entry' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectCatalogue(cat)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Side Effects & Info</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openConfirmForMatch(match)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F5C5E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Select & Confirm</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {pendingCandidate && (
        <form
          onSubmit={handleConfirmSave}
          className="rounded-2xl border border-[#0F5C5E] bg-white p-6 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#0F5C5E]">
                Confirm Medicine & Enter Actual Instructions (No defaults assumed)
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {pendingCandidate.match
                  ? pendingCandidate.match.medicine.genericName
                  : pendingCandidate.customName}
              </h2>
              {(!pendingCandidate.match || pendingCandidate.match.matchKind === 'unverified-alias') && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {pendingCandidate.match?.matchKind === 'unverified-alias'
                      ? `Matched via unverified alias ("${pendingCandidate.match.matchedTerm}"). Check the active ingredient printed on your strip.`
                      : `Patient-entered entry: ${NO_VERIFIED_INFO_MESSAGE}`}
                  </span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPendingCandidate(null)}
              className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Strength (leave blank if unknown)
              </label>
              {pendingCandidate.match ? (
                <select
                  value={strength}
                  onChange={(e) => setStrength(e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                >
                  <option value="">Not specified / Unknown</option>
                  {pendingCandidate.match.medicine.availableStrengths.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={strength}
                  onChange={(e) => setStrength(e.target.value)}
                  placeholder="e.g., 5 mg (blank if unknown)"
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Prescribed Amount per Dose
              </label>
              <input
                type="text"
                value={amountPerAdmin}
                onChange={(e) => setAmountPerAdmin(e.target.value)}
                placeholder="e.g., 1 tablet (blank if unknown)"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Prescribed Frequency
              </label>
              <input
                type="text"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                placeholder="e.g., Once daily, As needed (PRN)"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Timing & Food Relation
              </label>
              <input
                type="text"
                value={timing}
                onChange={(e) => setTiming(e.target.value)}
                placeholder="e.g., Morning after food"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Route
              </label>
              <input
                type="text"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                placeholder="e.g., Oral"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Start Date (optional — leave blank if unknown)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Prescription Source (optional)
              </label>
              <input
                type="text"
                value={prescriptionSource}
                onChange={(e) => setPrescriptionSource(e.target.value)}
                placeholder="e.g., Clinic OPD slip"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Date Instructions Last Confirmed (optional)
              </label>
              <input
                type="date"
                value={lastConfirmedDate}
                onChange={(e) => setLastConfirmedDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-sm font-semibold text-slate-800">
                How You Actually Take It (optional)
              </label>
              <input
                type="text"
                value={patientEnteredInstructions}
                onChange={(e) => setPatientEnteredInstructions(e.target.value)}
                placeholder="e.g., 1 tablet twice daily"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>
          </div>

          <div className="mt-5 border-t border-slate-200 pt-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={confirmedCheckbox}
                onChange={(e) => setConfirmedCheckbox(e.target.checked)}
                required
                className="mt-1 h-5 w-5 shrink-0 accent-[#0F5C5E]"
              />
              <span className="text-sm font-medium text-slate-800">
                I confirm this medicine identity matches my strip or prescription.
              </span>
            </label>

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="submit"
                disabled={!confirmedCheckbox}
                className="min-h-[48px] rounded-xl bg-[#0F5C5E] px-6 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                Confirm & Save Medicine
              </button>
            </div>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">
          Your Registered Medicines ({medicines.length})
        </h2>

        {medicines.length === 0 ? (
          <p className="mt-4 text-base text-slate-600">
            No medicines registered yet. Search above and confirm a medicine to add it to your list.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {medicines.map((med) => (
              <div
                key={med.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-slate-900">
                      {med.displayName} {med.strength ? `· ${med.strength}` : '(Strength not recorded)'}
                    </p>
                  </div>
                  <p className="text-sm text-slate-600">
                    Active ingredient(s):{' '}
                    {med.activeIngredientNames.length > 0
                      ? med.activeIngredientNames.join(' + ')
                      : 'Unverified'}{' '}
                    · Schedule: {med.prescriptionInstructions.frequency || 'Not recorded'}
                    {med.prescriptionInstructions.timing
                      ? ` (${med.prescriptionInstructions.timing})`
                      : ''}
                  </p>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    Started: {med.startDate || 'Not recorded'} · {getIdentityBadgeLabel(med.identityStatus)}
                    {med.ocrDerived ? ' · OCR assisted (confirmed manually)' : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInspectRegistered(med)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>View Intelligence</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMedicine(med.id)}
                    aria-label={`Delete ${med.displayName}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
