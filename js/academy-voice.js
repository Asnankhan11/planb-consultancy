/* Modular browser SpeechSynthesis (TTS) and SpeechRecognition (STT) controller with graceful fallback. */
(() => {
  'use strict';

  function getSpeechRecognitionCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function findBestVoice(speechLocale) {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== 'function') return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const target = String(speechLocale || 'en-IN').toLowerCase();
    const base = target.split('-')[0];
    return voices.find(v => String(v.lang || '').toLowerCase() === target)
      || voices.find(v => String(v.lang || '').toLowerCase().startsWith(base + '-'))
      || voices.find(v => String(v.lang || '').toLowerCase() === base)
      || null;
  }

  function probeCapabilities(speechLocale) {
    const srCtor = getSpeechRecognitionCtor();
    const ttsAvailable = Boolean(window.speechSynthesis && typeof window.SpeechSynthesisUtterance !== 'undefined');
    const matchedVoice = ttsAvailable ? findBestVoice(speechLocale) : null;
    return {
      speechRecognitionAvailable: Boolean(srCtor),
      ttsAvailable,
      voiceInstalledForLang: Boolean(matchedVoice),
      voiceName: matchedVoice ? `${matchedVoice.name} (${matchedVoice.lang})` : null
    };
  }

  function speakQuestion(text, speechLocale, onStatus) {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
      if (onStatus) onStatus('Text-to-speech is not supported in this browser; read the question on screen.');
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(String(text || ''));
      utterance.lang = speechLocale || 'en-IN';
      const voice = findBestVoice(utterance.lang);
      if (voice) {
        utterance.voice = voice;
        if (onStatus) onStatus(`Speaking question via ${voice.name} (${voice.lang}).`);
      } else {
        if (onStatus) onStatus(`No dedicated ${utterance.lang} voice is installed in this browser; attempting fallback voice playback while showing full text on screen.`);
      }
      utterance.onerror = () => {
        if (onStatus) onStatus(`Voice playback unavailable for ${utterance.lang} on this device; read the question on screen.`);
      };
      utterance.onend = () => {
        if (onStatus) onStatus('Question playback finished. Record your spoken answer or type below.');
      };
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      if (onStatus) onStatus('Unable to start audio playback; use on-screen text.');
      return false;
    }
  }

  function stopSpeaking() {
    try { window.speechSynthesis?.cancel(); } catch {}
  }

  let activeRecognition = null;

  function startRecognition(speechLocale, handlers = {}) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      handlers.onError?.('Speech recognition is unavailable in this browser. Type or paste your answer in the transcript box below.');
      return null;
    }
    stopRecognition();
    const recognition = new Ctor();
    recognition.lang = speechLocale || 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => handlers.onStatus?.(`Listening in ${recognition.lang}… Speak clearly, then stop to review/edit transcript.`);
    recognition.onresult = event => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalChunk += transcript + ' ';
        else interimChunk += transcript;
      }
      if (finalChunk.trim()) handlers.onFinal?.(finalChunk.trim());
      handlers.onInterim?.(interimChunk.trim());
    };
    recognition.onerror = event => {
      const code = event?.error || 'unknown';
      const messages = {
        'not-allowed': 'Microphone permission was denied. Allow mic access or type your response in the text fallback below.',
        'service-not-allowed': 'Speech recognition service is blocked in this browser. Use the text fallback box below.',
        'audio-capture': 'No working microphone device was detected. Use the text fallback box below.',
        'language-not-supported': `Speech recognition does not support ${recognition.lang} on this browser. Type your response below.`,
        'no-speech': 'No speech was detected before timeout. Try speaking closer to the mic or type below.',
        network: 'Speech recognition needs network access in this browser; type your answer in the text fallback below.'
      };
      handlers.onError?.(messages[code] || `Speech recognition error (${code}). Edit or type your response below.`);
    };
    recognition.onend = () => {
      if (activeRecognition === recognition) activeRecognition = null;
      handlers.onEnd?.();
    };

    try {
      activeRecognition = recognition;
      recognition.start();
      return recognition;
    } catch {
      activeRecognition = null;
      handlers.onError?.('Could not start microphone capture. Use the text fallback box below.');
      return null;
    }
  }

  function stopRecognition() {
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch {}
      activeRecognition = null;
    }
  }

  window.PlanBAcademyVoice = {
    probeCapabilities,
    speakQuestion,
    stopSpeaking,
    startRecognition,
    stopRecognition
  };
})();
