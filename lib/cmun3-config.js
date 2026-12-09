// CMUN 3.0 registration: committees, portfolios, questions and the validation rules shared by
// the one registration form (components/CommitteeRegistrationForm.js on pages/cmun-3/register.js)
// and the API (pages/api/cmun3/register.js).
// Safe to import on the client. DO NOT put secrets (webhook URLs) here.
//
// Portfolios are listed in the matrix (MATRIX_PATH); registrants type their preferences.

// Flip to false to close registrations: pages show a closed notice and the API refuses.
export const CMUN3_OPEN = true;

export const CMUN3_NAME = 'CMUN 3.0';
export const CMUN3_PATH = '/cmun-3';
// The one registration page for every committee, and the portfolio matrix. No committee may use
// the slug "register" or "matrix".
export const REGISTER_PATH = `${CMUN3_PATH}/register`;
export const MATRIX_PATH = `${CMUN3_PATH}/matrix`;

// ---- Fees and payment ----
// Each registrant verifies their email with a one-time code. A verified @niet.co.in email gets
// NIET pricing; everyone else, school students included, pays the outside-NIET fee. A committee
// with `feeCategory` (International Press: `press`) has its own flat fee, irrespective of the
// registrant's email address. It cannot be ranked with committees priced differently (see
// canRankTogether), so everyone who applies for it pays that fee.
// Payment is on Razorpay payment pages (one per amount); the registrant uploads a screenshot of
// the confirmation and the team verifies it by hand.
// The site shows each person only their own amount: no tier labels, no comparison of fees.
export const NIET_EMAIL_DOMAIN = 'niet.co.in';
// Links go straight to the payment pages. The rzp.io short links (m1ZpXPX, qCXmezpk) lead to
// the same pages but their service has refused some visitors with "403 Forbidden".
export const FEES = {
  niet: { amount: 799, link: 'https://axisbpayments.razorpay.com/pl_U6HZbOj5TmFQw0/view' },
  external: { amount: 1199, link: 'https://axisbpayments.razorpay.com/pl_U6HdvhI3uwicNi/view' },
  // International Press: flat for everyone, NIET or not.
  press: { amount: 799, link: 'https://axisbpayments.razorpay.com/pl_U6HZbOj5TmFQw0/view' },
};

export const isNietEmail = (email) => String(email || '').trim().toLowerCase().endsWith(`@${NIET_EMAIL_DOMAIN}`);

// Returns { category, amount, link }. `email` must be the verified one.
export function feeFor(email, firstCommittee) {
  const category = firstCommittee?.feeCategory || (isNietEmail(email) ? 'niet' : 'external');
  return { category, ...FEES[category] };
}

// Payment screenshots are re-encoded as JPEG in the browser before upload. This caps the
// resulting data URL so the request stays under Vercel's 4.5 MB body limit.
export const MAX_SCREENSHOT_CHARS = 3_500_000;

// Shown in the page headers. The venue reads "To be announced" while empty.
export const CMUN3_DATE = '20th–21st February 2027';
export const CMUN3_VENUE = '';
export const CMUN3_ELIGIBILITY = 'School and college students';

// The portfolio matrix is the team's Google Sheet "Conventus MUN 3.0 Matrix", shown read-only on
// MATRIX_PATH (embedded, with an "Open in Google Sheets" link). It must stay shared as "Anyone
// with the link: Viewer". Its ID is the CMUN3_MATRIX_SHEET_ID environment variable rather than
// part of this public code.

export const SUPPORT_EMAIL = 'conventus@niet.co.in';

// "Get in touch" on the registration page: names and numbers only.
export const CONTACTS = [
  { name: 'Anushka Tyagi', phone: '+91 90584 75308' },
  { name: 'Rachit Sai Sheelwant', phone: '+91 87919 67742' },
  { name: 'Yash Gadia', phone: '+91 99500 94483' },
];

// Registrants list committees in order of preference, with one portfolio preference in each.
// PREFERENCE_COUNT is how many they may rank, MIN_PREFERENCES how many they must.
export const PREFERENCE_COUNT = 3;
export const MIN_PREFERENCES = 1;
export const PREFERENCE_LABELS = ['First choice', 'Second choice', 'Third choice'];

export const LIMITS = {
  name: 100,
  email: 254,
  phone: 16,
  institution: 150,
  course: 100,
  year: 40,
  city: 80,
  state: 60,
  experience: 200,
  pastConferences: 1000,
  paymentId: 40,
};
export const PORTFOLIO_MAX = 100;

// Listed in COMMITTEES below. It has its own flat fee (FEES.press) and no portfolios.
const INTERNATIONAL_PRESS = {
  slug: 'international-press',
  code: 'IP',
  shortName: 'International Press',
  fullName: 'International Press',
  summary:
    'The conference’s own newsroom. The press moves between committees, reports on the debate and documents the conference.',
  heroLine: 'Report, photograph and film the conference while it happens.',
  feeCategory: 'press',
  noPortfolio: true,
  questionsHeading: 'Your press role',
  howItWorks: [
    'You join as a journalist, photographer or videographer.',
    'Journalists report and analyse committee proceedings in writing.',
    'Photographers and videographers build the visual record of the conference.',
  ],
  questions: [
    {
      name: 'pressRole',
      column: 'Press Role',
      label: 'Which role are you applying for?',
      type: 'select',
      options: ['Journalist', 'Photographer', 'Videographer'],
      required: true,
    },
    {
      name: 'workSample',
      column: 'Work Sample Link',
      label: 'Link to a sample of your work',
      type: 'url',
      required: false,
      maxLength: 300,
      placeholder: 'https://',
      help: 'Writing, photos or video. Check that the link opens for anyone who has it.',
    },
    {
      name: 'equipment',
      column: 'Equipment',
      label: 'Camera or equipment you can bring',
      type: 'text',
      required: false,
      maxLength: 150,
      help: 'For photographers and videographers.',
    },
  ],
};

// `heroLine` is the one sentence under each page title. Each committee's photographs live in
// components/cmun3Theme.js.
// `comingSoon: true` shows a committee but keeps it out of registration until it is removed.
// `feeCategory` gives a committee a flat fee from FEES and keeps it a separate track (see above).
// `noPortfolio: true` asks for no portfolio (and shows no matrix link); such a committee can be
// chosen only once.
// `questions` are extra fields, asked only when that committee is one of the registrant's choices
// and shown under `questionsHeading`; `column` is the heading used in the Sheet. All committees
// share one Sheet tab and one set of answers, so each question's `name` and `column` must be
// unique across committees.
export const COMMITTEES = [
  {
    slug: 'disec',
    code: 'DISEC',
    shortName: 'DISEC',
    fullName: 'Disarmament and International Security Committee',
    summary:
      'The First Committee of the UN General Assembly, where member states take up disarmament and threats to international peace and security.',
    heroLine: 'Take a country’s seat and negotiate on weapons, war and the rules meant to restrain them.',
    portfolioNoun: 'country',
    portfolioPlural: 'countries',
    portfolioHeading: 'Country preference',
    howItWorks: [
      'You are the delegate of one country and argue its foreign policy, not your personal view.',
      'Debate follows UN rules of procedure and is conducted in English.',
      'Delegates negotiate in blocs and work towards a draft resolution.',
    ],
    questions: [],
  },
  {
    slug: 'unhrc',
    code: 'UNHRC',
    shortName: 'UNHRC',
    fullName: 'United Nations Human Rights Council',
    summary:
      'The UN body for promoting and protecting human rights, where states address urgent violations and seek international cooperation.',
    heroLine: 'Speak for a country on human rights, and answer for its record.',
    portfolioNoun: 'country',
    portfolioPlural: 'countries',
    portfolioHeading: 'Country preference',
    howItWorks: [
      'You are the delegate of one country and defend its record and position on human rights.',
      'Debate follows UN rules of procedure and is conducted in English.',
      'Delegates draft resolutions and action plans that answer the violations under discussion.',
    ],
    questions: [],
  },
  {
    slug: 'uncsw',
    code: 'UNCSW',
    shortName: 'UNCSW',
    fullName: 'United Nations Commission on the Status of Women',
    summary:
      'The UN’s main body for gender equality and the empowerment of women, where member states review progress and agree on what to do next.',
    heroLine: 'Represent a country on gender equality, and turn its commitments into action.',
    portfolioNoun: 'country',
    portfolioPlural: 'countries',
    portfolioHeading: 'Country preference',
    howItWorks: [
      'You are the delegate of one country and argue its policy on gender equality and women’s rights.',
      'Debate follows UN rules of procedure and is conducted in English.',
      'Delegates negotiate agreed conclusions and resolutions on the agenda.',
    ],
    questions: [],
  },
  {
    slug: 'aippm',
    code: 'AIPPM',
    shortName: 'AIPPM',
    fullName: 'All India Political Parties Meet',
    summary:
      'A simulation of India’s political landscape, where leaders from across parties debate and negotiate on national issues.',
    heroLine: 'Take a leader’s chair and argue India’s biggest questions across party lines.',
    portfolioNoun: 'leader',
    portfolioPlural: 'leaders',
    portfolioHeading: 'Leader preference',
    howItWorks: [
      'You speak as one political leader and hold that leader’s and party’s line.',
      'Procedure is less formal than a UN committee and is set by the Executive Board.',
      'Expect alliances, rebuttals and questions on your party’s record.',
    ],
    questions: [],
  },
  INTERNATIONAL_PRESS,
  {
    slug: 'ipl',
    code: 'IPL',
    shortName: 'IPL Auction',
    fullName: 'Indian Premier League Auction',
    summary:
      'A player auction. Each delegate runs one franchise and builds a squad by bidding against the other teams.',
    heroLine: 'One franchise, one delegate. Bid, bluff and build your squad.',
    portfolioNoun: 'franchise',
    portfolioPlural: 'franchises',
    // Team colours, shown as a stripe on each choice (no franchise logos are used).
    swatches: {
      'Chennai Super Kings': '#F9CD05', 'Delhi Capitals': '#2561AE', 'Gujarat Titans': '#8FA3C4',
      'Kolkata Knight Riders': '#8B5CC7', 'Lucknow Super Giants': '#2BC0E4', 'Mumbai Indians': '#2F7DD1',
      'Punjab Kings': '#E5383B', 'Rajasthan Royals': '#EA1A85', 'Royal Challengers Bengaluru': '#C8102E',
      'Sunrisers Hyderabad': '#F26522',
    },
    portfolioHeading: 'Franchise preference',
    // Registration for the auction opens later. Delete this line to open it.
    comingSoon: true,
    questionsHeading: 'Your IPL background',
    howItWorks: [
      'One delegate represents one franchise. There are no pairs or teams.',
      'You bid for players from a fixed purse and have to balance your squad.',
      'The Executive Board shares the purse, squad rules and player list before the conference.',
    ],
    portfolios: [
      'Chennai Super Kings', 'Delhi Capitals', 'Gujarat Titans', 'Kolkata Knight Riders',
      'Lucknow Super Giants', 'Mumbai Indians', 'Punjab Kings', 'Rajasthan Royals',
      'Royal Challengers Bengaluru', 'Sunrisers Hyderabad',
    ],
    questions: [
      {
        name: 'iplFollowing',
        column: 'IPL Following',
        label: 'How closely do you follow the IPL?',
        type: 'text',
        maxLength: 150,
        placeholder: 'e.g., every season, including the auctions',
        required: true,
      },
      {
        name: 'strategy',
        column: 'Auction Strategy',
        label: 'How would you build your squad?',
        type: 'textarea',
        required: false,
        maxLength: 600,
        placeholder: 'A few lines on what you would spend on first, and why.',
      },
    ],
  },
];

export const committeePath = (committee) => `${CMUN3_PATH}/${committee.slug}`;

// The registration page, with this committee already ranked first.
export const registerPath = (committee) => `${REGISTER_PATH}?committee=${committee.slug}`;

export const getCommittee = (slug) => COMMITTEES.find((c) => c.slug === slug) || null;

// Committees that can be chosen on the form now.
export const getOpenCommittee = (slug) => {
  const committee = getCommittee(slug);
  return committee && !committee.comingSoon ? committee : null;
};

// Preferences must all be priced the same way, so a flat-fee committee stands on its own.
export const canRankTogether = (a, b) => a.feeCategory === b.feeCategory;
export const SEPARATE_TRACK_NOTE = 'International Press is applied for on its own: it cannot be combined with other committees.';

// Anything that isn't a string (objects, arrays, numbers) counts as blank.
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Keep only the fields the form asks for, trimmed. `choices` is the ranked list of
// { committee: slug, portfolio }; answers are kept only for the committees chosen.
export function readRegistration(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const choices = (Array.isArray(source.choices) ? source.choices : [])
    .slice(0, PREFERENCE_COUNT)
    .map((choice) => {
      const committee = clean(choice?.committee);
      return { committee, portfolio: getCommittee(committee)?.noPortfolio ? '' : clean(choice?.portfolio) };
    });
  const answers = source.answers && typeof source.answers === 'object' ? source.answers : {};
  const questions = choices.map((choice) => getOpenCommittee(choice.committee)).filter(Boolean).flatMap((c) => c.questions);
  return {
    name: clean(source.name),
    email: clean(source.email).toLowerCase(),
    phone: clean(source.phone),
    institution: clean(source.institution),
    course: clean(source.course),
    year: clean(source.year),
    city: clean(source.city),
    state: clean(source.state),
    experience: clean(source.experience),
    pastConferences: clean(source.pastConferences),
    paymentId: clean(source.paymentId),
    choices,
    answers: Object.fromEntries(questions.map((q) => [q.name, clean(answers[q.name])])),
  };
}

// Takes the output of readRegistration. Returns { fieldId: message }, empty when valid.
// Committee errors are keyed `committees`; a missing portfolio is keyed `portfolio-<index>`.
export function validateRegistration(form) {
  const e = {};

  if (!form.name) e.name = 'Please enter your full name.';
  if (!form.email) e.email = 'Please enter your email address.';
  else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Please enter a valid email address.';
  const digits = form.phone.replace(/\D/g, '');
  if (!form.phone) e.phone = 'Please enter your WhatsApp number.';
  else if (!/^[+\d\s()-]+$/.test(form.phone) || digits.length < 10 || digits.length > 12) {
    e.phone = 'Please enter a valid WhatsApp number.';
  }
  if (!form.institution) e.institution = 'Please enter your institute.';
  if (!form.year) e.year = 'Please enter your year/grade.';
  if (!form.city) e.city = 'Please enter your city.';
  if (!form.state) e.state = 'Please enter your state.';
  if (!form.experience) e.experience = 'Please describe your MUN experience, or write "None".';

  for (const [field, max] of Object.entries(LIMITS)) {
    if (!e[field] && form[field].length > max) e[field] = `Please keep this under ${max} characters.`;
  }
  if (!e.paymentId && form.paymentId && !/^[A-Za-z0-9_-]+$/.test(form.paymentId)) {
    e.paymentId = 'Please enter the payment ID exactly as shown, for example pay_ABC123.';
  }

  if (form.choices.length < MIN_PREFERENCES) {
    e.committees = MIN_PREFERENCES === 1 ? 'Please choose a committee.' : `Please rank at least ${MIN_PREFERENCES} committees.`;
  }
  const validatedQuestionsFor = [];
  form.choices.forEach((choice, index) => {
    const committee = getCommittee(choice.committee);
    if (!committee) {
      e.committees = 'Please choose committees from the list.';
    } else if (committee.comingSoon) {
      e.committees = `${committee.shortName} registration has not opened yet.`;
    } else {
      if (committee.noPortfolio) {
        if (form.choices.findIndex((other) => other.committee === committee.slug) !== index) {
          e.committees = `Please choose ${committee.shortName} only once.`;
        }
      } else if (!choice.portfolio) {
        e[`portfolio-${index}`] = `Please enter a ${committee.portfolioNoun} for ${committee.shortName}.`;
      } else if (choice.portfolio.length > PORTFOLIO_MAX) {
        e[`portfolio-${index}`] = `Please keep this under ${PORTFOLIO_MAX} characters.`;
      }
      if (!validatedQuestionsFor.includes(committee.slug)) {
        validatedQuestionsFor.push(committee.slug);
        for (const q of committee.questions) {
          const value = form.answers[q.name];
          if (!value) {
            if (q.required) e[q.name] = q.type === 'select' ? 'Please select an option.' : 'Please fill this in.';
          } else if (q.type === 'select' && !q.options.includes(value)) {
            e[q.name] = 'Please select an option.';
          } else if (q.maxLength && value.length > q.maxLength) {
            e[q.name] = `Please keep this under ${q.maxLength} characters.`;
          } else if (q.type === 'url' && !/^https?:\/\/[^\s.]+\.\S+$/i.test(value)) {
            e[q.name] = 'Please enter a full link starting with http:// or https://';
          }
        }
      }
    }
  });

  const picked = form.choices.map((choice) => getCommittee(choice.committee)).filter(Boolean);
  if (picked.some((committee) => !canRankTogether(picked[0], committee))) e.committees = SEPARATE_TRACK_NOTE;

  return e;
}
