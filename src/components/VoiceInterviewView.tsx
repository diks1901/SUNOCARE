import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  ArrowLeft,
  SkipForward,
  Send,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { filterOutSuspectedMedicine } from '../domain/careRelay';
import { checkEmergencySignals } from '../domain/emergencyDetector';
import {
  formatSavedPrescriptionSchedule,
  resolveUniqueRegisteredMedicineMatch,
} from '../domain/medicineLinking';
import {
  detectSpeechSupport,
  doesAnswerIndicateMedicineChange,
  extractSeverityFromText,
  handleVoiceCaptureFailure,
  interpretConfirmationReply,
  isSkippedOrUnknownResponse,
  parseDateFromUtterance,
  parseMedicineUtterance,
  VoiceCaptureErrorReason,
} from '../domain/voiceParser';
import { TRANSLATIONS } from '../i18n/translations';
import {
  EmergencyCheckResult,
  RegisteredMedicine,
  SupportedLanguage,
  SymptomReport,
} from '../types/sunocare';

interface VoiceInterviewViewProps {
  caseId?: string;
  language: SupportedLanguage;
  patientName: string;
  medicines: RegisteredMedicine[];
  readAloudEnabled: boolean;
  onToggleReadAloud: () => void;
  onSaveReport: (report: SymptomReport) => void;
  onTriggerEmergencyAlert: (result: EmergencyCheckResult) => void;
  onOpenAdrReport: (reportId?: string) => void;
}

type InterviewStep =
  | 'medicine'
  | 'confirm-medicine'
  | 'timing-changes'
  | 'symptoms'
  | 'onset'
  | 'duration-frequency'
  | 'severity'
  | 'other-medicines'
  | 'comments'
  | 'review';

interface ChatTurn {
  id: string;
  speaker: 'assistant' | 'patient';
  text: string;
}

function looksLikeRepeatedMedicineAnswer(answer: string, originalStatement: string): boolean {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const incoming = normalize(answer);
  const original = normalize(originalStatement);
  if (!incoming || !original) return false;
  if (incoming === original) return true;

  const parsedIncoming = parseMedicineUtterance(answer);
  const parsedOriginal = parseMedicineUtterance(originalStatement);
  if (
    parsedIncoming.medicineName &&
    parsedOriginal.medicineName &&
    parsedIncoming.medicineName.toLowerCase() !== parsedOriginal.medicineName.toLowerCase()
  ) {
    return false;
  }

  const ignored = new Set([
    'i', 'we', 'am', 'are', 'the', 'a', 'an', 'my', 'take', 'taking',
    'medicine', 'tablet', 'per', 'day', 'daily', 'time', 'times',
  ]);
  const incomingTokens = new Set(incoming.split(' ').filter((token) => token && !ignored.has(token)));
  const originalTokens = new Set(original.split(' ').filter((token) => token && !ignored.has(token)));
  const overlap = [...incomingTokens].filter((token) => originalTokens.has(token)).length;
  const similarity = overlap / Math.max(1, Math.min(incomingTokens.size, originalTokens.size));
  if (similarity >= 0.7) return true;

  const hasSymptomDetail =
    /\b(pain|ache|swelling|swollen|dizz|nausea|vomit|rash|itch|breathless|fever|headache|weakness|diarrh|constipat|cough|bleed)\w*\b/i.test(answer);
  const repeatsFirstPersonDose =
    /\b(?:i|we)\s+(?:take|am taking)\b/i.test(answer) &&
    Boolean(
      parsedIncoming.strength &&
      parsedOriginal.strength &&
      parsedIncoming.strength === parsedOriginal.strength
    );
  return repeatsFirstPersonDose && !hasSymptomDetail;
}

const STEP_ORDER: InterviewStep[] = [
  'medicine',
  'confirm-medicine',
  'timing-changes',
  'symptoms',
  'onset',
  'duration-frequency',
  'severity',
  'other-medicines',
  'comments',
  'review',
];

function getStepPrompt(step: InterviewStep, language: SupportedLanguage, pendingSummary?: string): string {
  if (language === 'hi-IN') {
    const hi: Record<InterviewStep, string> = {
      medicine: 'अपनी दवा का नाम और खुराक बताएं (जैसे: "मैं रोज़ सुबह अम्लोडिपिन 5 मिलीग्राम लेती हूँ")।',
      'confirm-medicine': pendingSummary || 'क्या यह जानकारी सही है? हाँ या नहीं बोलें, या नीचे सुधार करें।',
      'timing-changes': 'आपने यह दवा कब शुरू की थी? क्या हाल ही में इसे दोबारा शुरू किया या खुराक बदली गई?',
      symptoms: 'आपने कौन-कौन से लक्षण महसूस किए हैं?',
      onset: 'ये लक्षण कब और किस समय शुरू हुए?',
      'duration-frequency': 'ये लक्षण कितनी देर रहे और कितनी बार होते हैं?',
      severity: 'आपके अनुसार यह परेशानी हल्की, मध्यम या तेज कैसी है?',
      'other-medicines': 'क्या आप इसके साथ कोई अन्य दवाएं या सप्लीमेंट ले रहे हैं?',
      comments: 'क्या कोई और बात है जो आप डॉक्टर को बताना चाहते हैं?',
      review: 'धन्यवाद। कृपया नीचे दिए गए सारांश की समीक्षा करें और अपनी रिपोर्ट सहेजें।',
    };
    return hi[step];
  }

  if (language === 'kn-IN') {
    const kn: Record<InterviewStep, string> = {
      medicine: 'ನಿಮ್ಮ ಔಷಧಿಯ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣವನ್ನು ತಿಳಿಸಿ (ಉದಾ: "ನಾನು ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ ಅಮ್ಲೋಡಿಪಿನ್ 5 ಮಿ.ಗ್ರಾಂ ತೆಗೆದುಕೊಳ್ಳುತ್ತೇನೆ").',
      'confirm-medicine': pendingSummary || 'ಈ ಮಾಹಿತಿ ಸರಿಯಾಗಿದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ, ಅಥವಾ ಕೆಳಗೆ ತಿದ್ದುಪಡಿ ಮಾಡಿ.',
      'timing-changes': 'ನೀವು ಈ ಔಷಧಿಯನ್ನು ಯಾವಾಗ ಪ್ರಾರಂಭಿಸಿದಿರಿ? ಇತ್ತೀಚೆಗೆ ಮರುಪ್ರಾರಂಭ ಅಥವಾ ಪ್ರಮಾಣ ಬದಲಾವಣೆ ಆಗಿದೆಯೇ?',
      symptoms: 'ನೀವು ಗಮನಿಸಿದ ಲಕ್ಷಣಗಳು ಯಾವುವು?',
      onset: 'ಈ ಲಕ್ಷಣಗಳು ಯಾವಾಗ ಮತ್ತು ಯಾವ ಸಮಯದಲ್ಲಿ ಪ್ರಾರಂಭವಾದವು?',
      'duration-frequency': 'ಈ ಲಕ್ಷಣಗಳು ಎಷ್ಟು ಕಾಲ ಇದ್ದವು ಮತ್ತು ಎಷ್ಟು ಬಾರಿ ಕಾಣಿಸುತ್ತವೆ?',
      severity: 'ನಿಮ್ಮ ಅನುಭವದಲ್ಲಿ ಇದರ ತೀವ್ರತೆ ಸೌಮ್ಯ, ಮಧ್ಯಮ ಅಥವಾ ತೀವ್ರವಾಗಿದೆಯೇ?',
      'other-medicines': 'ನೀವು ಬೇರೆ ಯಾವುದಾದರೂ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ?',
      comments: 'ವೈದ್ಯರಿಗೆ ತಿಳಿಸಲು ನೀವು ಬಯಸುವ ಇನ್ನಾವುದೇ ವಿವರಗಳಿವೆಯೇ?',
      review: 'ಧನ್ಯವಾದಗಳು. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಸಾರಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ನಿಮ್ಮ ವರದಿಯನ್ನು ಉಳಿಸಿ.',
    };
    return kn[step];
  }

  const en: Record<InterviewStep, string> = {
    medicine: 'Tell me the name of your medicine (for example: "I take Amlodipine five milligrams every morning").',
    'confirm-medicine': pendingSummary || 'Is that correct? Say Yes to confirm, or edit below.',
    'timing-changes': 'When did you start this medicine, and was it restarted or changed recently?',
    symptoms: 'Would you like to tell me about any symptoms you have noticed?',
    onset: 'When did the symptoms start (date and time of day)?',
    'duration-frequency': 'How long have the symptoms lasted, and how often do they happen?',
    severity: 'In your own words, how severe does it feel (Mild, Moderate, or Severe)?',
    'other-medicines': 'Are you taking any other medicines or supplements alongside this?',
    comments: 'Is there anything else you want your doctor or caregiver to know?',
    review: 'Thank you. Please review your answers below and save your draft report.',
  };
  return en[step];
}

export function VoiceInterviewView({
  caseId,
  language,
  patientName,
  medicines,
  readAloudEnabled,
  onToggleReadAloud,
  onSaveReport,
  onTriggerEmergencyAlert,
  onOpenAdrReport,
}: VoiceInterviewViewProps) {
  const t = TRANSLATIONS[language].voice;
  const speechSupport = detectSpeechSupport();

  const [step, setStep] = useState<InterviewStep>('medicine');
  const [textInput, setTextInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string>('');
  const [savedReportId, setSavedReportId] = useState<string | null>(null);

  const [draft, setDraft] = useState({
    suspectedMedicineId: null as string | null,
    suspectedMedicineName: '',
    parsedConfirmPrompt: '',
    patientOriginalStatement: '',
    patientReportedFrequency: '',
    patientReportedTiming: '',
    savedPrescriptionSchedule: '',
    medicineStartDate: '',
    medicineRestartDate: '',
    doseOrFormulationChanges: '',
    symptoms: [] as string[],
    symptomsSkipped: false,
    onsetDateTime: '',
    onsetSkipped: false,
    duration: '',
    durationSkipped: false,
    frequency: '',
    patientDescribedSeverity: 'Not specified' as 'Mild' | 'Moderate' | 'Severe' | 'Not specified',
    severityDescription: '',
    severitySkipped: false,
    otherMedicines: [] as string[],
    otherMedicinesSkipped: false,
    relevantComments: '',
  });

  const [transcript, setTranscript] = useState<ChatTurn[]>([
    {
      id: 'turn_init',
      speaker: 'assistant',
      text: getStepPrompt('medicine', language),
    },
  ]);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const lastLiveAlertKeyRef = useRef<string>('');

  const liveInputEmergency = checkEmergencySignals(textInput);
  const draftEmergency = checkEmergencySignals(
    [draft.symptoms.join(', '), draft.severityDescription, draft.relevantComments]
      .filter(Boolean)
      .join('. ')
  );

  useEffect(() => {
    const activeResult =
      liveInputEmergency.triggered || liveInputEmergency.ambiguous
        ? liveInputEmergency
        : draftEmergency.triggered || draftEmergency.ambiguous
        ? draftEmergency
        : null;

    if (!activeResult) {
      lastLiveAlertKeyRef.current = '';
      return;
    }

    const key = [
      ...activeResult.matchedPhrases,
      ...activeResult.ambiguousPhrases,
    ].join('|');
    if (key && key !== lastLiveAlertKeyRef.current) {
      lastLiveAlertKeyRef.current = key;
      onTriggerEmergencyAlert(activeResult);
    }
  }, [
    liveInputEmergency.triggered,
    liveInputEmergency.ambiguous,
    liveInputEmergency.matchedPhrases.join('|'),
    liveInputEmergency.ambiguousPhrases.join('|'),
    draftEmergency.triggered,
    draftEmergency.ambiguous,
    draftEmergency.matchedPhrases.join('|'),
    draftEmergency.ambiguousPhrases.join('|'),
    onTriggerEmergencyAlert,
  ]);

  const speakPrompt = (promptText: string) => {
    if (!readAloudEnabled || !speechSupport.synthesisSupported) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(promptText);
      utterance.lang = language;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore synthesis failure gracefully
    }
  };

  useEffect(() => {
    const prompt = getStepPrompt(step, language, draft.parsedConfirmPrompt);
    speakPrompt(prompt);
    return () => {
      if (speechSupport.synthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, language]);

  const appendAndAdvance = (patientAnswer: string, nextStep: InterviewStep, nextAssistantText?: string) => {
    const assistantMsg = nextAssistantText ?? getStepPrompt(nextStep, language);
    setTranscript((prev) => [
      ...prev,
      { id: `p_${Date.now()}`, speaker: 'patient', text: patientAnswer },
      { id: `a_${Date.now() + 1}`, speaker: 'assistant', text: assistantMsg },
    ]);
    setStep(nextStep);
    setTextInput('');
  };

  const handleAnswerSubmit = (rawAnswer: string) => {
    const answer = rawAnswer.trim();
    if (!answer) return;
    setVoiceNotice('');

    if (
      step !== 'medicine' &&
      step !== 'confirm-medicine' &&
      looksLikeRepeatedMedicineAnswer(answer, draft.patientOriginalStatement)
    ) {
      setVoiceNotice(
        'This sounds like the medicine statement repeated, not an answer to the current question. Please answer the question, edit the text, or choose Skip to leave it unknown. The interview has not advanced.'
      );
      return;
    }

    // Check emergency patterns with negation and ambiguity support on every utterance
    const emergencyResult = checkEmergencySignals(answer);
    if (emergencyResult.triggered || emergencyResult.ambiguous) {
      onTriggerEmergencyAlert(emergencyResult);
    }

    if (step === 'medicine') {
      const parsed = parseMedicineUtterance(answer);
      if (!parsed.medicineName) {
        setVoiceNotice(
          'I could not confidently identify the medicine name. Please correct the text below to the exact medicine name and strength, then press Send. The interview has not advanced.'
        );
        return;
      }
      const linkResolution = resolveUniqueRegisteredMedicineMatch(answer, medicines, caseId);
      const matchedRegistered = linkResolution.medicine;
      const medLabel =
        parsed.medicineName && parsed.strength
          ? `${parsed.medicineName} ${parsed.strength}`
          : parsed.medicineName || answer;
      const savedSchedule = matchedRegistered
        ? formatSavedPrescriptionSchedule(matchedRegistered)
        : '';
      const confirmPrompt =
        linkResolution.status === 'matched' && matchedRegistered
          ? `${parsed.confirmationSummary} Linked registered record: ${matchedRegistered.displayName} (ID: ${matchedRegistered.id}) — Saved schedule: ${savedSchedule}.`
          : linkResolution.status === 'ambiguous'
          ? `${parsed.confirmationSummary} Multiple registered records matched (${linkResolution.candidateIds.join(', ')}) — left unlinked until verified.`
          : `${parsed.confirmationSummary} Linked registered record: Not linked (no unique match).`;

      setDraft((prev) => ({
        ...prev,
        suspectedMedicineId: matchedRegistered?.id ?? null,
        suspectedMedicineName: medLabel,
        patientOriginalStatement: answer,
        patientReportedFrequency: parsed.frequency ?? '',
        patientReportedTiming: parsed.timing ?? '',
        savedPrescriptionSchedule: savedSchedule,
        medicineStartDate: matchedRegistered?.startDate ?? prev.medicineStartDate,
        parsedConfirmPrompt: confirmPrompt,
      }));
      appendAndAdvance(answer, 'confirm-medicine', confirmPrompt);
      return;
    }

    if (step === 'confirm-medicine') {
      const reply = interpretConfirmationReply(answer);
      if (reply === 'no') {
        const retryMsg = getStepPrompt('medicine', language);
        setTranscript((prev) => [
          ...prev,
          { id: `p_${Date.now()}`, speaker: 'patient', text: answer },
          { id: `a_${Date.now() + 1}`, speaker: 'assistant', text: `No problem. ${retryMsg}` },
        ]);
        setStep('medicine');
        setTextInput('');
        return;
      }
      if (reply === 'unclear') {
        setVoiceNotice(
          'I did not receive a clear Yes or No. Please use the Yes or No confirmation buttons. If the medicine details are wrong, choose No and correct the medicine before continuing.'
        );
        return;
      }
      appendAndAdvance(answer, 'timing-changes');
      return;
    }

    if (step === 'timing-changes') {
      if (isSkippedOrUnknownResponse(answer)) {
        appendAndAdvance(answer, 'symptoms');
        return;
      }
      const parsedDate = parseDateFromUtterance(answer);
      const hasChange = doesAnswerIndicateMedicineChange(answer);
      const timingFreqParsed = parseMedicineUtterance(answer);
      setDraft((prev) => ({
        ...prev,
        medicineStartDate: parsedDate ?? (prev.medicineStartDate || answer),
        doseOrFormulationChanges: hasChange ? answer : prev.doseOrFormulationChanges,
        patientReportedFrequency:
          prev.patientReportedFrequency || timingFreqParsed.frequency || '',
      }));
      appendAndAdvance(answer, 'symptoms');
      return;
    }

    if (step === 'symptoms') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({
          ...prev,
          symptoms: [],
          symptomsSkipped: true,
        }));
        appendAndAdvance(answer, 'onset');
        return;
      }
      const items = answer
        .split(/,|;|\band\b/i)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !isSkippedOrUnknownResponse(s));
      setDraft((prev) => ({
        ...prev,
        symptoms: items,
        symptomsSkipped: items.length === 0,
      }));
      appendAndAdvance(answer, 'onset');
      return;
    }

    if (step === 'onset') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({ ...prev, onsetDateTime: '', onsetSkipped: true }));
        appendAndAdvance(answer, 'duration-frequency');
        return;
      }
      setDraft((prev) => ({ ...prev, onsetDateTime: answer, onsetSkipped: false }));
      appendAndAdvance(answer, 'duration-frequency');
      return;
    }

    if (step === 'duration-frequency') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({
          ...prev,
          duration: '',
          frequency: '',
          durationSkipped: true,
        }));
        appendAndAdvance(answer, 'severity');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        duration: answer,
        frequency: answer,
        durationSkipped: false,
      }));
      appendAndAdvance(answer, 'severity');
      return;
    }

    if (step === 'severity') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({
          ...prev,
          patientDescribedSeverity: 'Not specified',
          severityDescription: '',
          severitySkipped: true,
        }));
        appendAndAdvance(answer, 'other-medicines');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        patientDescribedSeverity: extractSeverityFromText(answer),
        severityDescription: answer,
        severitySkipped: false,
      }));
      appendAndAdvance(answer, 'other-medicines');
      return;
    }

    if (step === 'other-medicines') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({
          ...prev,
          otherMedicines: [],
          otherMedicinesSkipped: true,
        }));
        appendAndAdvance(answer, 'comments');
        return;
      }
      if (/^(no|none|no\s+other\s+medicines?)$/i.test(answer)) {
        setDraft((prev) => ({
          ...prev,
          otherMedicines: [],
          otherMedicinesSkipped: false,
        }));
        appendAndAdvance(answer, 'comments');
        return;
      }
      const others = answer
        .split(/,|;/)
        .map((s) => s.trim())
        .filter(Boolean);
      setDraft((prev) => ({
        ...prev,
        otherMedicines: others,
        otherMedicinesSkipped: false,
      }));
      appendAndAdvance(answer, 'comments');
      return;
    }

    if (step === 'comments') {
      if (isSkippedOrUnknownResponse(answer)) {
        setDraft((prev) => ({ ...prev, relevantComments: '' }));
        appendAndAdvance(answer, 'review');
        return;
      }
      setDraft((prev) => ({ ...prev, relevantComments: answer }));
      appendAndAdvance(answer, 'review');
    }
  };

  const handleStartVoice = () => {
    setVoiceNotice('');
    if (!speechSupport.recognitionSupported) {
      const fallback = handleVoiceCaptureFailure('unsupported-browser');
      setVoiceNotice(fallback.userMessage);
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<(ArrayLike<{ transcript: string }> & { isFinal?: boolean })>; resultIndex?: number }) => void) | null;
          onerror: ((ev: { error: string }) => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<(ArrayLike<{ transcript: string }> & { isFinal?: boolean })>; resultIndex?: number }) => void) | null;
          onerror: ((ev: { error: string }) => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!SpeechRec) return;

      const recognition = new SpeechRec();
      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const finalChunks: string[] = [];
        const startIndex = event.resultIndex ?? 0;
        for (let i = startIndex; i < event.results.length; i += 1) {
          const resultItem = event.results[i];
          const chunk = resultItem?.[0]?.transcript?.trim() ?? '';
          if (resultItem?.isFinal && chunk) {
            finalChunks.push(chunk);
          }
        }
        const finalTranscript = finalChunks.join(' ').trim();
        if (!finalTranscript) {
          return;
        }

        // Never auto-submit speech: let the patient review and correct the transcript first.
        setTextInput(finalTranscript);
        setVoiceNotice(
          'Speech captured. Review and correct the text below, then press Send. SUNOCARE will not submit a transcript automatically.'
        );

        const liveCheck = checkEmergencySignals(finalTranscript);
        if (liveCheck.triggered || liveCheck.ambiguous) {
          const key = [...liveCheck.matchedPhrases, ...liveCheck.ambiguousPhrases].join('|');
          if (key !== lastLiveAlertKeyRef.current) {
            lastLiveAlertKeyRef.current = key;
            onTriggerEmergencyAlert(liveCheck);
          }
        }
      };

      recognition.onerror = (event) => {
        const mapReason = (err: string): VoiceCaptureErrorReason => {
          if (err === 'not-allowed' || err === 'service-not-allowed') return 'permission-denied';
          if (err === 'no-speech') return 'no-speech';
          if (err === 'audio-capture') return 'audio-capture';
          if (err === 'network') return 'network';
          if (err === 'aborted') return 'interrupted';
          return 'unknown';
        };
        const fallback = handleVoiceCaptureFailure(mapReason(event.error));
        setVoiceNotice(fallback.userMessage);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      const fallback = handleVoiceCaptureFailure('unknown');
      setVoiceNotice(fallback.userMessage);
      setIsListening(false);
    }
  };

  const handleStopVoice = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const handleBack = () => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx > 0) {
      setStep(STEP_ORDER[idx - 1]);
    }
  };

  const handleSkip = () => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx < STEP_ORDER.length - 1) {
      setDraft((prev) => {
        if (step === 'medicine') {
          return {
            ...prev,
            suspectedMedicineId: null,
            suspectedMedicineName: '',
            patientOriginalStatement: '',
            patientReportedFrequency: '',
            patientReportedTiming: '',
            savedPrescriptionSchedule: '',
          };
        }
        if (step === 'symptoms') return { ...prev, symptoms: [], symptomsSkipped: true };
        if (step === 'onset') return { ...prev, onsetDateTime: '', onsetSkipped: true };
        if (step === 'duration-frequency') {
          return { ...prev, duration: '', frequency: '', durationSkipped: true };
        }
        if (step === 'severity') {
          return {
            ...prev,
            patientDescribedSeverity: 'Not specified',
            severityDescription: '',
            severitySkipped: true,
          };
        }
        if (step === 'other-medicines') {
          return { ...prev, otherMedicines: [], otherMedicinesSkipped: true };
        }
        if (step === 'comments') return { ...prev, relevantComments: '' };
        return prev;
      });
      const nextStep = STEP_ORDER[idx + 1];
      appendAndAdvance('(Skipped — marked as unknown / not provided)', nextStep);
    }
  };

  const handleSaveInterviewReport = () => {
    const now = new Date().toISOString();
    const suspectedMed = draft.suspectedMedicineId
      ? medicines.find((m) => m.id === draft.suspectedMedicineId)
      : undefined;

    const unknowns: string[] = [];
    if (!draft.medicineStartDate) unknowns.push('Medicine start date: Unknown / Not provided');
    if (draft.symptoms.length === 0) unknowns.push('Symptoms: Unknown / Not provided');
    if (!draft.onsetDateTime) unknowns.push('Symptom onset: Unknown / Not provided');
    if (!draft.duration) unknowns.push('Symptom duration: Unknown / Not provided');
    if (draft.otherMedicinesSkipped) {
      unknowns.push('Other concomitant medicines: Unknown / Not provided (question skipped in interview)');
    }
    if (
      draft.patientReportedFrequency &&
      draft.savedPrescriptionSchedule &&
      draft.patientReportedFrequency.toLowerCase() !== draft.savedPrescriptionSchedule.toLowerCase()
    ) {
      unknowns.push(
        `Verify dosing schedule difference: patient-reported "${draft.patientReportedFrequency}" (unverified) vs saved prescription "${draft.savedPrescriptionSchedule}"`
      );
    }

    const baseDraftReport: SymptomReport = {
      id: `rep_${Date.now()}`,
      caseId,
      reportSource: 'voice-interview',
      patientDisplayName: patientName || 'Patient',
      suspectedMedicineId: draft.suspectedMedicineId,
      suspectedMedicineName: draft.suspectedMedicineName || 'Not specified',
      patientOriginalStatement: draft.patientOriginalStatement || undefined,
      patientReportedFrequency: draft.patientReportedFrequency || undefined,
      patientReportedFrequencyVerified: draft.patientReportedFrequency ? false : undefined,
      patientReportedTiming: draft.patientReportedTiming || undefined,
      savedPrescriptionSchedule: draft.savedPrescriptionSchedule || undefined,
      medicineStartDate: draft.medicineStartDate,
      medicineRestartDate: draft.medicineRestartDate,
      doseOrFormulationChanges: draft.doseOrFormulationChanges,
      symptoms: draft.symptoms,
      symptomsSkipped: draft.symptomsSkipped,
      reportedInterviewSymptoms: [...draft.symptoms],
      onsetDateTime: draft.onsetDateTime,
      onsetSkipped: draft.onsetSkipped,
      duration: draft.duration,
      durationSkipped: draft.durationSkipped,
      frequency: draft.frequency,
      patientDescribedSeverity: draft.patientDescribedSeverity,
      severityDescription: draft.severityDescription,
      severitySkipped: draft.severitySkipped,
      otherMedicines: [],
      otherMedicinesSkipped: draft.otherMedicinesSkipped,
      relevantComments: draft.relevantComments,
      unknowns,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    const newReport: SymptomReport = {
      ...baseDraftReport,
      otherMedicines: draft.otherMedicinesSkipped
        ? []
        : filterOutSuspectedMedicine(draft.otherMedicines, baseDraftReport, suspectedMed),
    };

    onSaveReport(newReport);
    setSavedReportId(newReport.id);
  };

  const currentPrompt = getStepPrompt(step, language, draft.parsedConfirmPrompt);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{t.title}</h1>
            <p className="mt-1 text-base text-slate-700">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onToggleReadAloud}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 ${
              readAloudEnabled
                ? 'border-[#0F5C5E] bg-[#0F5C5E]/10 text-[#0F5C5E]'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {t.readAloudToggle}: {readAloudEnabled ? 'On' : 'Off'}
            </span>
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 max-h-80 overflow-y-auto">
          {transcript.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${turn.speaker === 'patient' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-base leading-relaxed ${
                  turn.speaker === 'patient'
                    ? 'bg-[#0F5C5E] text-white'
                    : 'border border-slate-200 bg-white text-slate-900'
                }`}
              >
                <span className="block text-xs font-semibold opacity-75">
                  {turn.speaker === 'patient' ? 'You' : 'SUNOCARE'}
                </span>
                {turn.text}
              </div>
            </div>
          ))}
        </div>

        {step !== 'review' ? (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {!isListening ? (
                <button
                  type="button"
                  onClick={handleStartVoice}
                  className="inline-flex min-h-[54px] items-center gap-2.5 rounded-xl bg-[#0F5C5E] px-6 py-3 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
                >
                  <Mic className="h-5 w-5" aria-hidden="true" />
                  <span>{t.speakButton}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopVoice}
                  className="inline-flex min-h-[54px] items-center gap-2.5 rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                >
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {t.listeningLabel} · {t.stopListening}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => speakPrompt(currentPrompt)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t.repeatQuestion}</span>
              </button>

              <button
                type="button"
                onClick={handleBack}
                disabled={step === 'medicine'}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t.backButton}</span>
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                <span>{t.skipButton}</span>
              </button>
            </div>

            {step === 'confirm-medicine' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAnswerSubmit('Yes')}
                  className="min-h-[44px] rounded-xl border border-[#0F5C5E] bg-[#0F5C5E]/10 px-4 py-2 text-sm font-semibold text-[#0F5C5E] hover:bg-[#0F5C5E]/20 whitespace-nowrap"
                >
                  Yes, that is correct
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerSubmit('No')}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  No, let me correct it
                </button>
              </div>
            )}

            {voiceNotice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
                <p>{voiceNotice}</p>
              </div>
            )}

            {(liveInputEmergency.triggered ||
              liveInputEmergency.ambiguous ||
              draftEmergency.triggered ||
              draftEmergency.ambiguous) && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950"
                role="alert"
              >
                <div className="space-y-1">
                  <p className="font-semibold">
                    {(liveInputEmergency.triggered || draftEmergency.triggered)
                      ? `Urgent symptom phrase detected in current draft/transcript: ${Array.from(
                          new Set([
                            ...liveInputEmergency.matchedPhrases,
                            ...draftEmergency.matchedPhrases,
                          ])
                        ).join(', ')}`
                      : `Uncertain urgent symptom phrase in current draft/transcript: ${Array.from(
                          new Set([
                            ...liveInputEmergency.ambiguousPhrases,
                            ...draftEmergency.ambiguousPhrases,
                          ])
                        ).join(', ')}`}
                  </p>
                  <p className="text-xs text-red-900">
                    Keyword detection is not clinically validated triage and may miss emergencies.
                  </p>
                </div>
                <a
                  href="tel:112"
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                >
                  Call 112 (Emergency)
                </a>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnswerSubmit(textInput);
              }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={t.textFallbackPlaceholder}
                aria-label={t.textFallbackPlaceholder}
                className="min-h-[50px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t.sendTextButton}</span>
              </button>
            </form>

            <p className="text-xs text-slate-500">{t.noSymptomNotice}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-[#FAF9F6] p-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Interview Summary (Editable in ADR Report Builder)
            </h2>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Medicine discussed</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.suspectedMedicineName || 'Not specified'}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    {draft.suspectedMedicineId
                      ? `(Linked ID: ${draft.suspectedMedicineId})`
                      : '(Not linked to a registered entry)'}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Start date / Changes</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.medicineStartDate || 'Unknown / Not provided'}
                  {draft.doseOrFormulationChanges ? ` · ${draft.doseOrFormulationChanges}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Patient-reported frequency (unverified)</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.patientReportedFrequency
                    ? `${draft.patientReportedFrequency} (patient-reported, unverified)`
                    : 'Unavailable / Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Saved prescription schedule (registered record)</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.savedPrescriptionSchedule ||
                    (draft.suspectedMedicineId
                      ? 'Unavailable (not recorded on linked medicine record)'
                      : 'Unavailable (no linked medicine record)')}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Patient-reported symptoms</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.symptoms.length > 0 ? draft.symptoms.join(', ') : 'Unknown / Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Symptom onset & Duration</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.onsetDateTime || 'Unknown / Not provided'} ·{' '}
                  {draft.duration || 'Unknown / Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Severity</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.patientDescribedSeverity}
                  {draft.severityDescription ? ` (${draft.severityDescription})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Other concomitant medicines</dt>
                <dd className="font-semibold text-slate-900">
                  {draft.otherMedicinesSkipped
                    ? 'Unknown / Not provided'
                    : draft.otherMedicines.join(', ') || 'None noted'}
                </dd>
              </div>
            </dl>

            {savedReportId ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  <span className="font-semibold">
                    Draft ADR report and timeline entry saved locally.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAdrReport(savedReportId)}
                  className="min-h-[44px] rounded-xl bg-[#0F5C5E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
                >
                  Open ADR Report Builder
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Back to Edit
                </button>
                <button
                  type="button"
                  onClick={handleSaveInterviewReport}
                  className="min-h-[48px] rounded-xl bg-[#0F5C5E] px-6 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
                >
                  Save to Report & Timeline
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
