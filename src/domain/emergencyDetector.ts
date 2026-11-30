import { EmergencyCheckResult, SupportedLanguage } from '../types/sunocare';

interface UrgentPattern {
  label: string;
  regex: RegExp;
  lang: SupportedLanguage;
  /**
   * When false, the phrase itself already represents a negative-ability emergency
   * (e.g., "cannot breathe", "saans nahi aa rahi") and must NOT be suppressed by negation tokens inside it.
   */
  negatable: boolean;
}

const URGENT_PATTERNS: UrgentPattern[] = [
  // English
  { label: 'chest pain / tightness', regex: /\b(chest pain|chest tightness|crushing pain|pain in (my )?chest|chest feels tight)\b/i, lang: 'en-IN', negatable: true },
  { label: 'inability to breathe', regex: /\b(cannot breathe|can'?t breathe|unable to breathe|not able to breathe)\b/i, lang: 'en-IN', negatable: false },
  { label: 'difficulty breathing', regex: /\b(trouble breathing|difficulty breathing|shortness of breath|breathless|gasping)\b/i, lang: 'en-IN', negatable: true },
  { label: 'face/throat swelling', regex: /\b(swelling of (face|lips|tongue|throat)|throat is closing|throat closing|tongue swelling|lips swelling)\b/i, lang: 'en-IN', negatable: true },
  { label: 'fainting / unconsciousness', regex: /\b(fainted|fainting|passed out|unconscious|collapse|collapsed)\b/i, lang: 'en-IN', negatable: true },
  { label: 'stroke-like signs', regex: /\b(slurred speech|face drooping|one side weak|sudden weakness|cannot move arm)\b/i, lang: 'en-IN', negatable: true },
  { label: 'seizure / severe bleeding', regex: /\b(seizure|fits|convulsion|vomiting blood|coughing blood|heavy bleeding)\b/i, lang: 'en-IN', negatable: true },

  // Hindi (Devanagari & Romanised Hinglish)
  { label: 'सीने में दर्द (chest pain)', regex: /(सीने में (तेज )?दर्द|छाती में दर्द|seene mein (tez )?dard|chhati mein dard)/i, lang: 'hi-IN', negatable: true },
  { label: 'सांस न आना (inability to breathe)', regex: /(सांस नहीं आ रही|सांस न आना|saans nahi aa rahi|saans nahin aa rahi|saans ruk)/i, lang: 'hi-IN', negatable: false },
  { label: 'सांस लेने में तकलीफ (breathing trouble)', regex: /(सांस लेने में (?:कोई )?(दिक्कत|कठिनाई|तकलीफ)|सांस फूल|saans lene mein (?:koi )?(dikkat|takleef|kathinai)|saans phool)/i, lang: 'hi-IN', negatable: true },
  { label: 'गले/चेहरे पर सूजन (swelling)', regex: /(गले में सूजन|जीभ में सूजन|होंठ सूज|gale mein sujan|chehre par sujan)/i, lang: 'hi-IN', negatable: true },
  { label: 'बेहोशी (fainting)', regex: /(बेहोश|चक्कर आकर गिर|behosh|behoshi)/i, lang: 'hi-IN', negatable: true },

  // Kannada (Kannada script & Romanised Kanglish)
  { label: 'ಎದೆ ನೋವು (chest pain)', regex: /(ಎದೆ ನೋವು|ಎದೆಯಲ್ಲಿ ನೋವು|ede novu|edeyalli novu)/i, lang: 'kn-IN', negatable: true },
  { label: 'ಉಸಿರಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ (inability to breathe)', regex: /(ಉಸಿರಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ|ಉಸಿರು ಬರುತ್ತಿಲ್ಲ|usiru bartilla|usiraadalu aagtilla)/i, lang: 'kn-IN', negatable: false },
  { label: 'ಉಸಿರಾಟದ ತೊಂದರೆ (breathing trouble)', regex: /(ಉಸಿರಾಟದ ತೊಂದರೆ|ಉಸಿರು ಕಟ್ಟ|usiratada tondare|usiru katta)/i, lang: 'kn-IN', negatable: true },
  { label: 'ಮುಖ/ಗಂಟಲು ಊತ (swelling)', regex: /(ಗಂಟಲು ಊತ|ನಾಲಿಗೆ ಊತ|gantalu oota|naalige oota)/i, lang: 'kn-IN', negatable: true },
  { label: 'ಮೂರ್ಛೆ (fainting)', regex: /(ಮೂರ್ಛೆ|ಪ್ರಜ್ಞೆ ತಪ್ಪಿ|moorche|prajne tappi)/i, lang: 'kn-IN', negatable: true },
];

const NEGATION_PREFIX_PATTERNS = [
  /\b(no|not|never|without|don'?t have|do not have|didn'?t have|haven'?t had|none|denies)\b/i,
  /(नहीं|नही|कोई नहीं|बिना|nahi|nahin)/i,
  /(ಇಲ್ಲ|ಯಾವುದೇ ಇಲ್ಲ|illa|illave illa)/i,
];

const NEGATION_SUFFIX_PATTERNS = [
  /^\s*(?:है|हैं)?\s*(नहीं|नही|नहीं है|nahi|nahin|nahi hai|nahin hai)(?:\s|$|[.,!?।])/i,
  /^\s*(?:ಇದೆ)?\s*(ಇಲ್ಲ|illa)(?:\s|$|[.,!?।])/i,
  /^\s*(is not present|not present|absent)\b/i,
];

const AMBIGUITY_MARKERS = [
  /\b(maybe|might|not sure|unsure|don'?t know (?:if|whether)|unclear|possibly|sort of|kind of)\b/i,
  /(शायद|पता नहीं|पक्का नहीं|shayad|pata nahi)/i,
  /(ಬಹುಶಃ|ಗೊತ್ತಿಲ್ಲ|ಖಚಿತವಿಲ್ಲ|bahusha|gottilla)/i,
];

export const EMERGENCY_DETECTOR_DISCLAIMER =
  'Keyword warning logic is limited and is NOT clinically validated emergency triage. It may miss emergencies or trigger on unclear phrasing. If you feel seriously unwell, call 112 or seek emergency care immediately.';

function splitClauses(text: string): string[] {
  return text
    .split(/[,.;!?।]|\bbut\b|\bhowever\b|\balthough\b|\bलेकिन\b|\bपर\b|\bಆದರೆ\b/i)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function checkEmergencySignals(inputText: string): EmergencyCheckResult {
  const text = inputText.trim();
  if (!text) {
    return {
      triggered: false,
      ambiguous: false,
      matchedPhrases: [],
      negatedPhrases: [],
      ambiguousPhrases: [],
      languageDetected: 'en-IN',
      disclaimer: EMERGENCY_DETECTOR_DISCLAIMER,
    };
  }

  const clauses = splitClauses(text);
  const matchedPhrases: string[] = [];
  const negatedPhrases: string[] = [];
  const ambiguousPhrases: string[] = [];
  const languagesHit = new Set<SupportedLanguage>();

  for (const clause of clauses) {
    const clauseIsAmbiguous = AMBIGUITY_MARKERS.some((am) => am.test(clause));

    for (const pattern of URGENT_PATTERNS) {
      const match = clause.match(pattern.regex);
      if (!match || match.index === undefined) continue;

      const before = clause.slice(0, match.index);
      const after = clause.slice(match.index + match[0].length);

      // Strip ambiguity markers (e.g. "not sure", "पता नहीं", "pata nahi") before evaluating negation
      // so uncertainty tokens like "not" in "not sure" do not falsely negate an emergency phrase.
      let beforeForNegation = before;
      let afterForNegation = after;
      for (const am of AMBIGUITY_MARKERS) {
        const globalAm = new RegExp(am.source, am.flags.includes('g') ? am.flags : `${am.flags}g`);
        beforeForNegation = beforeForNegation.replace(globalAm, ' ');
        afterForNegation = afterForNegation.replace(globalAm, ' ');
      }

      const negatedBefore =
        pattern.negatable && NEGATION_PREFIX_PATTERNS.some((neg) => neg.test(beforeForNegation));
      const negatedAfter =
        pattern.negatable && NEGATION_SUFFIX_PATTERNS.some((neg) => neg.test(afterForNegation));

      if (negatedBefore || negatedAfter) {
        negatedPhrases.push(pattern.label);
      } else if (clauseIsAmbiguous) {
        ambiguousPhrases.push(pattern.label);
        languagesHit.add(pattern.lang);
      } else {
        matchedPhrases.push(pattern.label);
        languagesHit.add(pattern.lang);
      }
    }
  }

  const languageDetected: SupportedLanguage | 'mixed' =
    languagesHit.size > 1
      ? 'mixed'
      : languagesHit.size === 1
      ? Array.from(languagesHit)[0]
      : 'en-IN';

  return {
    triggered: matchedPhrases.length > 0,
    ambiguous: ambiguousPhrases.length > 0,
    matchedPhrases: Array.from(new Set(matchedPhrases)),
    negatedPhrases: Array.from(new Set(negatedPhrases)),
    ambiguousPhrases: Array.from(new Set(ambiguousPhrases)),
    languageDetected,
    disclaimer: EMERGENCY_DETECTOR_DISCLAIMER,
  };
}
