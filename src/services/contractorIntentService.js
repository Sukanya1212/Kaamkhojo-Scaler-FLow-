/**
 * Contractor Voice Intent Parsing Service
 * Parses contractor spoken commands for creating jobs, reviewing jobs, viewing applications, etc.
 *
 * Example input:
 * "Mujhe kal Kanpur mein 3 labour aur 2 rajmistri chahiye. Labour ko 500 rupaye aur rajmistri ko 800 rupaye daily dunga."
 *
 * Structured output:
 * {
 *   intent: "CREATE_JOB",
 *   location: "Kanpur",
 *   startDate: "Tomorrow",
 *   workers: [
 *     { skill: "Labour", skillLabel: "मजदूर (Labour)", quantity: 3, dailyWage: 500 },
 *     { skill: "Rajmistri", skillLabel: "राजमिस्त्री (Mason)", quantity: 2, dailyWage: 800 }
 *   ],
 *   paymentType: "Daily",
 *   isComplete: true,
 *   followUpQuestion: null,
 *   rawText: "..."
 * }
 */

const SKILL_PATTERNS = [
  {
    key: 'Rajmistri',
    labelHi: 'राजमिस्त्री (Mason)',
    patterns: [/rajmistri/i, /raj\s*mistri/i, /mistri/i, /mason/i, /राजमिस्त्री/i, /मिस्त्री/i]
  },
  {
    key: 'Labour',
    labelHi: 'मजदूर (Labour)',
    patterns: [/labour/i, /labor/i, /mazdoor/i, /majdoor/i, /beldar/i, /मजदूर/i, /बेलदार/i, /लेबर/i]
  },
  {
    key: 'Electrician',
    labelHi: 'इलेक्ट्रीशियन (Electrician)',
    patterns: [/electrician/i, /bijli/i, /wiring/i, /इलेक्ट्रीशियन/i, /बिजली/i]
  },
  {
    key: 'Plumber',
    labelHi: 'प्लंबर (Plumber)',
    patterns: [/plumber/i, /nal/i, /pipe/i, /pipeline/i, /प्लंबर/i, /नल/i]
  },
  {
    key: 'Carpenter',
    labelHi: 'बढ़ई (Carpenter)',
    patterns: [/carpenter/i, /badhai/i, /woodwork/i, /कारपेंटर/i, /बढ़ई/i]
  },
  {
    key: 'Painter',
    labelHi: 'पेंटर (Painter)',
    patterns: [/painter/i, /paint/i, /safedi/i, /putty/i, /पेंटर/i, /रंगाई/i]
  }
];

const LOCATION_PATTERNS = [
  { name: 'Kanpur', patterns: [/kanpur/i, /कानपुर/i, /kalyanpur/i, /kakadeo/i, /barra/i, /swaroop\s*nagar/i, /govind\s*nagar/i] },
  { name: 'Lucknow', patterns: [/lucknow/i, /लखनऊ/i, /hazratganj/i, /gomti\s*nagar/i, /alambagh/i, /indira\s*nagar/i, /charbagh/i, /गोमती/i, /आलमबाग/i] },
  { name: 'Agra', patterns: [/agra/i, /आगरा/i, /tajganj/i, /sikandra/i, /dayalbagh/i, /ताजगंज/i, /सिकंदरा/i] },
  { name: 'Prayagraj', patterns: [/prayagraj/i, /allahabad/i, /इलाहाबाद/i, /प्रयागराज/i, /naini/i, /jhunsi/i, /नैनी/i] },
  { name: 'Varanasi', patterns: [/varanasi/i, /banaras/i, /kashi/i, /बनारस/i, /वाराणसी/i, /काशी/i, /lanka/i, /sigra/i, /bhelupur/i, /लंका/i, /सिगरा/i] },
  { name: 'Delhi', patterns: [/delhi/i, /dilli/i, /दिल्ली/i, /noida/i, /gurgaon/i] }
];

const DATE_PATTERNS = [
  { label: 'Today (आज से)', patterns: [/aaj/i, /today/i, /aaj\s*se/i, /आज/i, /तुरंत/i] },
  { label: 'Tomorrow (कल से)', patterns: [/kal/i, /tomorrow/i, /kal\s*se/i, /कल/i] },
  { label: 'Monday (सोमवार से)', patterns: [/somwar/i, /monday/i, /सोमवार/i] },
  { label: 'In 2 Days (2 दिन में)', patterns: [/2\s*din/i, /two\s*days/i, /दो\s*दिन/i] }
];

// Helper: parse Hindi/English spoken numbers
function parseNumberWord(word) {
  if (!word) return null;
  const num = parseInt(word, 10);
  if (!isNaN(num)) return num;

  const map = {
    'ek': 1, 'one': 1, 'एक': 1,
    'do': 2, 'two': 2, 'दो': 2,
    'teen': 3, 'three': 3, 'तीन': 3,
    'chaar': 4, 'char': 4, 'four': 4, 'चार': 4,
    'paanch': 5, 'panch': 5, 'five': 5, 'पाँच': 5, 'पांच': 5,
    'chhah': 6, 'che': 6, 'six': 6, 'छह': 6,
    'saat': 7, 'seven': 7, 'सात': 7,
    'aath': 8, 'eight': 8, 'आठ': 8,
    'nau': 9, 'nine': 9, 'नौ': 9,
    'das': 10, 'ten': 10, 'दस': 10
  };
  return map[word.toLowerCase()] || null;
}

export function parseContractorQuery(text, lang = 'hi-IN') {
  if (!text || typeof text !== 'string') {
    return {
      intent: 'UNKNOWN',
      rawText: '',
      isComplete: false,
      followUpQuestion: 'How many workers and which trade do you need? Please tell me.',
      followUpQuestionHi: 'आपको कितने और किस तरह के कारीगर चाहिए? कृपया बोलकर बताएं।'
    };
  }

  const cleanText = text.trim();
  const lower = cleanText.toLowerCase();

  // Intent 1: View Applications
  if (/application.*dekh|kisne.*apply.*kiya|kaun.*aaya|aavedan|applications/i.test(lower)) {
    return {
      intent: 'VIEW_APPLICATIONS',
      rawText: cleanText,
      isComplete: true
    };
  }

  // Intent 2: View Posted Jobs
  if (/meri.*job|posted.*job|jobs.*dikhao|purani.*job|my.*jobs/i.test(lower)) {
    return {
      intent: 'VIEW_POSTED_JOBS',
      rawText: cleanText,
      isComplete: true
    };
  }

  // Intent 3: Mark Job Filled
  if (/job.*bhar.*gayi|band.*karo|full.*ho.*gayi|mark.*filled/i.test(lower)) {
    return {
      intent: 'MARK_JOB_FILLED',
      rawText: cleanText,
      isComplete: true
    };
  }

  // Primary Intent: CREATE_JOB
  // Extract Location
  let detectedLocation = null;
  for (const loc of LOCATION_PATTERNS) {
    for (const pat of loc.patterns) {
      if (pat.test(lower)) {
        detectedLocation = loc.name;
        break;
      }
    }
    if (detectedLocation) break;
  }

  // Extract Start Date
  let detectedDate = 'Tomorrow (कल से)'; // Sensible default
  for (const d of DATE_PATTERNS) {
    for (const pat of d.patterns) {
      if (pat.test(lower)) {
        detectedDate = d.label;
        break;
      }
    }
  }

  // Extract Payment Type
  let paymentType = 'Daily Cash (रोजाना नकद)';
  if (/hafte|weekly|hafta|साप्ताहिक/i.test(lower)) {
    paymentType = 'Weekly (साप्ताहिक)';
  } else if (/mahina|monthly|महीना/i.test(lower)) {
    paymentType = 'Monthly (मासिक)';
  }

  // Detect Worker Categories with quantities & wages
  const workers = [];

  // Check for skill occurrences
  for (const skill of SKILL_PATTERNS) {
    let matched = false;
    for (const pat of skill.patterns) {
      if (pat.test(lower)) {
        matched = true;
        break;
      }
    }

    if (matched) {
      // Find quantity near this skill (e.g. "3 labour", "teen labour", "labour 3")
      let quantity = 1;
      const qRegex = new RegExp(`(?:(\\d+|ek|do|teen|chaar|char|paanch|panch|chhah|che|saat|aath|nau|das)\\s*(?:the|humein|hume|chahiye)?\\s*)?(?:${skill.key}|${skill.patterns[0].source})\\b|(?:${skill.key}|${skill.patterns[0].source})\\s*(\\d+|ek|do|teen|chaar|char|paanch|panch)`, 'i');
      const qMatch = lower.match(qRegex);
      if (qMatch) {
        const foundWord = qMatch[1] || qMatch[2];
        const parsedQ = parseNumberWord(foundWord);
        if (parsedQ) quantity = parsedQ;
      }

      // Find wage near this skill or globally
      let dailyWage = null;
      // Pattern: "labour ko 500", "rajmistri ko 800", "500 rupaye"
      const wageSkillRegex = new RegExp(`(?:${skill.key}|${skill.patterns[0].source})[^\\.\\,\\;\\n]*?(?:ko|me|ka)?\\s*(\\d{3,4})\\s*(?:rs|rupaye|rupees|₹)?`, 'i');
      const wMatch = lower.match(wageSkillRegex);
      if (wMatch && parseInt(wMatch[1], 10) >= 300) {
        dailyWage = parseInt(wMatch[1], 10);
      } else {
        // Look for general wage mentions like "800 rupaye daily" or "500 rs"
        const generalWageMatch = lower.match(/(\d{3,4})\s*(?:rs|rupaye|rupees|₹|daily|dunga|denge)/i);
        if (generalWageMatch && parseInt(generalWageMatch[1], 10) >= 300) {
          dailyWage = parseInt(generalWageMatch[1], 10);
        }
      }

      workers.push({
        skill: skill.key,
        skillLabel: skill.labelHi,
        quantity: quantity,
        dailyWage: dailyWage
      });
    }
  }

  // Check completeness
  let isComplete = true;
  let followUpQuestion = null;
  let followUpQuestionHi = null;
  let missingField = null; // 'skill' | 'wage'

  if (workers.length === 0) {
    isComplete = false;
    missingField = 'skill';
    followUpQuestion = 'What type of workers do you need? For example mason, labour, or electrician?';
    followUpQuestionHi = 'आपको किस तरह के कारीगर चाहिए? जैसे राजमिस्त्री, मजदूर या इलेक्ट्रीशियन?';
  } else {
    // Check if any worker category has missing wage
    const missingWageWorker = workers.find(w => !w.dailyWage);
    if (missingWageWorker) {
      isComplete = false;
      missingField = 'wage';
      followUpQuestion = `How much daily wage will you pay for ${missingWageWorker.skill}?`;
      followUpQuestionHi = `आप ${missingWageWorker.skillLabel.split(' ')[0]} को कितनी दिहाड़ी देंगे?`;
    }
  }

  return {
    intent: 'CREATE_JOB',
    location: detectedLocation || 'Kanpur',
    startDate: detectedDate,
    paymentType: paymentType,
    workers: workers,
    isComplete: isComplete,
    missingField: missingField,
    followUpQuestion: followUpQuestion,
    followUpQuestionHi: followUpQuestionHi,
    rawText: cleanText
  };
}
