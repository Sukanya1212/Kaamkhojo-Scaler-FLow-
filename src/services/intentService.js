/**
 * Intent Parsing Service for KaamKhojo
 * Parses spoken queries in Hindi / Hinglish / English into structured job filters.
 *
 * Example input: "Mujhe Kanpur mein 5 kilometre ke andar rajmistri ka kaam chahiye."
 * Output: {
 *   intent: 'SEARCH_JOBS',
 *   skill: 'rajmistri',
 *   skillLabel: 'राजमिस्त्री',
 *   location: 'Kanpur',
 *   radius: 5,
 *   minWage: null,
 *   rawText: '...',
 *   isComplete: true,
 *   followUpQuestion: null
 * }
 */

const SKILL_MAP = [
  {
    key: 'rajmistri',
    labelHi: 'राजमिस्त्री (Mason)',
    patterns: [/rajmistri/i, /raj\s*mistri/i, /mistri/i, /mason/i, /राजमिस्त्री/i, /मिस्त्री/i, /masonry/i]
  },
  {
    key: 'labour',
    labelHi: 'मजदूर / बेलदार (Labour)',
    patterns: [/labour/i, /labor/i, /mazdoor/i, /majdoor/i, /beldar/i, /मजदूर/i, /बेलदार/i, /लेबर/i]
  },
  {
    key: 'electrician',
    labelHi: 'इलेक्ट्रीशियन (Electrician)',
    patterns: [/electrician/i, /bijli/i, /bijli\s*wala/i, /wiring/i, /इलेक्ट्रीशियन/i, /बिजली/i, /बिजलीवाला/i]
  },
  {
    key: 'plumber',
    labelHi: 'प्लंबर (Plumber)',
    patterns: [/plumber/i, /nal/i, /nal\s*wala/i, /pipe/i, /pipeline/i, /प्लंबर/i, /नल/i, /नलवाला/i]
  },
  {
    key: 'carpenter',
    labelHi: 'बढ़ई / कारपेंटर (Carpenter)',
    patterns: [/carpenter/i, /badhai/i, /barhai/i, /lakdi/i, /woodwork/i, /कारपेंटर/i, /बढ़ई/i, /लकड़ी/i]
  },
  {
    key: 'painter',
    labelHi: 'पेंटर (Painter)',
    patterns: [/painter/i, /paint/i, /rangai/i, /safedi/i, /putty/i, /पेंटर/i, /रंगाई/i, /सफेदी/i]
  }
];

const LOCATION_MAP = [
  { name: 'Kanpur', patterns: [/kanpur/i, /कानपुर/i, /cawnpore/i, /kalyanpur/i, /kakadeo/i, /barra/i, /swaroop\s*nagar/i, /govind\s*nagar/i] },
  { name: 'Lucknow', patterns: [/lucknow/i, /लखनऊ/i, /hazratganj/i, /gomti\s*nagar/i, /alambagh/i, /indira\s*nagar/i, /charbagh/i, /chowk/i, /गोमती/i, /आलमबाग/i] },
  { name: 'Agra', patterns: [/agra/i, /आगरा/i, /tajganj/i, /sikandra/i, /dayalbagh/i, /kamla\s*nagar/i, /ताजगंज/i, /सिकंदरा/i] },
  { name: 'Prayagraj', patterns: [/prayagraj/i, /allahabad/i, /इलाहाबाद/i, /प्रयागराज/i, /naini/i, /jhunsi/i, /katra/i, /नैनी/i, /झूंसी/i] },
  { name: 'Varanasi', patterns: [/varanasi/i, /banaras/i, /kashi/i, /बनारस/i, /वाराणसी/i, /काशी/i, /lanka/i, /sigra/i, /bhelupur/i, /sarnath/i, /लंका/i, /सिगरा/i] },
  { name: 'Delhi', patterns: [/delhi/i, /dilli/i, /दिल्ली/i, /noida/i, /gurgaon/i] }
];

export function parseSpokenQuery(text, lang = 'hi-IN') {
  if (!text || typeof text !== 'string') {
    return {
      intent: 'UNKNOWN',
      rawText: '',
      isComplete: false,
      followUpQuestion: 'What kind of work are you looking for? Please speak.',
      followUpQuestionHi: 'आपको कैसा काम चाहिए? कृपया बोलकर बताएं।'
    };
  }

  const cleanText = text.trim();
  const lower = cleanText.toLowerCase();

  // 1. Check for specific command intents
  if (/application.*status|meri.*application|form.*status|kya.*hua.*kaam|status/i.test(lower)) {
    return {
      intent: 'CHECK_APPLICATION_STATUS',
      rawText: cleanText,
      isComplete: true
    };
  }

  if (/apply|aavedan|aawedan|kaam.*chahiye.*ye.*wala|apply.*karo/i.test(lower) && !/mujhe.*kaam.*chahiye/i.test(lower)) {
    return {
      intent: 'APPLY_FOR_JOB',
      rawText: cleanText,
      isComplete: true
    };
  }

  if (/sunao|detail|batao.*is.*ke.*baare|padho/i.test(lower) && !/job.*batao/i.test(lower)) {
    return {
      intent: 'HEAR_JOB_DETAILS',
      rawText: cleanText,
      isComplete: true
    };
  }

  // Refine search filter (e.g., "Sirf 700 se zyada wali jobs dikhao" or "Sirf Kanpur")
  let minWage = null;
  const wageMatch = lower.match(/(?:₹|rs\.?|rupaye?|rupees?)?\s*(\d{3,4})\s*(?:se\s*zyada|se\s*upar|plus|\+|>|minimum)/i) ||
                    lower.match(/(?:sirf|only)?\s*(\d{3,4})\s*(?:wali|ka|se)/i);
  if (wageMatch) {
    minWage = parseInt(wageMatch[1], 10);
  }

  // Extract Radius/Distance: "5 kilometre ke andar" or "10 km"
  let radius = null;
  const radiusMatch = lower.match(/(\d+)\s*(?:km|k\.?m\.?|kilometre|kilometer|किलोमीटर)/i);
  if (radiusMatch) {
    radius = parseInt(radiusMatch[1], 10);
  } else if (/aas-paas|aas\s*paas|paas\s*mein|nearby|nazdeek|पास/i.test(lower)) {
    radius = 5; // Default nearby radius is 5km
  }

  // Extract Skill
  let detectedSkill = null;
  let detectedSkillLabel = null;
  for (const item of SKILL_MAP) {
    for (const pat of item.patterns) {
      if (pat.test(lower)) {
        detectedSkill = item.key;
        detectedSkillLabel = item.labelHi;
        break;
      }
    }
    if (detectedSkill) break;
  }

  // Extract Location
  let detectedLocation = null;
  for (const loc of LOCATION_MAP) {
    for (const pat of loc.patterns) {
      if (pat.test(lower)) {
        detectedLocation = loc.name;
        break;
      }
    }
    if (detectedLocation) break;
  }

  // Check if this is a refinement
  if (minWage && !detectedSkill && !detectedLocation) {
    return {
      intent: 'REFINE_SEARCH',
      rawText: cleanText,
      minWage,
      isComplete: true
    };
  }

  // Default intent is SEARCH_JOBS
  const isGenericAsk = /kaam.*chahiye|naukri|job.*chahiye|rozgar|काम.*चाहिए/i.test(lower);
  const hasSkillOrLocation = Boolean(detectedSkill || detectedLocation);

  // If worker just said "Mujhe kaam chahiye" without skill, guide them via follow-up question
  if (isGenericAsk && !hasSkillOrLocation) {
    return {
      intent: 'SEARCH_JOBS',
      rawText: cleanText,
      skill: null,
      skillLabel: null,
      location: null,
      radius: null,
      isComplete: false,
      followUpQuestion: 'What kind of work are you looking for? For example mason, labour, or electrician?',
      followUpQuestionHi: 'आपको किस तरह का काम चाहिए? जैसे राजमिस्त्री, मजदूर या इलेक्ट्रीशियन?'
    };
  }

  return {
    intent: 'SEARCH_JOBS',
    skill: detectedSkill,
    skillLabel: detectedSkillLabel,
    location: detectedLocation,
    radius: radius,
    minWage: minWage,
    language: lang,
    rawText: cleanText,
    isComplete: Boolean(detectedSkill || detectedLocation)
  };
}
