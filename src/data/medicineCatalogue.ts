import {
  CanonicalIngredient,
  CatalogueMedicine,
  CatalogueSearchMatch,
} from '../types/sunocare';

export const NO_VERIFIED_INFO_MESSAGE = 'No verified medicine information is available in this prototype.';

export const CANONICAL_INGREDIENTS: Record<string, CanonicalIngredient> = {
  ing_amlodipine: {
    id: 'ing_amlodipine',
    canonicalName: 'Amlodipine',
    saltOrFormulation: 'Amlodipine Besylate',
    aliases: [
      'amlodipine',
      'amlodipine besylate',
      'amlodac',
      'stamlo',
      'amlong',
      'amdepin',
      'norvasc',
      'अम्लोडिपिन',
      'अम्लोडिपीन',
      'ಅಮ್ಲೋಡಿಪಿನ್',
    ],
  },
  ing_metformin: {
    id: 'ing_metformin',
    canonicalName: 'Metformin',
    saltOrFormulation: 'Metformin Hydrochloride',
    aliases: [
      'metformin',
      'metformin hydrochloride',
      'metformin hcl',
      'glycomet',
      'obimet',
      'cetapin',
      'glucophage',
      // Explicitly unverified browser speech-to-text variants observed in testing.
      // These aliases only support a confirmation prompt; they do not verify a product.
      'met farm in',
      'midparmin',
      'midfermin',
      'medfarm in',
      'midformin',
      'met for min',
      'मेटफॉर्मिन',
      'मेटफार्मिन',
      'ಮೆಟ್‌ಫಾರ್ಮಿನ್',
      'ಮೆಟ್ಫಾರ್ಮಿನ್',
    ],
  },
  ing_atorvastatin: {
    id: 'ing_atorvastatin',
    canonicalName: 'Atorvastatin',
    saltOrFormulation: 'Atorvastatin Calcium',
    aliases: [
      'atorvastatin',
      'atorvastatin calcium',
      'atorva',
      'storvas',
      'tonact',
      'lipitor',
      'एटोरवास्टेटिन',
      'अटोरवास्टेटिन',
      'ಅಟೋರ್ವಾಸ್ಟಾಟಿನ್',
    ],
  },
  ing_telmisartan: {
    id: 'ing_telmisartan',
    canonicalName: 'Telmisartan',
    saltOrFormulation: 'Telmisartan',
    aliases: ['telmisartan', 'telma', 'tazloc', 'telmikind', 'टेलमिसार्टन', 'ಟೆಲ್ಮಿಸಾರ್ಟನ್'],
  },
  ing_glimepiride: {
    id: 'ing_glimepiride',
    canonicalName: 'Glimepiride',
    saltOrFormulation: 'Glimepiride',
    aliases: ['glimepiride', 'amaryl', 'glimestar', 'ग्लाइमेपिराइड', 'ಗ್ಲಿಮೆಪಿರೈಡ್'],
  },
};

export const MEDICINE_CATALOGUE: CatalogueMedicine[] = [
  {
    id: 'cat_amlodipine',
    brandName: null,
    referenceProductLabelTitles: ['Amlodipine Besylate Tablets (US DailyMed)'],
    genericName: 'Amlodipine',
    activeIngredientIds: ['ing_amlodipine'],
    activeIngredientNames: ['Amlodipine'],
    saltOrFormulation: 'Amlodipine Besylate',
    availableStrengths: ['2.5 mg', '5 mg', '10 mg'],
    dosageForm: 'Tablet (Oral)',
    isCombination: false,
    combinationIngredients: [
      { ingredientId: 'ing_amlodipine', name: 'Amlodipine Besylate' },
    ],
    unverifiedAliases: [
      'amlodac',
      'amlodac 5',
      'stamlo',
      'stamlo 5',
      'amlong',
      'amdepin',
      'norvasc',
      'अम्लोडिपिन',
      'अम्लोडिपीन',
      'ಅಮ್ಲೋಡಿಪಿನ್',
    ],
    intelligence: {
      hasVerifiedInfo: true,
      documentedPossibleEffects: [
        'Swelling in ankles or feet (edema)',
        'Dizziness or lightheadedness',
        'Flushing (warmth or redness of face/neck)',
        'Palpitations (awareness of heartbeat)',
        'Fatigue or unusual tiredness',
        'Sleepiness (somnolence)',
        'Nausea or abdominal discomfort',
      ],
      sourceClassifiedCommonEffects: [
        'Edema (swelling, especially of ankles/feet)',
        'Dizziness',
        'Flushing',
        'Palpitations',
        'Fatigue and somnolence',
        'Nausea and abdominal pain',
      ],
      commonEffectsBasisNote:
        'Listed in the Adverse Reactions clinical-trial section of the referenced US DailyMed prescribing information as commonly reported effects compared with placebo.',
      otherDocumentedEffects: [
        'Muscle cramps or joint aches',
        'Shortness of breath',
        'Gingival hyperplasia (gum swelling) or rash reported in postmarketing experience',
        'Elevated hepatic enzymes / jaundice (postmarketing reports)',
      ],
      seriousWarningsAndPrecautions: [
        'Symptomatic hypotension (low blood pressure) is possible, particularly in patients with severe aortic stenosis.',
        'Worsening chest pain (angina) or acute myocardial infarction can occur after starting or increasing the dose, particularly in patients with severe obstructive coronary artery disease.',
        'Hepatic impairment: Amlodipine is extensively metabolized by the liver; slower titration is described in the US label for patients with severe hepatic impairment.',
      ],
      simpleExplanation: {
        'en-IN':
          'Amlodipine is a calcium channel blocker used for high blood pressure and certain chest pain conditions. In official US prescribing information, ankle swelling, dizziness, flushing, tiredness, and mild stomach discomfort are documented possible effects. Seek urgent medical care if you notice severe dizziness, fainting, or worsening chest pain.',
        'hi-IN':
          'अम्लोडिपिन उच्च रक्तचाप (बीपी) और कुछ हृदय संबंधी स्थितियों में उपयोग की जाने वाली दवा है। अमेरिकी दवा जानकारी के अनुसार टखनों या पैरों में सूजन, चक्कर आना, चेहरे पर लालिमा/गर्माहट, थकान और पेट में हल्की परेशानी संभावित प्रभावों में दर्ज हैं। यदि तेज चक्कर, बेहोशी या सीने में बढ़ता दर्द हो तो तुरंत डॉक्टर से संपर्क करें।',
        'kn-IN':
          'ಅಮ್ಲೋಡಿಪಿನ್ ಅಧಿಕ ರಕ್ತದೊತ್ತಡ (ಬಿಪಿ) ಮತ್ತು ಕೆಲವು ಎದೆ ನೋವು ಸ್ಥಿತಿಗಳಿಗೆ ಬಳಸುವ ಔಷಧಿಯಾಗಿದೆ. ಯುಎಸ್ ಔಷಧ ಮಾಹಿತಿಯ ಪ್ರಕಾರ ಪಾದಗಳಲ್ಲಿ ಊತ, ತಲೆತಿರುಗುವಿಕೆ, ಮುಖ ಕೆಂಪಾಗುವುದು, ಆಯಾಸ ಮತ್ತು ಹೊಟ್ಟೆಯ ಅಸ್ವಸ್ಥತೆ ಸಂಭಾವ್ಯ ಪರಿಣಾಮಗಳಲ್ಲಿ ದಾಖಲಾಗಿವೆ. ತೀವ್ರ ತಲೆತಿರುಗುವಿಕೆ, ಮೂರ್ಛೆ ಅಥವಾ ಹೆಚ್ಚುತ್ತಿರುವ ಎದೆ ನೋವು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      },
      translationReviewStatus: 'unreviewed-prototype',
      source: {
        sourceName: 'US FDA / NIH DailyMed Prescribing Information',
        jurisdiction: 'United States (US DailyMed)',
        jurisdictionNotice:
          'Reference US DailyMed label only. This is NOT Indian CDSCO-approved product information; Indian brand names, salts, and package inserts may differ.',
        labelDate: 'Publication date not verified in this prototype.',
        labelDateVerified: false,
        url: 'https://dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=00a037f6-b17f-4d21-9a9a-0e682f68d483&type=pdf',
        setId: '00a037f6-b17f-4d21-9a9a-0e682f68d483',
      },
      completenessNote:
        'This summary lists documented effects from the referenced US DailyMed label and may not include every possible adverse effect. Frequency percentages and severity scores are intentionally omitted; a listed effect does not establish that a medicine caused your symptom.',
    },
  },
  {
    id: 'cat_metformin',
    brandName: null,
    referenceProductLabelTitles: ['Metformin Hydrochloride Tablets (US DailyMed)'],
    genericName: 'Metformin',
    activeIngredientIds: ['ing_metformin'],
    activeIngredientNames: ['Metformin'],
    saltOrFormulation: 'Metformin Hydrochloride',
    availableStrengths: ['500 mg', '850 mg', '1000 mg'],
    dosageForm: 'Tablet (Oral)',
    isCombination: false,
    combinationIngredients: [
      { ingredientId: 'ing_metformin', name: 'Metformin Hydrochloride' },
    ],
    unverifiedAliases: [
      'glycomet',
      'glycomet 500',
      'obimet',
      'cetapin',
      'glucophage',
      // Unverified speech-recognition spellings; patient confirmation is still required.
      'met farm in',
      'midparmin',
      'midfermin',
      'medfarm in',
      'midformin',
      'met for min',
      'मेटफॉर्मिन',
      'मेटफार्मिन',
      'ಮೆಟ್‌ಫಾರ್ಮಿನ್',
      'ಮೆಟ್ಫಾರ್ಮಿನ್',
    ],
    intelligence: {
      hasVerifiedInfo: true,
      documentedPossibleEffects: [
        'Diarrhea',
        'Nausea and vomiting',
        'Gas (flatulence)',
        'Weakness (asthenia)',
        'Indigestion or abdominal discomfort',
        'Headache',
      ],
      sourceClassifiedCommonEffects: [
        'Diarrhea',
        'Nausea / vomiting',
        'Flatulence',
        'Asthenia (physical weakness)',
        'Indigestion',
        'Abdominal discomfort',
        'Headache',
      ],
      commonEffectsBasisNote:
        'Listed in the Adverse Reactions clinical-trial section of the referenced US DailyMed prescribing information as most common adverse reactions.',
      otherDocumentedEffects: [
        'Metallic taste (taste disturbance)',
        'Decreased Vitamin B12 levels with long-term use',
        'Low blood sugar (hypoglycemia), especially when used together with insulin or sulfonylurea medicines',
      ],
      seriousWarningsAndPrecautions: [
        'Boxed Warning — Lactic Acidosis: A rare but serious metabolic complication that can occur due to metformin accumulation. Risk increases with impaired kidney function, age 65 or older, iodinated contrast imaging procedures, surgery/hypoxia, severe dehydration, hepatic impairment, or excessive alcohol intake.',
        'Monitor Vitamin B12 levels periodically during long-term therapy, particularly in patients with anemia or peripheral neuropathy.',
        'Hypoglycemia risk when combined with other glucose-lowering agents such as sulfonylureas or insulin.',
      ],
      simpleExplanation: {
        'en-IN':
          'Metformin is a medicine commonly used to help manage blood sugar in type 2 diabetes. In official US prescribing information, stomach upset such as diarrhea, nausea, gas, or mild abdominal discomfort are documented common effects. Rarely, a serious condition called lactic acidosis can occur—seek urgent medical help for severe weakness, unusual muscle pain, trouble breathing, severe stomach pain, or feeling very cold.',
        'hi-IN':
          'मेटफॉर्मिन टाइप 2 मधुमेह में रक्त शर्करा (शुगर) को नियंत्रित करने के लिए उपयोग की जाने वाली दवा है। अमेरिकी दवा जानकारी के अनुसार दस्त, मतली, गैस, अपच और पेट की हल्की परेशानी सामान्य प्रभावों में दर्ज हैं। बहुत दुर्लभ मामलों में लैक्टिक एसिडोसिस हो सकता है—अत्यधिक कमजोरी, सांस लेने में कठिनाई, तेज पेट दर्द या मांसपेशियों में असामान्य दर्द होने पर तुरंत चिकित्सा सहायता लें।',
        'kn-IN':
          'ಮೆಟ್‌ಫಾರ್ಮಿನ್ ಟೈಪ್ 2 ಮಧುಮೇಹದಲ್ಲಿ ರಕ್ತದ ಸಕ್ಕರೆ ಮಟ್ಟವನ್ನು ನಿಯಂತ್ರಿಸಲು ಬಳಸುವ ಔಷಧಿಯಾಗಿದೆ. ಯುಎಸ್ ಔಷಧ ಮಾಹಿತಿಯ ಪ್ರಕಾರ ಭೇದಿ, ವಾಕರಿಕೆ, ಗ್ಯಾಸ್, ಅಜೀರ್ಣ ಮತ್ತು ಹೊಟ್ಟೆಯ ಅಸ್ವಸ್ಥತೆ ಸಾಮಾನ್ಯವಾಗಿ ದಾಖಲಾದ ಪರಿಣಾಮಗಳಾಗಿವೆ. ಅಪರೂಪವಾಗಿ ಲ್ಯಾಕ್ಟಿಕ್ ಆಸಿಡೋಸಿಸ್ ಎಂಬ ಗಂಭೀರ ಸ್ಥಿತಿ ಉಂಟಾಗಬಹುದು—ತೀವ್ರ ಆಯಾಸ, ಉಸಿರಾಟದ ತೊಂದರೆ, ತೀವ್ರ ಹೊಟ್ಟೆ ನೋವು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ತುರ್ತು ವೈದ್ಯಕೀಯ ನೆರವು ಪಡೆಯಿರಿ.',
      },
      translationReviewStatus: 'unreviewed-prototype',
      source: {
        sourceName: 'US FDA / NIH DailyMed Prescribing Information',
        jurisdiction: 'United States (US DailyMed)',
        jurisdictionNotice:
          'Reference US DailyMed label only. This is NOT Indian CDSCO-approved product information; Indian brand names, salts, and package inserts may differ.',
        labelDate: 'Publication date not verified in this prototype.',
        labelDateVerified: false,
        url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=902d1bc4-3f1f-4a1a-86d7-cf98c56a3684',
        setId: '902d1bc4-3f1f-4a1a-86d7-cf98c56a3684',
      },
      completenessNote:
        'This summary lists documented effects from the referenced US DailyMed label and may not include every possible adverse effect. Frequency percentages and severity scores are intentionally omitted; a listed effect does not establish that a medicine caused your symptom.',
    },
  },
  {
    id: 'cat_atorvastatin',
    brandName: null,
    referenceProductLabelTitles: ['Atorvastatin Calcium Tablets (US DailyMed)'],
    genericName: 'Atorvastatin',
    activeIngredientIds: ['ing_atorvastatin'],
    activeIngredientNames: ['Atorvastatin'],
    saltOrFormulation: 'Atorvastatin Calcium',
    availableStrengths: ['10 mg', '20 mg', '40 mg', '80 mg'],
    dosageForm: 'Tablet (Oral)',
    isCombination: false,
    combinationIngredients: [
      { ingredientId: 'ing_atorvastatin', name: 'Atorvastatin Calcium' },
    ],
    unverifiedAliases: [
      'atorva',
      'atorva 10',
      'atorva 20',
      'storvas',
      'tonact',
      'lipitor',
      'एटोरवास्टेटिन',
      'अटोरवास्टेटिन',
      'ಅಟೋರ್ವಾಸ್ಟಾಟಿನ್',
    ],
    intelligence: {
      hasVerifiedInfo: true,
      documentedPossibleEffects: [
        'Joint pain (arthralgia)',
        'Pain in extremity (arms or legs)',
        'Diarrhea',
        'Common cold-like symptoms (nasopharyngitis)',
        'Urinary tract infection symptoms',
        'Muscle aches or soreness (myalgia)',
        'Nausea or upset stomach',
      ],
      sourceClassifiedCommonEffects: [
        'Nasopharyngitis (runny/stuffy nose, sore throat)',
        'Arthralgia (joint pain)',
        'Diarrhea',
        'Pain in extremity',
        'Urinary tract infection',
      ],
      commonEffectsBasisNote:
        'Listed in the Adverse Reactions clinical-trial section of the referenced US DailyMed prescribing information as most commonly reported adverse reactions in placebo-controlled trials.',
      otherDocumentedEffects: [
        'Insomnia or sleep disturbance',
        'Muscle spasms or limb discomfort',
        'Liver enzyme elevations (transaminases)',
        'Increases in HbA1c and fasting serum glucose levels',
      ],
      seriousWarningsAndPrecautions: [
        'Myopathy and Rhabdomyolysis: Promptly report unexplained muscle pain, tenderness, or weakness, particularly if accompanied by malaise or fever.',
        'Immune-Mediated Necrotizing Myopathy (IMNM): Rare autoimmune myopathy associated with statin use.',
        'Hepatic dysfunction: Persistent elevations in serum transaminases or serious liver injury (postmarketing reports); report unusual fatigue, loss of appetite, upper right abdominal pain, dark urine, or yellowing of skin/eyes.',
        'Increases in HbA1c and fasting serum glucose levels have been reported with statins.',
      ],
      simpleExplanation: {
        'en-IN':
          'Atorvastatin is a statin medicine used to manage cholesterol and reduce cardiovascular risk. In official US prescribing information, joint pain, limb discomfort, diarrhea, and mild cold-like symptoms are documented common effects. Tell your doctor promptly if you experience unexplained muscle pain, muscle weakness, dark-colored urine, or yellowing of the eyes/skin.',
        'hi-IN':
          'एटोरवास्टेटिन कोलेस्ट्रॉल को नियंत्रित करने और हृदय जोखिम कम करने के लिए उपयोग की जाने वाली दवा है। अमेरिकी जानकारी में जोड़ों का दर्द, हाथ-पैरों में दर्द, दस्त और हल्के जुकाम जैसे लक्षण संभावित प्रभावों में दर्ज हैं। यदि बिना कारण मांसपेशियों में दर्द, कमजोरी, गहरे रंग का पेशाब या आंख/त्वचा का पीलापन दिखे तो तुरंत डॉक्टर को बताएं।',
        'kn-IN':
          'ಅಟೋರ್ವಾಸ್ಟಾಟಿನ್ ಕೊಲೆಸ್ಟ್ರಾಲ್ ನಿಯಂತ್ರಿಸಲು ಮತ್ತು ಹೃದಯ ಸಂಬಂಧಿ ಅಪಾಯವನ್ನು ಕಡಿಮೆ ಮಾಡಲು ಬಳಸುವ ಔಷಧಿಯಾಗಿದೆ. ಯುಎಸ್ ಮಾಹಿತಿಯ ಪ್ರಕಾರ ಕೀಲು ನೋವು, ಕೈಕಾಲು ನೋವು, ಭೇದಿ ಮತ್ತು ನೆಗಡಿ ತರಹದ ಲಕ್ಷಣಗಳು ಸಂಭಾವ್ಯ ಪರಿಣಾಮಗಳಲ್ಲಿ ದಾಖಲಾಗಿವೆ. ವಿವರಿಸಲಾಗದ ಸ್ನಾಯು ನೋವು, ದೌರ್ಬಲ್ಯ, ಗಾಢ ಬಣ್ಣದ ಮೂತ್ರ ಅಥವಾ ಕಣ್ಣು ಹಳದಿಯಾಗುವುದು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.',
      },
      translationReviewStatus: 'unreviewed-prototype',
      source: {
        sourceName: 'US FDA / NIH DailyMed Prescribing Information',
        jurisdiction: 'United States (US DailyMed)',
        jurisdictionNotice:
          'Reference US DailyMed label only. This is NOT Indian CDSCO-approved product information; Indian brand names, salts, and package inserts may differ.',
        labelDate: 'Publication date not verified in this prototype.',
        labelDateVerified: false,
        url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5a7594ca-30be-4350-827f-ef745a2a7e18',
        setId: '5a7594ca-30be-4350-827f-ef745a2a7e18',
      },
      completenessNote:
        'This summary lists documented effects from the referenced US DailyMed label and may not include every possible adverse effect. Frequency percentages and severity scores are intentionally omitted; a listed effect does not establish that a medicine caused your symptom.',
    },
  },
  {
    id: 'cat_combo_telma_am',
    brandName: null,
    referenceProductLabelTitles: [],
    genericName: 'Telmisartan + Amlodipine',
    activeIngredientIds: ['ing_telmisartan', 'ing_amlodipine'],
    activeIngredientNames: ['Telmisartan', 'Amlodipine'],
    saltOrFormulation: 'Telmisartan + Amlodipine Besylate',
    availableStrengths: ['40 mg / 5 mg', '80 mg / 5 mg'],
    dosageForm: 'Fixed-Dose Combination Tablet (Oral)',
    isCombination: true,
    combinationIngredients: [
      { ingredientId: 'ing_telmisartan', name: 'Telmisartan', defaultStrength: '40 mg' },
      { ingredientId: 'ing_amlodipine', name: 'Amlodipine Besylate', defaultStrength: '5 mg' },
    ],
    unverifiedAliases: [
      'telma am',
      'telma-am',
      'tazloc am',
      'tazloc-am',
      'telmikind am',
      'टेलमा एएम',
      'ಟೆಲ್ಮಾ ಎಎಂ',
    ],
    intelligence: {
      hasVerifiedInfo: false,
      unavailableMessage: NO_VERIFIED_INFO_MESSAGE,
      documentedPossibleEffects: [],
      sourceClassifiedCommonEffects: [],
      commonEffectsBasisNote: NO_VERIFIED_INFO_MESSAGE,
      otherDocumentedEffects: [],
      seriousWarningsAndPrecautions: [],
      simpleExplanation: {
        'en-IN':
          'This combination entry covers Telmisartan and Amlodipine. Full combination label information is not verified in this prototype (Telmisartan has no verified label entry here). You can review the verified US DailyMed reference for Amlodipine separately.',
        'hi-IN':
          'इस कॉम्बिनेशन दवा में टेलमिसार्टन और अम्लोडिपिन शामिल हैं। इस प्रोटोटाइप में इस कॉम्बिनेशन लेबल की पूरी सत्यापित जानकारी उपलब्ध नहीं है। आप अम्लोडिपिन घटक की सत्यापित अमेरिकी जानकारी अलग से देख सकते हैं।',
        'kn-IN':
          'ಈ ಸಂಯೋಜಿತ ಔಷಧಿಯಲ್ಲಿ ಟೆಲ್ಮಿಸಾರ್ಟನ್ ಮತ್ತು ಅಮ್ಲೋಡಿಪಿನ್ ಇವೆ. ಈ ಮಾದರಿಯಲ್ಲಿ ಪೂರ್ಣ ಸಂಯೋಜಿತ ಲೇಬಲ್ ಮಾಹಿತಿ ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟಿಲ್ಲ. ನೀವು ಅಮ್ಲೋಡಿಪಿನ್ ಘಟಕದ ಪರಿಶೀಲಿಸಿದ ಯುಎಸ್ ಮಾಹಿತಿಯನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ನೋಡಬಹುದು.',
      },
      translationReviewStatus: 'unreviewed-prototype',
      source: null,
      completenessNote: NO_VERIFIED_INFO_MESSAGE,
    },
  },
  {
    id: 'cat_combo_glimepiride_metformin',
    brandName: null,
    referenceProductLabelTitles: [],
    genericName: 'Glimepiride + Metformin',
    activeIngredientIds: ['ing_glimepiride', 'ing_metformin'],
    activeIngredientNames: ['Glimepiride', 'Metformin'],
    saltOrFormulation: 'Glimepiride + Metformin Hydrochloride',
    availableStrengths: ['1 mg / 500 mg', '2 mg / 500 mg'],
    dosageForm: 'Fixed-Dose Combination Tablet (Oral)',
    isCombination: true,
    combinationIngredients: [
      { ingredientId: 'ing_glimepiride', name: 'Glimepiride', defaultStrength: '2 mg' },
      { ingredientId: 'ing_metformin', name: 'Metformin Hydrochloride', defaultStrength: '500 mg' },
    ],
    unverifiedAliases: [
      'amaryl m',
      'amaryl m2',
      'glimestar m',
      'glimestar-m2',
      'अमारिल एम',
      'ಅಮರಿಲ್ ಎಂ',
    ],
    intelligence: {
      hasVerifiedInfo: false,
      unavailableMessage: NO_VERIFIED_INFO_MESSAGE,
      documentedPossibleEffects: [],
      sourceClassifiedCommonEffects: [],
      commonEffectsBasisNote: NO_VERIFIED_INFO_MESSAGE,
      otherDocumentedEffects: [],
      seriousWarningsAndPrecautions: [],
      simpleExplanation: {
        'en-IN':
          'This combination entry covers Glimepiride and Metformin. Full combination label information is not verified in this prototype (Glimepiride has no verified label entry here). You can review the verified US DailyMed reference for Metformin separately.',
        'hi-IN':
          'इस कॉम्बिनेशन दवा में ग्लाइमेपिराइड और मेटफॉर्मिन शामिल हैं। इस प्रोटोटाइप में इस कॉम्बिनेशन की पूरी सत्यापित जानकारी उपलब्ध नहीं है। आप मेटफॉर्मिन घटक की सत्यापित अमेरिकी जानकारी अलग से देख सकते हैं।',
        'kn-IN':
          'ಈ ಸಂಯೋಜಿತ ಔಷಧಿಯಲ್ಲಿ ಗ್ಲಿಮೆಪಿರೈಡ್ ಮತ್ತು ಮೆಟ್‌ಫಾರ್ಮಿನ್ ಇವೆ. ಈ ಮಾದರಿಯಲ್ಲಿ ಪೂರ್ಣ ಸಂಯೋಜಿತ ಲೇಬಲ್ ಮಾಹಿತಿ ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟಿಲ್ಲ. ನೀವು ಮೆಟ್‌ಫಾರ್ಮಿನ್ ಘಟಕದ ಪರಿಶೀಲಿಸಿದ ಯುಎಸ್ ಮಾಹಿತಿಯನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ನೋಡಬಹುದು.',
      },
      translationReviewStatus: 'unreviewed-prototype',
      source: null,
      completenessNote: NO_VERIFIED_INFO_MESSAGE,
    },
  },
];

export function normalizeMedicineQuery(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s+.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreCandidates(query: string, candidates: string[]): number {
  const normalized = normalizeMedicineQuery(query);
  const tokens = normalized
    .split(' ')
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t) && t !== 'mg' && t !== 'tab' && t !== 'tablet');

  let bestScore = 0;
  for (const raw of candidates) {
    const candidate = normalizeMedicineQuery(raw);
    if (candidate.length < 2) continue;
    let candidateScore = 0;
    if (candidate === normalized) {
      candidateScore += 100;
    } else if (candidate.includes(normalized) || normalized.includes(candidate)) {
      candidateScore += 50;
    }
    for (const token of tokens) {
      if (candidate === token) {
        candidateScore += 40;
      } else if (candidate.startsWith(token) || candidate.includes(token)) {
        candidateScore += 20;
      }
    }
    if (candidateScore > bestScore) {
      bestScore = candidateScore;
    }
  }
  return bestScore;
}

export function searchMedicineCatalogueWithContext(query: string): CatalogueSearchMatch[] {
  const normalized = normalizeMedicineQuery(query);
  if (!normalized) {
    return MEDICINE_CATALOGUE.map((med) => ({
      medicine: med,
      matchKind: med.intelligence.hasVerifiedInfo ? 'generic-identity' : 'unverified-alias',
      matchedTerm: med.genericName,
    }));
  }

  const results: (CatalogueSearchMatch & { score: number })[] = [];

  for (const med of MEDICINE_CATALOGUE) {
    const genericScore = scoreCandidates(normalized, [
      med.genericName,
      med.saltOrFormulation,
      ...med.activeIngredientNames,
    ]);
    const referenceLabelScore = scoreCandidates(normalized, med.referenceProductLabelTitles);
    const aliasScore = scoreCandidates(normalized, med.unverifiedAliases);

    const bestScore = Math.max(genericScore, referenceLabelScore, aliasScore);
    if (bestScore <= 0) continue;

    let matchKind: CatalogueSearchMatch['matchKind'] = 'unverified-alias';
    let matchedTerm = query.trim();

    if (genericScore >= referenceLabelScore && genericScore >= aliasScore && genericScore > 0) {
      matchKind = med.intelligence.hasVerifiedInfo ? 'generic-identity' : 'unverified-alias';
      matchedTerm = med.genericName;
    } else if (referenceLabelScore > genericScore && referenceLabelScore >= aliasScore && referenceLabelScore > 0) {
      matchKind = 'reference-linked-label';
      matchedTerm = med.referenceProductLabelTitles[0] ?? med.genericName;
    } else {
      matchKind = 'unverified-alias';
      const foundAlias = med.unverifiedAliases.find((a) => {
        const na = normalizeMedicineQuery(a);
        return na.length >= 2 && (normalized.includes(na) || na.includes(normalized));
      });
      matchedTerm = foundAlias ?? query.trim();
    }

    results.push({ medicine: med, matchKind, matchedTerm, score: bestScore });
  }

  return results
    .sort((a, b) => b.score - a.score)
    .map(({ medicine, matchKind, matchedTerm }) => ({ medicine, matchKind, matchedTerm }));
}

export function searchMedicineCatalogue(query: string): CatalogueMedicine[] {
  return searchMedicineCatalogueWithContext(query).map((m) => m.medicine);
}

export function resolveCanonicalIngredientsFromText(text: string): CanonicalIngredient[] {
  const normalized = normalizeMedicineQuery(text);
  if (!normalized) return [];

  const matched: CanonicalIngredient[] = [];
  for (const ingredient of Object.values(CANONICAL_INGREDIENTS)) {
    const hasMatch = ingredient.aliases.some((alias) => {
      const normAlias = normalizeMedicineQuery(alias);
      if (!normAlias) return false;
      const escaped = normAlias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const boundaryRegex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i');
      return boundaryRegex.test(normalized) || (normAlias.length >= 5 && normalized.includes(normAlias));
    });
    if (hasMatch) {
      matched.push(ingredient);
    }
  }
  return matched;
}

export function getCatalogueMedicineById(id: string | null | undefined): CatalogueMedicine | undefined {
  if (!id) return undefined;
  return MEDICINE_CATALOGUE.find((m) => m.id === id);
}
