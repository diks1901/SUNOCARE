import {
  resolveCanonicalIngredientsFromText,
  searchMedicineCatalogue,
} from '../data/medicineCatalogue';
import { CatalogueMedicine } from '../types/sunocare';

export interface ParsedMedicineUtterance {
  rawText: string;
  medicineName: string | null;
  matchedCatalogue: CatalogueMedicine | null;
  strength: string | null;
  frequency: string | null;
  timing: string | null;
  confirmationSummary: string;
}

export interface SpeechSupportStatus {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
}

export type VoiceCaptureErrorReason =
  | 'unsupported-browser'
  | 'permission-denied'
  | 'no-speech'
  | 'audio-capture'
  | 'network'
  | 'interrupted'
  | 'unknown';

export interface VoiceFallbackOutcome {
  useTextFallback: boolean;
  shouldTreatAsNoSymptoms: false;
  userMessage: string;
}

const WORD_NUMBERS: Record<string, string> = {
  one: '1',
  two: '2',
  two_point_five: '2.5',
  five: '5',
  ten: '10',
  twenty: '20',
  forty: '40',
  fifty: '50',
  eighty: '80',
  hundred: '100',
  'five hundred': '500',
  'one thousand': '1000',
  पांच: '5',
  पाँच: '5',
  दस: '10',
  बीस: '20',
  पचास: '50',
  पाँच_सौ: '500',
  ಐದು: '5',
  ಹತ್ತು: '10',
  ಇಪ್ಪತ್ತು: '20',
};

export function detectSpeechSupport(): SpeechSupportStatus {
  if (typeof window === 'undefined') {
    return { recognitionSupported: false, synthesisSupported: false };
  }
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
    speechSynthesis?: unknown;
  };
  return {
    recognitionSupported: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    synthesisSupported: Boolean(win.speechSynthesis),
  };
}

export function handleVoiceCaptureFailure(reason: VoiceCaptureErrorReason): VoiceFallbackOutcome {
  const messages: Record<VoiceCaptureErrorReason, string> = {
    'unsupported-browser':
      'Voice recognition is not supported in this browser. Please type or edit your answer below—your symptoms and details still matter.',
    'permission-denied':
      'Microphone access was denied or blocked. You can type your response below or allow microphone access in your browser settings.',
    'no-speech':
      'No clear voice input was heard (background noise or silence). Please try speaking again or type your answer directly below.',
    'audio-capture':
      'No microphone was detected. Please type your response in the text box below.',
    network:
      'Voice service had a connection issue. Please type your response below so nothing is missed.',
    interrupted:
      'Recording was stopped early. You can speak again or finish typing your response below.',
    unknown:
      'Could not complete voice capture. Please type or edit your response below.',
  };

  return {
    useTextFallback: true,
    shouldTreatAsNoSymptoms: false,
    userMessage: messages[reason],
  };
}

function normalizeSpokenNumbers(text: string): string {
  let result = text.toLowerCase();
  result = result.replace(/\bfive hundred\b/gi, '500');
  result = result.replace(/\bone thousand\b/gi, '1000');
  result = result.replace(/\btwo point five\b/gi, '2.5');
  for (const [word, digit] of Object.entries(WORD_NUMBERS)) {
    if (!word.includes(' ') && !word.includes('_')) {
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      result = result.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'gi'), `$1${digit}`);
    }
  }
  return result;
}

export function parseMedicineUtterance(rawText: string): ParsedMedicineUtterance {
  const normalized = normalizeSpokenNumbers(rawText);

  const strengthMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|milligram|मिग्रा|एमजी|ಮಿ\.ಗ್ರಾಂ)/i);
  const strength = strengthMatch ? `${strengthMatch[1]} mg` : null;

  let frequency: string | null = null;
  if (/(once daily|once a day|(?:one|1)\s+time(?:\s+(?:a|per)\s+day|\s+daily)?|\b1x(?:\s+(?:a|per)\s+day|\s+daily)?\b|\bonce\b|\bod\b|\bo\.d\.|every morning|every night|every evening|रोज़ एक बार|दिन में एक बार|ದಿನಕ್ಕೆ ಒಂದು ಬಾರಿ)/i.test(normalized)) {
    frequency = 'Once daily';
  } else if (/(twice daily|twice a day|(?:two|2)\s+times(?:\s+(?:a|per)\s+day|\s+daily)?|\b2x(?:\s+(?:a|per)\s+day|\s+daily)?\b|\btwice\b|\bbd\b|\bb\.d\.|\b1-0-1\b|morning and night|morning and evening|दिन में दो बार|ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ)/i.test(normalized)) {
    frequency = 'Twice daily';
  } else if (/(thrice|(?:three|3)\s+times(?:\s+(?:a|per)\s+day|\s+daily)?|\b3x(?:\s+(?:a|per)\s+day|\s+daily)?\b|\btds\b|\b1-1-1\b|तीन बार|ಮೂರು ಬಾರಿ)/i.test(normalized)) {
    frequency = 'Three times daily';
  }

  let timing: string | null = null;
  if (/(morning|सुबह|ಬೆಳಿಗ್ಗೆ)/i.test(normalized)) {
    timing = 'Morning';
  } else if (/(night|bedtime|evening|रात|शाम|ರಾತ್ರಿ|ಸಂಜೆ)/i.test(normalized)) {
    timing = 'Evening / Night';
  }
  if (/(after food|after meal|with food|खाने के बाद|ಊಟದ ನಂತರ)/i.test(normalized)) {
    timing = timing ? `${timing}, after food` : 'After food';
  } else if (/(before food|empty stomach|खाली पेट|ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ)/i.test(normalized)) {
    timing = timing ? `${timing}, before food` : 'Before food';
  }

  const resolvedIngredients = resolveCanonicalIngredientsFromText(normalized);
  const searchResults = searchMedicineCatalogue(normalized);
  const matchedCatalogue = searchResults.length > 0 ? searchResults[0] : null;
  const medicineName =
    matchedCatalogue?.genericName ??
    (resolvedIngredients.length > 0 ? resolvedIngredients.map((i) => i.canonicalName).join(' + ') : null);

  const summaryParts: string[] = [];
  if (medicineName) summaryParts.push(medicineName);
  if (strength) summaryParts.push(strength);
  if (frequency) summaryParts.push(frequency);
  if (timing) summaryParts.push(`(${timing})`);

  const confirmationSummary =
    summaryParts.length > 0
      ? `I heard ${summaryParts.join(', ')}. Is that correct?`
      : 'I could not identify a specific medicine name or dose from that. Please confirm or type the medicine name below.';

  return {
    rawText,
    medicineName,
    matchedCatalogue,
    strength,
    frequency,
    timing,
    confirmationSummary,
  };
}

export function interpretConfirmationReply(text: string): 'yes' | 'no' | 'unclear' {
  const t = text.toLowerCase().trim();
  if (/^(yes|yeah|yep|correct|right|ok|okay|haan|ha|जी|हाँ|हां|सही|ಹೌದು|ಸರಿ)\b/i.test(t)) {
    return 'yes';
  }
  if (/^(no|nope|wrong|incorrect|nahi|nahin|नहीं|नही|गलत|ಇಲ್ಲ|ತಪ್ಪು)\b/i.test(t)) {
    return 'no';
  }
  return 'unclear';
}

export function extractSeverityFromText(text: string): 'Mild' | 'Moderate' | 'Severe' | 'Not specified' {
  const t = text.toLowerCase();
  if (/(severe|very bad|unbearable|intense|तेज|गंभीर|ज्यादा|ತೀವ್ರ|ಹೆಚ್ಚು)/i.test(t)) return 'Severe';
  if (/(moderate|medium|noticeable|मध्यम|ठीक-ठाक|ಮಧ್ಯಮ)/i.test(t)) return 'Moderate';
  if (/(mild|slight|little|हल्का|थोड़ा|ಸೌಮ್ಯ|ಸ್ವಲ್ಪ)/i.test(t)) return 'Mild';
  return 'Not specified';
}

const MONTH_MAP: Record<string, string> = {
  january: '01',
  jan: '01',
  february: '02',
  feb: '02',
  march: '03',
  mar: '03',
  april: '04',
  apr: '04',
  may: '05',
  june: '06',
  jun: '06',
  july: '07',
  jul: '07',
  august: '08',
  aug: '08',
  september: '09',
  sep: '09',
  sept: '09',
  october: '10',
  oct: '10',
  november: '11',
  nov: '11',
  december: '12',
  dec: '12',
};

export function parseDateFromUtterance(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const dmyText = trimmed.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-zA-Z]+),?\s+(\d{4})\b/i
  );
  if (dmyText) {
    const day = dmyText[1].padStart(2, '0');
    const month = MONTH_MAP[dmyText[2].toLowerCase()];
    const year = dmyText[3];
    if (month && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  const mdyText = trimmed.match(
    /\b([a-zA-Z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i
  );
  if (mdyText) {
    const month = MONTH_MAP[mdyText[1].toLowerCase()];
    const day = mdyText[2].padStart(2, '0');
    const year = mdyText[3];
    if (month && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  const slashMatch = trimmed.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  return null;
}

export function isSkippedOrUnknownResponse(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return true;
  if (t.includes('skipped — marked as unknown')) return true;
  return /^(skip|skipped|unknown|not\s+known|not\s+provided|not\s+applicable|don'?t\s+know|do\s+not\s+know|not\s+sure|unsure|n\/?a)$/i.test(
    t
  );
}

export function doesAnswerIndicateMedicineChange(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return false;
  if (/\b(no\s+change|no\s+changes|unchanged|not\s+changed|none)\b/i.test(t)) return false;
  return /\b(restart|restarted|changed|change|increased|decreased|reduced|stopped|switched|added|substituted|modified|new\s+dose|brand\s+change)\b/i.test(
    t
  );
}
