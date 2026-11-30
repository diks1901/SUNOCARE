import { SupportedLanguage } from '../types/sunocare';

export interface TranslationBundle {
  tagline: string;
  nav: {
    dashboard: string;
    medicines: string;
    doseguard: string;
    voice: string;
    timeline: string;
    report: string;
    carerelay: string;
    privacy: string;
  };
  urgentHelpButton: string;
  demoBanner: string;
  exitDemo: string;
  onboarding: {
    heading: string;
    subheading: string;
    roleLabel: string;
    rolePatient: string;
    roleCaregiver: string;
    languageLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    safetyTitle: string;
    safetyPoints: string[];
    consentCheckbox: string;
    startPersonal: string;
    loadDemoTitle: string;
    loadDemoDesc: string;
    loadDemoButton: string;
  };
  dashboard: {
    welcomePrefix: string;
    heroTitle: string;
    heroDesc: string;
    talkButton: string;
    searchPlaceholder: string;
    searchButton: string;
    statMedicines: string;
    statOverlaps: string;
    statReports: string;
    statTimeline: string;
    quickAddMedicine: string;
    quickCheckSafety: string;
    quickViewReports: string;
    recentTimelineTitle: string;
    noTimelineYet: string;
  };
  voice: {
    title: string;
    subtitle: string;
    speakButton: string;
    listeningLabel: string;
    stopListening: string;
    readAloudToggle: string;
    repeatQuestion: string;
    backButton: string;
    skipButton: string;
    textFallbackPlaceholder: string;
    sendTextButton: string;
    noSymptomNotice: string;
  };
  emergency: {
    modalTitle: string;
    call112: string;
    warningSignsTitle: string;
    warningSigns: string[];
    limitationsNote: string;
    noDispatchNote: string;
    closeButton: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  'en-IN': {
    tagline: 'Your Voice. Your Medicines. Your Safety.',
    nav: {
      dashboard: 'Dashboard',
      medicines: 'Medicines',
      doseguard: 'DoseGuard',
      voice: 'Voice Interview',
      timeline: 'Timeline',
      report: 'ADR Report',
      carerelay: 'CareRelay',
      privacy: 'Privacy & Data',
    },
    urgentHelpButton: 'Urgent Help · 112',
    demoBanner: 'Fictional Demo Case Active — kept strictly separate from personal records.',
    exitDemo: 'Exit Demo',
    onboarding: {
      heading: 'Understand your medicines. Organise your symptoms clearly.',
      subheading:
        'Speak naturally in English, Hindi, or Kannada to record your medicines, review documented medicine information, and prepare a clear summary for your healthcare professional.',
      roleLabel: 'Who is using SUNOCARE today?',
      rolePatient: 'Patient (managing my own medicines)',
      roleCaregiver: 'Family Caregiver (helping a loved one)',
      languageLabel: 'Preferred language',
      nameLabel: 'Your name or initials (optional)',
      namePlaceholder: 'e.g., Asha Devi or A.D.',
      safetyTitle: 'Important medical & privacy notice before you begin',
      safetyPoints: [
        'SUNOCARE is a medicine information and symptom reporting assistant — it is NOT a doctor.',
        'It does NOT diagnose any medical condition or establish that a medicine caused a symptom.',
        'It does NOT prescribe, start, stop, or adjust any medication.',
        'All records in this prototype stay locally in your browser (not encrypted medical storage). Do not enter sensitive real medical records.',
      ],
      consentCheckbox:
        'I understand that SUNOCARE does not provide medical diagnosis or prescribing advice, and that records are stored locally in this browser.',
      startPersonal: 'Continue to My Space',
      loadDemoTitle: 'Explore with a Fictional Demo Case',
      loadDemoDesc:
        'Load sample fictional medicines and a suspected reaction draft to try DoseGuard, Voice Interview, Timeline, and CareRelay without entering personal details.',
      loadDemoButton: 'Load Fictional Demo Case',
    },
    dashboard: {
      welcomePrefix: 'Hello',
      heroTitle: 'Speak naturally about your medicines and how you feel.',
      heroDesc:
        'Use voice or text to record symptoms, check for overlapping ingredients across prescriptions, and prepare an organised summary for your doctor or caregiver.',
      talkButton: 'Talk to SUNOCARE',
      searchPlaceholder: 'Search medicine name, brand, or ingredient (e.g., Amlodipine, Glycomet)...',
      searchButton: 'Search Medicines',
      statMedicines: 'Registered Medicines',
      statOverlaps: 'Possible Ingredient Overlaps',
      statReports: 'Pending / Draft Reports',
      statTimeline: 'Timeline Events',
      quickAddMedicine: 'Add or Scan Medicine',
      quickCheckSafety: 'Review DoseGuard Checks',
      quickViewReports: 'Open ADR Report Builder',
      recentTimelineTitle: 'Recent Timeline Events',
      noTimelineYet: 'No timeline events recorded yet. Register a medicine or start a guided voice interview.',
    },
    voice: {
      title: 'Guided Voice Interview',
      subtitle: 'Answer step by step by speaking or typing. You can confirm, edit, repeat, go back, or skip at any time.',
      speakButton: 'Tap to Speak',
      listeningLabel: 'Listening...',
      stopListening: 'Stop Listening',
      readAloudToggle: 'Read Questions Aloud',
      repeatQuestion: 'Repeat Question',
      backButton: 'Back',
      skipButton: 'Skip',
      textFallbackPlaceholder: 'Or type / edit your answer here...',
      sendTextButton: 'Submit Answer',
      noSymptomNotice:
        'If voice capture fails or hears nothing, SUNOCARE never treats that as "no symptoms." Please use the text box below.',
    },
    emergency: {
      modalTitle: 'Urgent Medical Help — Call 112 (India)',
      call112: 'Call 112 Now',
      warningSignsTitle: 'Seek immediate emergency care if you or the person you care for has:',
      warningSigns: [
        'Chest pain, pressure, or tightness',
        'Trouble breathing, gasping, or sudden shortness of breath',
        'Swelling of the face, lips, tongue, or throat',
        'Fainting, collapse, or sudden confusion / slurred speech',
        'Severe allergic reaction, seizure, or heavy bleeding',
      ],
      limitationsNote:
        'Important: Automated keyword detection is limited warning logic, NOT validated medical triage, and may not recognise every emergency. Never delay emergency care to finish an interview or report.',
      noDispatchNote:
        'SUNOCARE cannot dispatch ambulances or transmit your GPS location to emergency responders. Dial 112 directly from your phone.',
      closeButton: 'Return to SUNOCARE',
    },
  },
  'hi-IN': {
    tagline: 'आपकी आवाज़। आपकी दवाइयाँ। आपकी सुरक्षा।',
    nav: {
      dashboard: 'होम',
      medicines: 'दवाइयाँ',
      doseguard: 'डोज़गार्ड',
      voice: 'वॉइस इंटरव्यू',
      timeline: 'टाइमलाइन',
      report: 'रिपोर्ट बिल्डर',
      carerelay: 'केयररिले शेयर',
      privacy: 'गोपनीयता व डेटा',
    },
    urgentHelpButton: 'आपातकालीन मदद · 112',
    demoBanner: 'काल्पनिक डेमो केस सक्रिय है — यह आपके निजी रिकॉर्ड से पूरी तरह अलग है।',
    exitDemo: 'डेमो बंद करें',
    onboarding: {
      heading: 'अपनी दवाइयों को समझें। अपने लक्षणों को स्पष्ट रूप से दर्ज करें।',
      subheading:
        'अंग्रेज़ी, हिन्दी या कन्नड़ में स्वाभाविक रूप से बोलकर अपनी दवाइयाँ दर्ज करें, आधिकारिक दवा जानकारी पढ़ें और डॉक्टर के लिए स्पष्ट सारांश तैयार करें।',
      roleLabel: 'आज SUNOCARE का उपयोग कौन कर रहा है?',
      rolePatient: 'मरीज़ (मैं अपनी दवाइयों के लिए उपयोग कर रहा/रही हूँ)',
      roleCaregiver: 'परिवार के देखभालकर्ता (किसी परिजन की मदद के लिए)',
      languageLabel: 'पसंदीदा भाषा चुनें',
      nameLabel: 'आपका नाम या संक्षिप्त नाम (वैकल्पिक)',
      namePlaceholder: 'उदा., आशा देवी या ए.डी.',
      safetyTitle: 'शुरू करने से पहले महत्वपूर्ण चिकित्सा और गोपनीयता सूचना',
      safetyPoints: [
        'SUNOCARE केवल दवा जानकारी और लक्षण रिपोर्ट तैयार करने का सहायक है — यह डॉक्टर नहीं है।',
        'यह किसी बीमारी का निदान नहीं करता और न ही यह तय करता है कि किसी दवा से कोई लक्षण हुआ है।',
        'यह कोई दवा लिखता, बंद करता या खुराक बदलता नहीं है।',
        'इस प्रोटोटाइप का सारा डेटा केवल आपके ब्राउज़र में स्थानीय रूप से सहेजा जाता है। कृपया संवेदनशील वास्तविक चिकित्सा रिकॉर्ड न डालें।',
      ],
      consentCheckbox:
        'मैं समझता/समझती हूँ कि SUNOCARE चिकित्सा निदान या दवा सलाह नहीं देता है, और डेटा स्थानीय ब्राउज़र में सहेजा जाता है।',
      startPersonal: 'मेरी स्पेस में आगे बढ़ें',
      loadDemoTitle: 'काल्पनिक डेमो केस के साथ देखें',
      loadDemoDesc:
        'बिना निजी जानकारी डाले DoseGuard, वॉइस इंटरव्यू, टाइमलाइन और CareRelay को आज़माने के लिए नमूना काल्पनिक केस लोड करें।',
      loadDemoButton: 'काल्पनिक डेमो केस लोड करें',
    },
    dashboard: {
      welcomePrefix: 'नमस्ते',
      heroTitle: 'अपनी दवाइयों और लक्षणों के बारे में स्वाभाविक रूप से बोलें।',
      heroDesc:
        'बोलकर या लिखकर लक्षण दर्ज करें, एक जैसे सक्रिय तत्वों की जाँच करें, और अपने डॉक्टर या परिवार के लिए रिपोर्ट तैयार करें।',
      talkButton: 'SUNOCARE से बात करें',
      searchPlaceholder: 'दवा का नाम, ब्रांड या तत्व खोजें (जैसे Amlodipine, Glycomet)...',
      searchButton: 'दवा खोजें',
      statMedicines: 'दर्ज दवाइयाँ',
      statOverlaps: 'संभावित ओवरलैप',
      statReports: 'तैयार / ड्राफ्ट रिपोर्ट',
      statTimeline: 'टाइमलाइन घटनाएँ',
      quickAddMedicine: 'दवा जोड़ें या स्कैन करें',
      quickCheckSafety: 'DoseGuard जाँच देखें',
      quickViewReports: 'रिपोर्ट बिल्डर खोलें',
      recentTimelineTitle: 'हाल की टाइमलाइन घटनाएँ',
      noTimelineYet: 'अभी कोई टाइमलाइन घटना दर्ज नहीं है। कृपया दवा जोड़ें या वॉइस इंटरव्यू शुरू करें।',
    },
    voice: {
      title: 'मार्गदर्शित वॉइस इंटरव्यू',
      subtitle: 'बोलकर या टाइप करके चरण-दर-चरण उत्तर दें। आप कभी भी पुष्टि, सुधार, दोहराव, पीछे या स्किप कर सकते हैं।',
      speakButton: 'बोलने के लिए टैप करें',
      listeningLabel: 'सुन रहा है...',
      stopListening: 'सुनना बंद करें',
      readAloudToggle: 'सवाल पढ़कर सुनाएँ',
      repeatQuestion: 'सवाल दोहराएँ',
      backButton: 'पीछे',
      skipButton: 'छोड़ें (Skip)',
      textFallbackPlaceholder: 'या यहाँ अपना उत्तर टाइप / संपादित करें...',
      sendTextButton: 'उत्तर दर्ज करें',
      noSymptomNotice:
        'यदि माइक आपकी आवाज़ नहीं सुन पाता है, तो SUNOCARE इसे "कोई लक्षण नहीं" नहीं मानता। कृपया नीचे टाइप करें।',
    },
    emergency: {
      modalTitle: 'आपातकालीन चिकित्सा सहायता — 112 पर कॉल करें (भारत)',
      call112: 'अभी 112 पर कॉल करें',
      warningSignsTitle: 'यदि निम्न में से कोई लक्षण हो तो तुरंत आपातकालीन मदद लें:',
      warningSigns: [
        'सीने में तेज दर्द, दबाव या जकड़न',
        'सांस लेने में कठिनाई या सांस फूलना',
        'चेहरे, होंठ, जीभ या गले में सूजन',
        'बेहोशी, अचानक भ्रम या बोलने में लड़खड़ाहट',
        'गंभीर एलर्जी, दौरे या अधिक रक्तस्राव',
      ],
      limitationsNote:
        'महत्वपूर्ण: कीवर्ड पहचान केवल सीमित चेतावनी प्रणाली है, यह चिकित्सकीय ट्रायएज नहीं है। इंटरव्यू या रिपोर्ट पूरा करने के लिए आपातकालीन देखभाल में देरी न करें।',
      noDispatchNote:
        'SUNOCARE एम्बुलेंस नहीं भेजता और न ही आपका GPS स्थान भेजता है। कृपया सीधे अपने फ़ोन से 112 डायल करें।',
      closeButton: 'SUNOCARE पर वापस जाएं',
    },
  },
  'kn-IN': {
    tagline: 'ನಿಮ್ಮ ಧ್ವನಿ. ನಿಮ್ಮ ಔಷಧಿಗಳು. ನಿಮ್ಮ ಸುರಕ್ಷತೆ.',
    nav: {
      dashboard: 'ಮುಖಪುಟ',
      medicines: 'ಔಷಧಿಗಳು',
      doseguard: 'ಡೋಸ್‌ಗಾರ್ಡ್',
      voice: 'ಧ್ವನಿ ಸಂದರ್ಶನ',
      timeline: 'ಟೈಮ್‌ಲೈನ್',
      report: 'ವರದಿ ತಯಾರಿಕೆ',
      carerelay: 'ಕೇರ್‌ರಿಲೇ ಹಂಚಿಕೆ',
      privacy: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಡೇಟಾ',
    },
    urgentHelpButton: 'ತುರ್ತು ಸಹಾಯ · 112',
    demoBanner: 'ಕಾಲ್ಪನಿಕ ಡೆಮೊ ಪ್ರಕರಣ ಸಕ್ರಿಯವಾಗಿದೆ — ಇದು ವೈಯಕ್ತಿಕ ದಾಖಲೆಗಳಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿದೆ.',
    exitDemo: 'ಡೆಮೊದಿಂದ ಹೊರಬನ್ನಿ',
    onboarding: {
      heading: 'ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ. ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ದಾಖಲಿಸಿ.',
      subheading:
        'ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಸಹಜವಾಗಿ ಮಾತನಾಡುವ ಮೂಲಕ ಔಷಧಿಗಳನ್ನು ದಾಖಲಿಸಿ, ದಾಖಲಾದ ಮಾಹಿತಿ ನೋಡಿ ಮತ್ತು ವೈದ್ಯರಿಗಾಗಿ ಸ್ಪಷ್ಟ ಸಾರಾಂಶ ಸಿದ್ಧಪಡಿಸಿ.',
      roleLabel: 'ಇಂದು SUNOCARE ಅನ್ನು ಯಾರು ಬಳಸುತ್ತಿದ್ದಾರೆ?',
      rolePatient: 'ರೋಗಿ (ನನ್ನ ಸ್ವಂತ ಔಷಧಿಗಳಿಗಾಗಿ)',
      roleCaregiver: 'ಕುಟುಂಬದ ಆರೈಕೆದಾರರು (ಪ್ರಿಯಜನರಿಗೆ ಸಹಾಯ ಮಾಡಲು)',
      languageLabel: 'ಆದ್ಯತೆಯ ಭಾಷೆ',
      nameLabel: 'ನಿಮ್ಮ ಹೆಸರು ಅಥವಾ ಸಂಕ್ಷಿಪ್ತ ಹೆಸರು (ಐಚ್ಛಿಕ)',
      namePlaceholder: 'ಉದಾ., ಆಶಾ ದೇವಿ ಅಥವಾ ಎ.ಡಿ.',
      safetyTitle: 'ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ಪ್ರಮುಖ ವೈದ್ಯಕೀಯ ಮತ್ತು ಗೌಪ್ಯತಾ ಸೂಚನೆ',
      safetyPoints: [
        'SUNOCARE ಔಷಧ ಮಾಹಿತಿ ಮತ್ತು ಲಕ್ಷಣ ವರದಿ ಸಹಾಯಕವಾಗಿದೆ — ಇದು ವೈದ್ಯರಲ್ಲ.',
        'ಇದು ಯಾವುದೇ ರೋಗವನ್ನು ನಿರ್ಣಯಿಸುವುದಿಲ್ಲ ಮತ್ತು ಔಷಧಿಯೇ ಲಕ್ಷಣಕ್ಕೆ ಕಾರಣವೆಂದು ದೃಢಪಡಿಸುವುದಿಲ್ಲ.',
        'ಇದು ಯಾವುದೇ ಔಷಧಿಯನ್ನು ಬರೆಯುವುದಿಲ್ಲ, ನಿಲ್ಲಿಸುವುದಿಲ್ಲ ಅಥವಾ ಪ್ರಮಾಣವನ್ನು ಬದಲಾಯಿಸುವುದಿಲ್ಲ.',
        'ಈ ಮಾದರಿಯ ಡೇಟಾ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಯುತ್ತದೆ. ದಯವಿಟ್ಟು ನಿಜವಾದ ಸೂಕ್ಷ್ಮ ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳನ್ನು ನಮೂದಿಸಬೇಡಿ.',
      ],
      consentCheckbox:
        'SUNOCARE ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಅಥವಾ ಸಲಹೆ ನೀಡುವುದಿಲ್ಲ ಮತ್ತು ಡೇಟಾ ಸ್ಥಳೀಯ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸಂಗ್ರಹವಾಗುತ್ತದೆ ಎಂದು ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ.',
      startPersonal: 'ನನ್ನ ಸ್ಥಳಕ್ಕೆ ಮುಂದುವರಿಯಿರಿ',
      loadDemoTitle: 'ಕಾಲ್ಪನಿಕ ಡೆಮೊ ಪ್ರಕರಣದೊಂದಿಗೆ ಪ್ರಯತ್ನಿಸಿ',
      loadDemoDesc:
        'ವೈಯಕ್ತಿಕ ವಿವರಗಳಿಲ್ಲದೆ DoseGuard, ಧ್ವನಿ ಸಂದರ್ಶನ, ಟೈಮ್‌ಲೈನ್ ಮತ್ತು CareRelay ಪರೀಕ್ಷಿಸಲು ಕಾಲ್ಪನಿಕ ಮಾದರಿ ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ.',
      loadDemoButton: 'ಕಾಲ್ಪನಿಕ ಡೆಮೊ ಲೋಡ್ ಮಾಡಿ',
    },
    dashboard: {
      welcomePrefix: 'ನಮಸ್ಕಾರ',
      heroTitle: 'ನಿಮ್ಮ ಔಷಧಿಗಳು ಮತ್ತು ಅನುಭವದ ಬಗ್ಗೆ ಸಹಜವಾಗಿ ಮಾತನಾಡಿ.',
      heroDesc:
        'ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಲಕ್ಷಣಗಳನ್ನು ದಾಖಲಿಸಿ, ಒಂದೇ ಘಟಕಗಳ ಪುನರಾವರ್ತನೆ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ವೈದ್ಯರಿಗಾಗಿ ಸಾರಾಂಶ ತಯಾರಿಸಿ.',
      talkButton: 'SUNOCARE ಜೊತೆ ಮಾತನಾಡಿ',
      searchPlaceholder: 'ಔಷಧಿ ಹೆಸರು, ಬ್ರಾಂಡ್ ಅಥವಾ ಘಟಕ ಹುಡುಕಿ (ಉದಾ., Amlodipine, Glycomet)...',
      searchButton: 'ಔಷಧಿ ಹುಡುಕಿ',
      statMedicines: 'ನೋಂದಾಯಿತ ಔಷಧಿಗಳು',
      statOverlaps: 'ಸಂಭಾವ್ಯ ಘಟಕ ಪುನರಾವರ್ತನೆ',
      statReports: 'ಬಾಕಿ / ಕರಡು ವರದಿಗಳು',
      statTimeline: 'ಟೈಮ್‌ಲೈನ್ ಘಟನೆಗಳು',
      quickAddMedicine: 'ಔಷಧಿ ಸೇರಿಸಿ / ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
      quickCheckSafety: 'DoseGuard ಪರಿಶೀಲನೆ ನೋಡಿ',
      quickViewReports: 'ವರದಿ ತಯಾರಿಕೆ ತೆರೆಯಿರಿ',
      recentTimelineTitle: 'ಇತ್ತೀಚಿನ ಟೈಮ್‌ಲೈನ್ ಘಟನೆಗಳು',
      noTimelineYet: 'ಇನ್ನೂ ಯಾವುದೇ ಟೈಮ್‌ಲೈನ್ ಘಟನೆಗಳಿಲ್ಲ. ಔಷಧಿ ಸೇರಿಸಿ ಅಥವಾ ಧ್ವನಿ ಸಂದರ್ಶನ ಪ್ರಾರಂಭಿಸಿ.',
    },
    voice: {
      title: 'ಮಾರ್ಗದರ್ಶಿ ಧ್ವನಿ ಸಂದರ್ಶನ',
      subtitle: 'ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ಹಂತ ಹಂತವಾಗಿ ಉತ್ತರಿಸಿ. ನೀವು ಯಾವುದೇ ಸಮಯದಲ್ಲಿ ದೃಢೀಕರಿಸಬಹುದು, ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು, ಹಿಂದೆ ಹೋಗಬಹುದು ಅಥವಾ ಸ್ಕಿಪ್ ಮಾಡಬಹುದು.',
      speakButton: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',
      listeningLabel: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ...',
      stopListening: 'ನಿಲ್ಲಿಸಿ',
      readAloudToggle: 'ಪ್ರಶ್ನೆಗಳನ್ನು ಓದಿ ಹೇಳಿ',
      repeatQuestion: 'ಪ್ರಶ್ನೆ ಪುನರಾವರ್ತಿಸಿ',
      backButton: 'ಹಿಂದೆ',
      skipButton: 'ಬಿಟ್ಟುಬಿಡಿ (Skip)',
      textFallbackPlaceholder: 'ಅಥವಾ ಇಲ್ಲಿ ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಟೈಪ್ / ತಿದ್ದುಪಡಿ ಮಾಡಿ...',
      sendTextButton: 'ಉತ್ತರ ಸಲ್ಲಿಸಿ',
      noSymptomNotice:
        'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ವಿಫಲವಾದರೆ SUNOCARE ಅದನ್ನು "ಯಾವುದೇ ಲಕ್ಷಣಗಳಿಲ್ಲ" ಎಂದು ಪರಿಗಣಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    },
    emergency: {
      modalTitle: 'ತುರ್ತು ವೈದ್ಯಕೀಯ ಸಹಾಯ — 112 ಕ್ಕೆ ಕರೆ ಮಾಡಿ (ಭಾರತ)',
      call112: 'ಈಗ 112 ಕ್ಕೆ ಕರೆ ಮಾಡಿ',
      warningSignsTitle: 'ಈ ಕೆಳಗಿನ ಲಕ್ಷಣಗಳಿದ್ದರೆ ತಕ್ಷಣ ತುರ್ತು ಚಿಕಿತ್ಸೆ ಪಡೆಯಿರಿ:',
      warningSigns: [
        'ಎದೆ ನೋವು, ಒತ್ತಡ ಅಥವಾ ಬಿಗಿತ',
        'ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ತೀವ್ರ ಉಸಿರುಕಟ್ಟುವಿಕೆ',
        'ಮುಖ, ತುಟಿ, ನಾಲಿಗೆ ಅಥವಾ ಗಂಟಲಿನ ಊತ',
        'ಮೂರ್ಛೆ, ಕುಸಿತ ಅಥವಾ ಹಠಾತ್ ಗೊಂದಲ / ಮಾತು ತೊದಲುವುದು',
        'ತೀವ್ರ ಅಲರ್ಜಿ, ಸೆಳೆತ ಅಥವಾ ಅಧಿಕ ರಕ್ತಸ್ರಾವ',
      ],
      limitationsNote:
        'ಪ್ರಮುಖ ಸೂಚನೆ: ಸ್ವಯಂಚಾಲಿತ ಕೀವರ್ಡ್ ಗುರುತಿಸುವಿಕೆ ಸೀಮಿತ ಎಚ್ಚರಿಕೆ ವ್ಯವಸ್ಥೆ ಮಾತ್ರ, ಇದು ವೈದ್ಯಕೀಯ ಟ್ರಯಾಜ್ ಅಲ್ಲ. ಸಂದರ್ಶನ ಅಥವಾ ವರದಿಗಾಗಿ ತುರ್ತು ಆರೈಕೆಯನ್ನು ವಿಳಂಬ ಮಾಡಬೇಡಿ.',
      noDispatchNote:
        'SUNOCARE ಆಂಬ್ಯುಲೆನ್ಸ್ ಕಳುಹಿಸುವುದಿಲ್ಲ ಮತ್ತು ನಿಮ್ಮ GPS ಸ್ಥಳವನ್ನು ಹಂಚಿಕೊಳ್ಳುವುದಿಲ್ಲ. ನಿಮ್ಮ ಫೋನ್‌ನಿಂದ ನೇರವಾಗಿ 112 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
      closeButton: 'SUNOCARE ಗೆ ಹಿಂತಿರುಗಿ',
    },
  },
};
