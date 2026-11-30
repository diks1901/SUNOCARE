import { CANONICAL_INGREDIENTS, resolveCanonicalIngredientsFromText } from '../data/medicineCatalogue';
import {
  CollisionOverlap,
  OverlapResolutionStatus,
  RegisteredMedicine,
} from '../types/sunocare';

export function buildOverlapKey(medAId: string, medBId: string, ingredientId: string): string {
  const sorted = [medAId, medBId].sort();
  return `${sorted[0]}__${sorted[1]}__${ingredientId}`;
}

export function getMedicineCanonicalIngredientIds(med: RegisteredMedicine): string[] {
  if (med.activeIngredientIds.length > 0) {
    return Array.from(new Set(med.activeIngredientIds));
  }
  const combinedText = [med.displayName, med.genericName, ...med.activeIngredientNames].join(' ');
  return resolveCanonicalIngredientsFromText(combinedText).map((i) => i.id);
}

export function detectIngredientCollisions(
  medicines: RegisteredMedicine[],
  resolutions: Record<string, OverlapResolutionStatus> = {}
): CollisionOverlap[] {
  const overlaps: CollisionOverlap[] = [];

  for (let i = 0; i < medicines.length; i++) {
    for (let j = i + 1; j < medicines.length; j++) {
      const medA = medicines[i];
      const medB = medicines[j];

      const idsA = getMedicineCanonicalIngredientIds(medA);
      const idsB = getMedicineCanonicalIngredientIds(medB);

      const sharedIds = idsA.filter((id) => idsB.includes(id));
      for (const ingredientId of sharedIds) {
        const canonical = CANONICAL_INGREDIENTS[ingredientId];
        const ingredientName = canonical?.canonicalName ?? ingredientId;
        const overlapKey = buildOverlapKey(medA.id, medB.id, ingredientId);
        const viaCombination = medA.isCombination || medB.isCombination;

        const explanation = viaCombination
          ? `"${medA.displayName}" and "${medB.displayName}" both contain the active ingredient ${ingredientName}${
              medA.isCombination || medB.isCombination ? ' (included inside a combination medicine)' : ''
            }.`
          : `"${medA.displayName}" and "${medB.displayName}" both contain the active ingredient ${ingredientName}.`;

        overlaps.push({
          id: overlapKey,
          ingredientId,
          ingredientName,
          medicineAId: medA.id,
          medicineAName: medA.displayName,
          medicineBId: medB.id,
          medicineBName: medB.displayName,
          viaCombination,
          explanation,
          promptMessage:
            'These medicine entries may contain the same active ingredient. Please confirm whether both are separately prescribed.',
          resolution: resolutions[overlapKey] ?? 'unresolved',
        });
      }
    }
  }

  return overlaps;
}
