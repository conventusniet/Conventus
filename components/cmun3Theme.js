// The look of the CMUN 3.0 pages. Every page wears the Conventus palette from tailwind.config.js
// (ivory paper, warm ink, the society's red) and its serif, like the rest of the site; committees
// differ only in their photographs. Content (names, portfolios, questions) stays in lib/cmun3-config.js.
//
// House rules for these pages: square corners everywhere, and all motion switched off when the
// visitor asks for reduced motion.

const gallery = (file) => `/images/mun2.0/gallery/${file}.webp`;

// The same palette as CSS variables, for the parts of the committee pages written against them.
export const CONVENTUS_VARS = {
  '--c-bg': '#F4EFE4',
  '--c-ink': '#1C1917',
  '--c-muted': '#57534E',
  '--c-line': '#DDD3C0',
  '--c-accent': '#AA172C',
  '--c-accent-ink': '#FFFFFF',
  '--c-display': "'Berlingske-Serif', serif",
};

// `cover` is the committee's hero and card photograph; `strip` the two shown further down its page.
export const PHOTOS = {
  disec: {
    cover: { src: gallery('day2-4'), alt: 'A delegate with a French placard taking notes at CMUN 2025', position: '62% 40%' },
    strip: [
      { src: gallery('day1-26'), alt: 'Delegates raising country placards at CMUN 2025' },
      { src: gallery('day2-8'), alt: 'A country placard on a committee desk' },
    ],
  },
  unhrc: {
    cover: { src: '/images/unhrc_bg.jpg', alt: 'The Human Rights Council chamber in Geneva with its painted ceiling', position: '50% 40%' },
    strip: [
      { src: gallery('day2-6'), alt: 'A delegate seated behind a UNHRC placard for Finland' },
      { src: gallery('day1-21'), alt: 'A delegate taking notes beside a UNHRC placard for Egypt' },
    ],
  },
  uncsw: {
    cover: { src: gallery('day1-20'), alt: 'Two delegates working through their notes together at CMUN 2025', position: '50% 35%' },
    strip: [
      { src: gallery('day1-22'), alt: 'A delegate standing to speak in committee' },
      { src: gallery('day1-24'), alt: 'Two delegates at their desk with a country placard' },
    ],
  },
  aippm: {
    cover: { src: gallery('day2-19'), alt: 'Delegates raising party placards during AIPPM', position: '50% 40%' },
    strip: [
      { src: gallery('day1-29'), alt: 'A delegate smiling behind an AIPPM placard', position: '52% 50%' },
      { src: gallery('day2-18'), alt: 'An AIPPM session with placards raised across the room', position: '50% 55%' },
    ],
  },
  'international-press': {
    // Supplied by the team.
    cover: { src: '/images/cmun-3/international-press.webp', alt: 'Four International Press journalists taking notes behind their press placards', position: '45% 15%' },
    strip: [
      { src: gallery('day1-30'), alt: 'Handwritten notes beside the CMUN 2025 diary' },
      { src: gallery('day2-15'), alt: 'A delegate reading a handwritten note' },
    ],
  },
  ipl: {
    // Supplied by the team: the IPL trophy and the IPL Auction logo.
    cover: { src: '/images/cmun-3/ipl-auction.jpg', alt: 'The IPL trophy in front of the IPL Auction logo', position: '65% 50%' },
  },
};

// Photographs from CMUN 2025 for the scrolling strips (components/PhotoMarquee.js).
export const MOMENTS = [
  { src: gallery('day2-28'), alt: 'Delegates and organisers together at the close of CMUN 2025' },
  { src: gallery('day2-30'), alt: 'Delegates raising placards to be recognised', tall: true },
  { src: gallery('day1-29'), alt: 'Delegates smiling during a session' },
  { src: gallery('day2-26'), alt: 'A committee room with delegates raising their hands' },
  { src: gallery('day1-15'), alt: 'A placard held high in committee', tall: true },
  { src: gallery('day2-27'), alt: 'Everyone gathered for the valedictory ceremony' },
  { src: gallery('day2-5'), alt: 'Two delegates holding up country placards' },
  { src: gallery('day1-19'), alt: 'The CMUN letters at the conference entrance' },
  { src: gallery('day2-31'), alt: 'A delegate raising a placard from the floor', tall: true },
  { src: gallery('day2-11'), alt: 'The team lined up after the conference' },
  { src: gallery('day1-3'), alt: 'The organising team on stage' },
  { src: gallery('day2-29'), alt: 'Two International Press journalists at their desk' },
];
