import { ArrowLeft, ExternalLink, AlertCircle, BookOpen, Info } from 'lucide-react';
import { getCatalogueMedicineById, NO_VERIFIED_INFO_MESSAGE } from '../data/medicineCatalogue';
import { CatalogueMedicine, RegisteredMedicine, SupportedLanguage } from '../types/sunocare';

interface MedicineDetailViewProps {
  language: SupportedLanguage;
  catalogueMedicine?: CatalogueMedicine | null;
  registeredMedicine?: RegisteredMedicine | null;
  onBack: () => void;
  onOpenCatalogueMedicine?: (cat: CatalogueMedicine) => void;
}

export function MedicineDetailView({
  language,
  catalogueMedicine,
  registeredMedicine,
  onBack,
  onOpenCatalogueMedicine,
}: MedicineDetailViewProps) {
  const resolvedCatalogue =
    catalogueMedicine ??
    (registeredMedicine?.catalogueId ? getCatalogueMedicineById(registeredMedicine.catalogueId) : undefined);

  const title =
    registeredMedicine?.displayName ??
    resolvedCatalogue?.genericName ??
    'Medicine Detail';

  const intelligence = resolvedCatalogue?.intelligence;
  const hasVerified = Boolean(intelligence?.hasVerifiedInfo);

  const verifiedComponentEntries =
    resolvedCatalogue?.isCombination
      ? resolvedCatalogue.combinationIngredients
          .map((ci) => {
            if (ci.ingredientId === 'ing_amlodipine') return getCatalogueMedicineById('cat_amlodipine');
            if (ci.ingredientId === 'ing_metformin') return getCatalogueMedicineById('cat_metformin');
            if (ci.ingredientId === 'ing_atorvastatin') return getCatalogueMedicineById('cat_atorvastatin');
            return undefined;
          })
          .filter((c): c is CatalogueMedicine => Boolean(c))
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Medicines</span>
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-sm font-medium text-slate-500">
          Medicine Intelligence · Documented Reference Information
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          {title}
        </h1>

        {registeredMedicine && (
          <p className="mt-2 text-sm text-amber-900 font-medium">
            Entry identity category:{' '}
            {registeredMedicine.identityStatus === 'generic-identity'
              ? 'Generic identity (US DailyMed reference)'
              : registeredMedicine.identityStatus === 'reference-linked-label'
              ? 'Reference-linked product-label identity (US DailyMed)'
              : registeredMedicine.identityStatus === 'unverified-alias'
              ? 'Unverified commercial or phonetic alias'
              : registeredMedicine.identityStatus === 'unknown'
              ? 'Unknown medicine (unverified)'
              : 'Patient-entered medicine (unverified)'}
            {registeredMedicine.matchedAlias
              ? ` (matched alias "${registeredMedicine.matchedAlias}" — NOT an Indian brand-to-ingredient verification)`
              : ''}
          </p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 text-sm text-slate-700 sm:grid-cols-3">
          <div>
            <span className="block text-xs text-slate-500">Generic / Active Ingredient(s)</span>
            <span className="font-semibold text-slate-900">
              {registeredMedicine?.activeIngredientNames.join(' + ') ||
                resolvedCatalogue?.activeIngredientNames.join(' + ') ||
                'Unverified'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Salt or Formulation</span>
            <span className="font-semibold text-slate-900">
              {registeredMedicine?.saltOrFormulation || resolvedCatalogue?.saltOrFormulation || 'Not specified'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Strength & Dosage Form</span>
            <span className="font-semibold text-slate-900">
              {registeredMedicine?.strength || resolvedCatalogue?.availableStrengths.join(', ') || 'Not specified'} ·{' '}
              {registeredMedicine?.dosageForm || resolvedCatalogue?.dosageForm || 'Not specified'}
            </span>
          </div>
        </div>
      </section>

      {!hasVerified || !intelligence ? (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-6 w-6 shrink-0 text-amber-800" aria-hidden="true" />
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-amber-950">
                {NO_VERIFIED_INFO_MESSAGE}
              </h2>
              {intelligence?.simpleExplanation[language] && (
                <p className="text-base leading-relaxed text-amber-900">
                  {intelligence.simpleExplanation[language]}
                </p>
              )}
              {verifiedComponentEntries.length > 0 && onOpenCatalogueMedicine && (
                <div className="pt-2">
                  <p className="text-sm font-medium text-amber-950">
                    Review verified US DailyMed label reference for covered single ingredient(s):
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {verifiedComponentEntries.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => onOpenCatalogueMedicine(comp)}
                        className="min-h-[44px] rounded-xl border border-amber-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-100 whitespace-nowrap"
                      >
                        Open {comp.genericName} Reference
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {intelligence.source && (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
              <p className="font-semibold">
                Source Jurisdiction: {intelligence.source.jurisdiction}
              </p>
              <p className="mt-1">{intelligence.source.jurisdictionNotice}</p>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-slate-900">
                  E. Simple Explanation ({language})
                </h2>
              </div>
              {language !== 'en-IN' && (
                <span className="text-xs font-semibold text-amber-800">
                  {intelligence.translationReviewStatus === 'unreviewed-prototype'
                    ? 'Unreviewed prototype translation — not clinically validated'
                    : 'Reviewed translation'}
                </span>
              )}
            </div>
            <p className="mt-3 text-base leading-relaxed text-slate-800">
              {intelligence.simpleExplanation[language]}
            </p>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                A. Documented Possible Side Effects
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-800">
                {intelligence.documentedPossibleEffects.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                B. Effects Classified by Source as Common
              </h2>
              <p className="mt-1 text-xs text-slate-500">{intelligence.commonEffectsBasisNote}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-800">
                {intelligence.sourceClassifiedCommonEffects.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              C. Other Documented Effects
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-800">
              {intelligence.otherDocumentedEffects.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 text-red-700" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-red-950">
                D. Serious Warnings and Precautions
              </h2>
            </div>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-red-950">
              {intelligence.seriousWarningsAndPrecautions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
            <h2 className="text-base font-semibold text-slate-900">
              F. Official Reference Source & G. Completeness Note
            </h2>
            {intelligence.source && (
              <div className="mt-3 space-y-1.5">
                <p>
                  <span className="font-medium text-slate-900">Source:</span> {intelligence.source.sourceName} ·{' '}
                  {intelligence.source.jurisdiction} · Label date: {intelligence.source.labelDate}
                </p>
                <p>
                  <a
                    href={intelligence.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0F5C5E] underline hover:text-[#0B4648]"
                  >
                    <span>Open official DailyMed source document</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </p>
              </div>
            )}
            <p className="mt-4 border-t border-slate-200 pt-3 leading-relaxed text-slate-700">
              {intelligence.completenessNote}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
