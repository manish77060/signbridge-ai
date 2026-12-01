export type OutputLanguage = 'en' | 'hi';

export interface ISLSignMeta {
  signName: string;
  displayName: string;
  englishSpoken: string;
  hindiText: string;
  hinglishText: string;
  shortHint: string;
  keywords: string[];
}

export const ISL_SIGN_CATALOG: ISLSignMeta[] = [
  {
    signName: 'Namaste_Hello',
    displayName: 'Namaste / Hello',
    englishSpoken: 'Namaste',
    hindiText: 'नमस्ते',
    hinglishText: 'Namaste',
    shortHint: 'Open upright palm, 5 fingers together',
    keywords: ['namaste', 'hello', 'hi', 'hey', 'greetings', 'namaskar', 'नमस्ते', 'नमस्कार'],
  },
  {
    signName: 'Thank_You',
    displayName: 'Thank You',
    englishSpoken: 'Thank you',
    hindiText: 'धन्यवाद',
    hinglishText: 'Dhanyawad',
    shortHint: 'Flat hand near chin moving outward',
    keywords: ['thank you', 'thanks', 'thank', 'ty', 'shukriya', 'dhanyawad', 'धन्यवाद', 'शुक्रिया'],
  },
  {
    signName: 'Yes',
    displayName: 'Yes',
    englishSpoken: 'Yes',
    hindiText: 'हाँ',
    hinglishText: 'Haan',
    shortHint: 'Closed fist with thumb wrapped over',
    keywords: ['yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'agree', 'haan', 'ha', 'हाँ', 'जी'],
  },
  {
    signName: 'No',
    displayName: 'No',
    englishSpoken: 'No',
    hindiText: 'नहीं',
    hinglishText: 'Nahi',
    shortHint: 'Index & middle snap down to thumb',
    keywords: ['no', 'nope', 'not', 'never', 'nahi', 'nahin', 'na', 'नहीं'],
  },
  {
    signName: 'Please',
    displayName: 'Please',
    englishSpoken: 'Please',
    hindiText: 'कृपया',
    hinglishText: 'Kripya',
    shortHint: 'Flat palm placed on chest',
    keywords: ['please', 'pls', 'kindly', 'request', 'kripya', 'कृपया'],
  },
  {
    signName: 'Help',
    displayName: 'Help',
    englishSpoken: 'Help',
    hindiText: 'मदद',
    hinglishText: 'Madad',
    shortHint: 'Thumbs-up fist lifted on open palm',
    keywords: ['help', 'assist', 'support', 'emergency', 'madad', 'sahayata', 'मदद', 'सहायता'],
  },
  {
    signName: 'Good',
    displayName: 'Good / Super',
    englishSpoken: 'Good',
    hindiText: 'अच्छा',
    hinglishText: 'Accha',
    shortHint: 'Thumbs-up, four fingers curled',
    keywords: ['good', 'great', 'nice', 'super', 'fine', 'awesome', 'well', 'accha', 'acha', 'badhiya', 'अच्छा', 'बढ़िया'],
  },
  {
    signName: 'Bad',
    displayName: 'Bad',
    englishSpoken: 'Bad',
    hindiText: 'बुरा',
    hinglishText: 'Bura',
    shortHint: 'Thumbs-down from closed fist',
    keywords: ['bad', 'poor', 'wrong', 'terrible', 'bura', 'kharab', 'बुरा', 'खराब'],
  },
  {
    signName: 'Water',
    displayName: 'Water',
    englishSpoken: 'Water',
    hindiText: 'पानी',
    hinglishText: 'Paani',
    shortHint: 'W-hand (3 fingers up) near mouth',
    keywords: ['water', 'drink', 'thirsty', 'pani', 'paani', 'jal', 'पानी', 'जल'],
  },
  {
    signName: 'Food',
    displayName: 'Food / Eat',
    englishSpoken: 'Food',
    hindiText: 'खाना',
    hinglishText: 'Khaana',
    shortHint: 'Clustered fingertips tapping mouth',
    keywords: ['food', 'eat', 'meal', 'hungry', 'lunch', 'dinner', 'khana', 'khaana', 'bhojan', 'खाना', 'भोजन'],
  },
  {
    signName: 'Mother',
    displayName: 'Mother',
    englishSpoken: 'Mother',
    hindiText: 'माँ',
    hinglishText: 'Maa',
    shortHint: 'Open 5 hand thumb touching chin',
    keywords: ['mother', 'mom', 'mama', 'maa', 'mummy', 'माँ', 'माता'],
  },
  {
    signName: 'Father',
    displayName: 'Father',
    englishSpoken: 'Father',
    hindiText: 'पिता',
    hinglishText: 'Pita',
    shortHint: 'Open hand thumb touching forehead',
    keywords: ['father', 'dad', 'papa', 'pita', 'baba', 'पिता', 'पापा'],
  },
  {
    signName: 'I_Love_You',
    displayName: 'I Love You',
    englishSpoken: 'I love you',
    hindiText: 'मैं तुमसे प्यार करता हूँ',
    hinglishText: 'Pyar',
    shortHint: 'Thumb, index, and pinky extended',
    keywords: ['i love you', 'love', 'care', 'pyar', 'प्यार'],
  },
  {
    signName: 'Peace',
    displayName: 'Peace',
    englishSpoken: 'Peace',
    hindiText: 'शांति',
    hinglishText: 'Shanti',
    shortHint: 'V-sign with index and middle up',
    keywords: ['peace', 'victory', 'calm', 'shanti', 'शांति'],
  },
  {
    signName: 'Stop',
    displayName: 'Stop',
    englishSpoken: 'Stop',
    hindiText: 'रुको',
    hinglishText: 'Ruko',
    shortHint: 'Open palm pushed forward vertically',
    keywords: ['stop', 'wait', 'halt', 'pause', 'ruko', 'thamo', 'रुको'],
  },
];

const META_BY_SIGN = new Map<string, ISLSignMeta>(
  ISL_SIGN_CATALOG.map((item) => [item.signName, item])
);

export function getMetaForSign(signOrDisplayName: string): ISLSignMeta | undefined {
  if (!signOrDisplayName) return undefined;
  const direct = META_BY_SIGN.get(signOrDisplayName);
  if (direct) return direct;
  const norm = signOrDisplayName.toLowerCase().replace(/[^a-z0-9]/g, '');
  return ISL_SIGN_CATALOG.find(
    (item) =>
      item.signName.toLowerCase().replace(/[^a-z0-9]/g, '') === norm ||
      item.displayName.toLowerCase().replace(/[^a-z0-9]/g, '') === norm
  );
}

export function getLocalizedSignText(signOrDisplayName: string, lang: OutputLanguage): string {
  const meta = getMetaForSign(signOrDisplayName);
  if (!meta) return signOrDisplayName;
  return lang === 'hi' ? meta.hindiText : meta.englishSpoken;
}

/**
 * Converts recognized isolated sign sequence into natural English or Hindi sentences.
 */
export function composeNaturalSentence(tokens: string[], lang: OutputLanguage): string {
  if (tokens.length === 0) return '';

  const signs = tokens.map((t) => getMetaForSign(t)?.signName || t);
  const key = [...new Set(signs)].sort().join('+');

  const PHRASE_TEMPLATES: Record<string, { en: string; hi: string }> = {
    'Please+Water': {
      en: 'Please give me some water.',
      hi: 'कृपया मुझे थोड़ा पानी दें।',
    },
    'Food+Please': {
      en: 'Please give me some food.',
      hi: 'कृपया मुझे खाना दें।',
    },
    'Help+Please': {
      en: 'Please help me.',
      hi: 'कृपया मेरी मदद करें।',
    },
    'Help+Mother': {
      en: 'Please help my mother.',
      hi: 'कृपया मेरी माँ की मदद करें।',
    },
    'Father+Help': {
      en: 'Please help my father.',
      hi: 'कृपया मेरे पिता की मदद करें।',
    },
    'Namaste_Hello+Thank_You': {
      en: 'Namaste! Thank you very much.',
      hi: 'नमस्ते! बहुत-बहुत धन्यवाद।',
    },
    'Good+Thank_You': {
      en: 'That is very good, thank you!',
      hi: 'बहुत अच्छा, धन्यवाद!',
    },
    'No+Thank_You': {
      en: 'No, thank you.',
      hi: 'नहीं, धन्यवाद।',
    },
    'Please+Stop': {
      en: 'Please stop for a moment.',
      hi: 'कृपया एक पल रुकिए।',
    },
    'Food+Water': {
      en: 'I need food and water.',
      hi: 'मुझे खाना और पानी चाहिए।',
    },
  };

  if (signs.length >= 2 && PHRASE_TEMPLATES[key]) {
    return PHRASE_TEMPLATES[key][lang];
  }

  const localized = tokens.map((t) => getLocalizedSignText(t, lang));
  if (lang === 'hi') {
    return `${localized.join(' ')}।`;
  }
  const joined = localized.join(' ');
  return joined.charAt(0).toUpperCase() + joined.slice(1) + '.';
}

export interface BidirectionalSignStep {
  signName: string;
  displayName: string;
  hindiText: string;
  matchedPhrase: string;
}

/**
 * Parses spoken or typed English/Hindi/Hinglish text into an ordered sequence
 * of supported ISL signs for Two-Way Hearing -> Deaf visual reply playback.
 */
export function parseTextToSignSequence(input: string): BidirectionalSignStep[] {
  const cleaned = input
    .toLowerCase()
    .replace(/[.,!?;:"'()।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  // Build phrase->meta lookup sorted longest-first so multi-word phrases match before single words
  const entries: { phrase: string; meta: ISLSignMeta }[] = [];
  for (const meta of ISL_SIGN_CATALOG) {
    for (const kw of meta.keywords) {
      entries.push({ phrase: kw.toLowerCase(), meta });
    }
  }
  entries.sort((a, b) => b.phrase.length - a.phrase.length);

  const steps: BidirectionalSignStep[] = [];
  let cursor = 0;

  while (cursor < cleaned.length) {
    if (cleaned[cursor] === ' ') {
      cursor += 1;
      continue;
    }

    const slice = cleaned.slice(cursor);
    let matched: { phrase: string; meta: ISLSignMeta } | null = null;

    for (const entry of entries) {
      if (slice.startsWith(entry.phrase)) {
        const nextChar = slice[entry.phrase.length];
        if (nextChar === undefined || nextChar === ' ') {
          matched = entry;
          break;
        }
      }
    }

    if (matched) {
      steps.push({
        signName: matched.meta.signName,
        displayName: matched.meta.displayName,
        hindiText: matched.meta.hindiText,
        matchedPhrase: matched.phrase,
      });
      cursor += matched.phrase.length;
    } else {
      const nextSpace = cleaned.indexOf(' ', cursor);
      cursor = nextSpace === -1 ? cleaned.length : nextSpace + 1;
    }
  }

  return steps;
}

export const CONVERSATION_PRESETS: { label: string; text: string }[] = [
  { label: 'Welcome & Offer Water', text: 'Namaste, please take water' },
  { label: 'Offer Help', text: 'Yes, please help mother and father' },
  { label: 'Acknowledge & Thank', text: 'Good, thank you, peace' },
  { label: 'Polite Pause', text: 'Please stop, no bad' },
];
