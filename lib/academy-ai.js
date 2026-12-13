'use strict';
/* Server-only Multilingual AI Interview Engine (English, Hindi, Marathi).
 * Supports Text & Voice transcript evaluation, adaptive follow-ups, Hindi/Marathi -> English coaching,
 * server-side LLM integration when configured, and honest structured-rubric fallback.
 * Never expose server API keys to the client. */

const SUPPORTED_LANGUAGES = {
  en: { code: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN' },
  hi: { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN' },
  mr: { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechLocale: 'mr-IN' }
};

const SUPPORTED_MODES = ['TEXT', 'VOICE'];

const TRACK_BANKS = {
  'HR Interview Preparation': {
    en: {
      intro: 'Tell me about yourself, your education or work background, and why this role fits your career goals.',
      mid: 'How do you handle work pressure or rotational shift timings while staying reliable?',
      close: 'What are your salary expectations, and how soon can you start if selected?',
      followups: {
        short: 'Can you expand slightly by sharing one practical achievement or responsibility from college or previous work?',
        example: 'Could you give a specific example of a challenge you handled calmly and what result you achieved?'
      },
      englishSample: 'I am a graduate based in Akola with strong Hindi and English communication skills. Over the last year, I practised handling structured customer enquiries and teamwork projects on strict timelines. I am comfortable with full-time shifts and eager to contribute reliably to your HR team.'
    },
    hi: {
      intro: 'अपने बारे में, अपनी शिक्षा या अनुभव के बारे में बताएं, और आप इस नौकरी के लिए क्यों आवेदन कर रहे हैं?',
      mid: 'काम के दबाव या रोटेशनल शिफ्ट के समय आप अपनी नियमितता और शांत स्वभाव कैसे बनाए रखते हैं?',
      close: 'आपकी सैलरी अपेक्षाएं क्या हैं और चयन होने पर आप कितने समय में जॉइन कर सकते हैं?',
      followups: {
        short: 'कृपया अपने कॉलेज प्रोजेक्ट या पिछले अनुभव का एक छोटा उदाहरण भी जोड़ें।',
        example: 'क्या आप किसी एक कठिन परिस्थिति का उदाहरण दे सकते हैं जिसे आपने धैर्य से संभाला?'
      },
      englishSample: 'I have completed my graduation and hold strong communication skills in Hindi and English. I am comfortable with full-time day or rotational shifts and focus on completing daily targets accurately and politely.'
    },
    mr: {
      intro: 'तुमची स्वतःची ओळख, शिक्षण किंवा कामाचा अनुभव सांगा आणि तुम्ही या पदासाठी अर्ज का केला आहे?',
      mid: 'कामाचा ताण किंवा रोटेशनल शिफ्ट असताना तुम्ही तुमची नियमितता आणि शांतपणा कसा टिकवता?',
      close: 'तुमची पगाराची अपेक्षा काय आहे आणि निवड झाल्यास तुम्ही कधीपासून रुजू होऊ शकता?',
      followups: {
        short: 'कृपया तुमच्या कॉलेज प्रोजेक्ट किंवा मागील कामाचे एक छोटे व्यावहारिक उदाहरण जोडा.',
        example: 'तुम्ही शांतपणे हाताळलेल्या एखाद्या कठीण परिस्थितीचे किंवा ग्राहकाच्या समस्येचे उदाहरण देऊ शकाल का?'
      },
      englishSample: 'I have completed my degree and communicate clearly in Marathi, Hindi, and English. I am ready for full-time shifts and committed to meeting daily quality targets responsibly.'
    }
  },
  'Customer Support Interview': {
    en: {
      intro: 'Why do you want to work in Customer Support, and what makes a support interaction successful?',
      mid: 'How would you respond if a customer calls repeatedly and feels angry about a delayed refund or delivery?',
      close: 'When handling multiple chats or calls daily, how do you balance speed with accuracy?',
      followups: {
        short: 'Can you tell me the exact opening empathy line you would say to calm that customer first?',
        example: 'After apologising, what two verification details would you check before promising a resolution timeline?'
      },
      englishSample: 'I understand how frustrating that delay must be for you. Please share your registered mobile or order ID so I can check the exact status right now and give you a clear update.'
    },
    hi: {
      intro: 'आप कस्टमर सपोर्ट क्षेत्र में क्यों काम करना चाहते हैं और एक अच्छे सपोर्ट अनुभव की क्या पहचान है?',
      mid: 'यदि कोई ग्राहक देरी से रिफंड या डिलीवरी को लेकर बहुत गुस्से में कॉल करे, तो आप पहली प्रतिक्रिया क्या देंगे?',
      close: 'कई चैट या कॉल संभालते समय आप गति और सटीकता में संतुलन कैसे रखते हैं?',
      followups: {
        short: 'कृपया वह सटीक पहला वाक्य बताएं जिससे आप ग्राहक को शांत करेंगे।',
        example: 'सहानुभूति जताने के बाद आप समाधान बताने से पहले कौन-सी जानकारी वेरिफाई करेंगे?'
      },
      englishSample: 'I completely understand your concern regarding the delay. Let me verify your order reference immediately so I can provide an accurate status and resolution timeline.'
    },
    mr: {
      intro: 'तुम्हाला कस्टमर सपोर्ट क्षेत्रात काम का करायचे आहे आणि उत्तम ग्राहक सेवेची मुख्य वैशिष्ट्ये कोणती?',
      mid: 'रिफंड किंवा डिलिव्हरी उशिरा झाल्यामुळे एखादा ग्राहक खूप रागावलेला असेल, तर तुम्ही पहिला प्रतिसाद कसा द्याल?',
      close: 'एकाच वेळी अनेक कॉल्स किंवा चॅट्स हाताळताना तुम्ही वेग आणि अचूकता कशी सांभाळता?',
      followups: {
        short: 'ग्राहकाला शांत करण्यासाठी तुम्ही सुरुवातीला कोणते नेमके वाक्य बोलाल ते सांगा.',
        example: 'दिलगिरी व्यक्त केल्यानंतर तुम्ही समस्येचे निराकरण करण्यासाठी कोणती माहिती तपासाल?'
      },
      englishSample: 'I apologise for the inconvenience caused by this delay. Could you please confirm your order number so I can check the current status and guide you with the next steps right away?'
    }
  },
  'Telecalling & Sales Interview': {
    en: {
      intro: 'How do you open an outbound sales call in the first 10 seconds so the prospect keeps listening?',
      mid: 'If a prospect says "Your service is too expensive right now," how do you respond professionally?',
      close: 'How do you organise follow-up calls without sounding pushy or forgetting client details?',
      followups: {
        short: 'What one qualifying question would you ask before pitching pricing details?',
        example: 'How would you summarise the product value clearly in two short sentences?'
      },
      englishSample: 'Good morning, I am calling regarding career guidance programmes matched to your preferences. Do you have two quick minutes so I can understand your goals first before sharing relevant options?'
    },
    hi: {
      intro: 'आउटबाउंड सेल्स कॉल के पहले 10 सेकंड में आप ग्राहक का ध्यान कैसे आकर्षित करते हैं?',
      mid: 'यदि ग्राहक कहे कि "यह अभी काफी महंगा है," तो आप पेशेवर तरीके से क्या जवाब देंगे?',
      close: 'आप बिना दबाव डाले सही समय पर फॉलो-अप कॉल और CRM नोट्स कैसे मैनेज करते हैं?',
      followups: {
        short: 'प्रोडक्ट बताने से पहले आप ग्राहक से कौन-सा एक सवाल पूछेंगे ताकि उनकी जरूरत समझ सकें?',
        example: 'बिना गलत वादे किए आप मुख्य लाभ दो सरल वाक्यों में कैसे समझाएंगे?'
      },
      englishSample: 'I understand you want to review the value before deciding. May I ask what specific outcome matters most to you right now so I can explain only the relevant features?'
    },
    mr: {
      intro: 'आउटबाउंड सेल्स कॉलच्या पहिल्या १० सेकंदांत तुम्ही ग्राहकाचा विश्वास आणि लक्ष कसे मिळवता?',
      mid: 'ग्राहकाने "सध्या ही सेवा खूप महाग वाटते" असे म्हटल्यास तुम्ही व्यावसायिक उत्तर कसे द्याल?',
      close: 'ग्राहकावर दबाव न आणता तुम्ही फॉलो-अप कॉल्स आणि नोंदी कशा व्यवस्थित ठेवता?',
      followups: {
        short: 'माहिती सांगण्यापूर्वी ग्राहकाची गरज समजून घेण्यासाठी तुम्ही कोणता एक प्रश्न विचाराल?',
        example: 'कोणतेही खोटे आश्वासन न देता तुम्ही दोन सोप्या वाक्यांत सेवेचा फायदा कसा समजावून सांगाल?'
      },
      englishSample: 'Thank you for sharing your budget concern. Let me explain what ongoing support is included so we can see whether this option genuinely fits your timeline.'
    }
  }
};

function getTrackBank(roleTrack, lang) {
  const bank = TRACK_BANKS[roleTrack] || TRACK_BANKS['HR Interview Preparation'];
  return bank[lang] || bank.en;
}

const MESSAGES = {
  en: {
    providerRubric: 'Structured Multilingual Coach (Rule-based rubric active; connect server LLM key for generative AI)',
    providerLlm: 'Connected Server AI Evaluator',
    strengthsGoodLength: 'Good response depth with clear complete thoughts.',
    strengthsShortWarning: 'Your answer is quite brief — interviewers prefer 35–90 words with a real example.',
    strengthsActionWords: 'Strong action-oriented phrasing and customer/role awareness.',
    improveAddExample: 'Include one concrete example (Situation, Task, Action, Result) to back up your claim.',
    improveClearEnding: 'Close with a confident summary linking your skill to the target role.',
    improveAvoidFiller: 'Replace vague statements with specific details like shift readiness, tools, or metrics.',
    reportHeading: 'Final Interview Performance Report',
    reportSummaryHigh: 'Strong interview readiness. Answers are structured, relevant, and clear for screening rounds.',
    reportSummaryMid: 'Solid foundation. Expand brief answers with real STAR examples and direct closing lines.',
    reportSummaryLow: 'Needs more structured practice. Aim for 3 clear sentences per question: context, action, and readiness.',
    vocabTips: ['"I did all work" -> "I handled daily operations and coordination"', '"Customer angry" -> "Upset caller requiring calm de-escalation"', '"I will try" -> "I will follow up proactively within timelines"'],
    grammarTips: ['Keep sentences to 10–14 words using Subject + Verb + Object.', 'Use polite modal questions: "Could you please confirm..." instead of direct commands.']
  },
  hi: {
    providerRubric: 'संरचित बहुभाषी कोच (रूब्रिक मूल्यांकन सक्रिय; जनरेटिव AI के लिए सर्वर कुंजी जोड़ें)',
    providerLlm: 'कनेक्टेड सर्वर AI मूल्यांकनकर्ता',
    strengthsGoodLength: 'आपके उत्तर की लंबाई संतुलित है और विचार स्पष्ट हैं।',
    strengthsShortWarning: 'आपका उत्तर थोड़ा संक्षिप्त है — इंटरव्यू में 35–80 शब्दों में एक ठोस उदाहरण जोड़ना बेहतर होता है।',
    strengthsActionWords: 'उत्तर में भूमिका की समझ और सकारात्मक कार्यशैली दिखाई देती है।',
    improveAddExample: 'अपनी बात साबित करने के लिए कॉलेज प्रोजेक्ट या पिछले काम का एक वास्तविक उदाहरण जोड़ें।',
    improveClearEnding: 'अंत में एक स्पष्ट वाक्य जोड़ें कि आप इस भूमिका के लिए कैसे तैयार हैं।',
    improveAvoidFiller: 'अस्पष्ट वाक्यों के बजाय शिफ्ट टाइमिंग, भाषा या टूल की सटीक जानकारी दें।',
    reportHeading: 'अंतिम इंटरव्यू प्रदर्शन रिपोर्ट',
    reportSummaryHigh: 'उत्कृष्ट तैयारी। आपके उत्तर स्पष्ट, प्रासंगिक और एचआर/कस्टमर सपोर्ट राउंड के लिए उपयुक्त हैं।',
    reportSummaryMid: 'अच्छी शुरुआत। छोटे उत्तरों में व्यावहारिक उदाहरण और आत्मविश्वास भरा निष्कर्ष जोड़ें।',
    reportSummaryLow: 'अधिक अभ्यास की आवश्यकता है। हर उत्तर में 3 स्पष्ट वाक्य रखें: परिचय, कार्य और परिणाम।',
    vocabTips: ['"मैं कोशिश करूँगा" -> English: "I will take ownership and resolve this promptly."', '"कस्टमर गुस्सा था" -> English: "The customer was frustrated, so I acknowledged their concern calmly."', '"मैंने सब काम किया" -> English: "I managed daily tracking and customer follow-ups."'],
    grammarTips: ['अंग्रेज़ी बोलते समय 8–12 शब्दों के सरल वाक्य (Subject + Verb + Object) उपयोग करें।', 'सीधे आदेश की जगह विनम्र वाक्य बोलें: "Could you please confirm your order ID?"']
  },
  mr: {
    providerRubric: 'संरचित बहुभाषिक कोच (रूब्रिक मूल्यांकन सुरू; जनरेटिव्ह AI साठी सर्व्हर की जोडा)',
    providerLlm: 'कनेक्टेड सर्व्हर AI मूल्यमापक',
    strengthsGoodLength: 'तुमच्या उत्तराची लांबी चांगली आहे आणि मुद्दे स्पष्ट आहेत.',
    strengthsShortWarning: 'तुमचे उत्तर थोडे लहान आहे — मुलाखतीत ३५–८० शब्दांत एक प्रत्यक्ष उदाहरण देणे अधिक प्रभावी ठरते.',
    strengthsActionWords: 'उत्तरामध्ये जबाबदारीची जाणीव आणि व्यावसायिक दृष्टिकोन दिसतो.',
    improveAddExample: 'तुमचे कौशल्य सिद्ध करण्यासाठी कॉलेज प्रोजेक्ट किंवा मागील कामाचे एक खरे उदाहरण सांगा.',
    improveClearEnding: 'शेवटी तुम्ही या पदासाठी कसे सज्ज आहात हे एका ठाम वाक्यात स्पष्ट करा.',
    improveAvoidFiller: 'सामान्य विधानांऐवजी शिफ्टची तयारी, भाषा कौशल्य किंवा साधनांची नेमकी माहिती द्या.',
    reportHeading: 'अंतिम मुलाखत कामगिरी अहवाल',
    reportSummaryHigh: 'उत्तम तयारी. तुमची उत्तरे स्पष्ट, विषयाला धरून आणि मुलाखतीच्या फेरीसाठी प्रभावी आहेत.',
    reportSummaryMid: 'चांगला पाया आहे. लहान उत्तरांमध्ये STAR पद्धतीचे उदाहरण आणि स्पष्ट समारोप जोडा.',
    reportSummaryLow: 'अधिक सरावाची गरज आहे. प्रत्येक प्रश्नासाठी ३ सुटसुटीत वाक्ये वापरा: पार्श्वभूमी, कृती आणि तयारी.',
    vocabTips: ['"मी प्रयत्न करेन" -> English: "I will ensure timely follow-up and clear resolution."', '"ग्राहक रागावले होते" -> English: "I de-escalated the frustrated caller with empathy."', '"मी सगळे काम पाहिले" -> English: "I coordinated daily tasks and reporting accurately."'],
    grammarTips: ['इंग्रजी बोलताना ८–१२ शब्दांची साधी वाक्यरचना (Subject + Verb + Object) वापरा.', 'थेट आज्ञा न देता नम्र वाक्य वापरा: "Could you please share your reference number?"']
  }
};

function sanitizeLanguage(lang) {
  const code = String(lang || 'en').trim().toLowerCase();
  return SUPPORTED_LANGUAGES[code] ? code : 'en';
}

function sanitizeMode(mode) {
  const upper = String(mode || 'TEXT').trim().toUpperCase();
  return SUPPORTED_MODES.includes(upper) ? upper : 'TEXT';
}

function activeProviderInfo() {
  if (process.env.OPENAI_API_KEY) {
    return { kind: 'openai', connected: true, label: 'OpenAI Server Provider' };
  }
  if (process.env.GEMINI_API_KEY) {
    return { kind: 'gemini', connected: true, label: 'Gemini Server Provider' };
  }
  return { kind: 'structured-rubric', connected: false, label: 'Structured Multilingual Coach' };
}

function buildOpeningQuestion(roleTrack, lang) {
  const safeLang = sanitizeLanguage(lang);
  const bank = getTrackBank(roleTrack, safeLang);
  return {
    questionNumber: 1,
    questionText: bank.intro,
    speechLocale: SUPPORTED_LANGUAGES[safeLang].speechLocale,
    language: safeLang
  };
}

function heuristicEvaluateTurn({ roleTrack, language, turnNumber, totalQuestions, questionText, answerText, englishCoaching }) {
  const lang = sanitizeLanguage(language);
  const msg = MESSAGES[lang];
  const bank = getTrackBank(roleTrack, lang);
  const trimmed = String(answerText || '').trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCount = trimmed.length;

  let score = 52;
  if (wordCount >= 12) score += 12;
  if (wordCount >= 25) score += 14;
  if (wordCount >= 45) score += 10;
  if (/[.।?!,]/.test(trimmed)) score += 5;

  const positiveTokens = /(experience|project|customer|empathy|listen|shift|full-time|graduate|follow|resolve|order|calm|अनुभव|प्रोजेक्ट|ग्राहक|शिफ्ट|मदद|शांत|समाधान|उदाहरण|अनुभवी|मुलाखत|ग्राहका|वेळ|काळजी|तयार)/i;
  if (positiveTokens.test(trimmed)) score += 7;
  score = Math.min(96, Math.max(35, score));

  const strengths = [];
  const improvements = [];
  if (wordCount >= 20) strengths.push(msg.strengthsGoodLength);
  else improvements.push(msg.strengthsShortWarning);

  if (positiveTokens.test(trimmed)) strengths.push(msg.strengthsActionWords);
  else improvements.push(msg.improveAvoidFiller);

  if (wordCount < 35) improvements.push(msg.improveAddExample);
  improvements.push(msg.improveClearEnding);

  let nextQuestion = null;
  if (turnNumber < totalQuestions) {
    if (turnNumber === 1) {
      nextQuestion = wordCount < 18 ? bank.followups.short : bank.mid;
    } else if (turnNumber === 2) {
      nextQuestion = bank.close;
    } else {
      nextQuestion = bank.followups.example;
    }
  }

  const evaluationInLanguage = `${msg[score >= 78 ? 'reportSummaryHigh' : score >= 60 ? 'reportSummaryMid' : 'reportSummaryLow']} (${wordCount} words, ${charCount} chars)`;

  const includeEnglish = Boolean(englishCoaching) && (lang === 'hi' || lang === 'mr');
  return {
    provider: 'structured-rubric',
    language: lang,
    score,
    evaluationSummary: evaluationInLanguage,
    strengths,
    improvements,
    followupQuestion: nextQuestion,
    englishImprovement: includeEnglish
      ? {
          originalTranscript: trimmed,
          selectedLanguageEvaluation: evaluationInLanguage,
          suggestedEnglishAnswer: bank.englishSample,
          vocabularyImprovements: msg.vocabTips,
          grammarImprovements: msg.grammarTips
        }
      : null
  };
}

async function tryServerLlmEvaluation({ roleTrack, language, turnNumber, totalQuestions, questionText, answerText, englishCoaching }) {
  const provider = activeProviderInfo();
  if (!provider.connected) return null;

  const langMeta = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES.en;
  const systemPrompt = [
    `You are an interview coach for Plan B Careers.`,
    `ALL feedback, strengths, improvements, and followupQuestion MUST be written strictly in ${langMeta.label} (${langMeta.nativeLabel}).`,
    englishCoaching && (language === 'hi' || language === 'mr')
      ? `Also populate englishImprovement with suggestedEnglishAnswer (professional English version), vocabularyImprovements (3 strings), and grammarImprovements (2 strings).`
      : `Set englishImprovement to null.`,
    `Respond strictly as JSON with keys: score (0-100 integer), evaluationSummary (string), strengths (array of strings), improvements (array of strings), followupQuestion (string or null if turnNumber >= totalQuestions), englishImprovement (object or null).`
  ].join(' ');

  const userPrompt = JSON.stringify({ roleTrack, language, turnNumber, totalQuestions, questionText, answerText, englishCoaching: Boolean(englishCoaching) });

  try {
    if (provider.kind === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (!resp.ok) return null;
      const payload = await resp.json();
      const parsed = JSON.parse(payload?.choices?.[0]?.message?.content || '{}');
      if (typeof parsed.score === 'number' && parsed.evaluationSummary) {
        return {
          provider: 'openai',
          language,
          score: Math.min(100, Math.max(0, Math.round(parsed.score))),
          evaluationSummary: String(parsed.evaluationSummary),
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String) : [],
          followupQuestion: turnNumber < totalQuestions ? (parsed.followupQuestion ? String(parsed.followupQuestion) : null) : null,
          englishImprovement: englishCoaching && (language === 'hi' || language === 'mr') && parsed.englishImprovement
            ? {
                originalTranscript: String(answerText),
                selectedLanguageEvaluation: String(parsed.evaluationSummary),
                suggestedEnglishAnswer: String(parsed.englishImprovement.suggestedEnglishAnswer || ''),
                vocabularyImprovements: Array.isArray(parsed.englishImprovement.vocabularyImprovements) ? parsed.englishImprovement.vocabularyImprovements.map(String) : [],
                grammarImprovements: Array.isArray(parsed.englishImprovement.grammarImprovements) ? parsed.englishImprovement.grammarImprovements.map(String) : []
              }
            : null
        };
      }
    } else if (provider.kind === 'gemini') {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: systemPrompt + '\n\nInput:\n' + userPrompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (!resp.ok) return null;
      const payload = await resp.json();
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(rawText);
      if (typeof parsed.score === 'number' && parsed.evaluationSummary) {
        return {
          provider: 'gemini',
          language,
          score: Math.min(100, Math.max(0, Math.round(parsed.score))),
          evaluationSummary: String(parsed.evaluationSummary),
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String) : [],
          followupQuestion: turnNumber < totalQuestions ? (parsed.followupQuestion ? String(parsed.followupQuestion) : null) : null,
          englishImprovement: englishCoaching && (language === 'hi' || language === 'mr') && parsed.englishImprovement
            ? {
                originalTranscript: String(answerText),
                selectedLanguageEvaluation: String(parsed.evaluationSummary),
                suggestedEnglishAnswer: String(parsed.englishImprovement.suggestedEnglishAnswer || ''),
                vocabularyImprovements: Array.isArray(parsed.englishImprovement.vocabularyImprovements) ? parsed.englishImprovement.vocabularyImprovements.map(String) : [],
                grammarImprovements: Array.isArray(parsed.englishImprovement.grammarImprovements) ? parsed.englishImprovement.grammarImprovements.map(String) : []
              }
            : null
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function evaluateTurn(params) {
  const safeParams = { ...params, language: sanitizeLanguage(params.language) };
  const llm = await tryServerLlmEvaluation(safeParams);
  return llm || heuristicEvaluateTurn(safeParams);
}

function generateFinalReport({ session, turns }) {
  const lang = sanitizeLanguage(session.language);
  const msg = MESSAGES[lang];
  const avgScore = turns.length
    ? Math.round(turns.reduce((sum, t) => sum + Number(t.score || 0), 0) / turns.length)
    : 0;
  const summaryKey = avgScore >= 78 ? 'reportSummaryHigh' : avgScore >= 60 ? 'reportSummaryMid' : 'reportSummaryLow';
  const strengths = [];
  const improvements = [];
  const englishSummaries = [];

  for (const t of turns) {
    let ev = null;
    try { ev = JSON.parse(t.evaluation_json || 'null'); } catch {}
    if (ev?.strengths) strengths.push(...ev.strengths);
    if (ev?.improvements) improvements.push(...ev.improvements);
    if (ev?.englishImprovement) englishSummaries.push(ev.englishImprovement);
  }

  return {
    language: lang,
    languageLabel: SUPPORTED_LANGUAGES[lang].label,
    mode: session.mode,
    roleTrack: session.role_track,
    heading: msg.reportHeading,
    overallScore: avgScore,
    turnsCompleted: turns.length,
    summary: msg[summaryKey],
    topStrengths: [...new Set(strengths)].slice(0, 4),
    keyImprovements: [...new Set(improvements)].slice(0, 4),
    englishCoachingIncluded: Boolean(session.english_coaching) && (lang === 'hi' || lang === 'mr'),
    englishCoachingHighlights: englishSummaries.slice(-2)
  };
}

module.exports = {
  SUPPORTED_LANGUAGES,
  SUPPORTED_MODES,
  sanitizeLanguage,
  sanitizeMode,
  activeProviderInfo,
  buildOpeningQuestion,
  evaluateTurn,
  generateFinalReport
};
