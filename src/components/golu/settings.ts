/**
 * goals-ai, the 3D robot: everything it says and does on goalsfloors.com.
 *
 * Read `rules` as "when this happens, say this and play that". The first rule that fits is used.
 * No rule for something? The robot falls back to its own default line.
 * Questions and answers are not here: they are in src/lib/chat. The chat window and the robot's bubble both use them.
 */
import { SEAT, send } from '@/components/goals-ai/bridge';
import { ALL_FAQS, pickQuestions, questionsFor, THINKING_TIME } from '@/lib/chat/pageQuestions';

// product page -> [name, one line, words people use for it]
const PRODUCTS: Record<string, [string, string, string]> = {
  'wall-panels': ['Wall Panels', 'Fluted WPC and charcoal panels for indoor walls.', 'wall panel panels fluted wpc deewar diwar tv feature'],
  'contour-panels': ['Contour Panels', 'New in the wall panel range.', 'contour curved new naya panel'],
  'upfit-panels': ['Upfit Panels', 'Upfit panels, part of the wall panel range.', 'upfit panel'],
  'tokyo-charcoal-moulding': ['Tokyo Moulding', 'Charcoal moulding for borders and frames.', 'tokyo charcoal moulding molding border trim patti'],
  'cobra-pu-stone': ['Cobra PU Stone', 'The look of rough stone, on a panel.', 'cobra pu stone patthar rock'],
  'artificial-grass': ['Artificial Grass', 'Green for balconies, in all weather.', 'grass turf lawn ghaas green balcony garden'],
  'wpc-exterior-louvers': ['Exterior Louvers', 'WPC louvers made for outside walls.', 'louver louvers exterior facade elevation bahar'],
  'wpc-decking': ['WPC Decking', 'Outdoor decking with a natural wood look.', 'deck decking terrace pool outdoor chhat'],
  'spc-flooring': ['SPC Flooring', 'Waterproof click-lock floor, from ₹180 per sq.ft.', 'spc waterproof floor flooring kitchen bathroom basement farsh paani'],
  'laminate-flooring': ['Laminate Flooring', 'AC-4 wooden laminate, from ₹90 per sq.ft.', 'laminate wooden wood floor flooring farsh lakdi bedroom living'],
  'herringbone-laminate-flooring': ['Herringbone Flooring', 'The classic zigzag floor.', 'herringbone zigzag chevron floor flooring pattern'],
  'hybrid-laminate-flooring': ['Hybrid Flooring', 'Hybrid laminate, one of our four floorings.', 'hybrid floor flooring'],
  'wpc-baffle-ceiling': ['Baffle Ceiling', 'Hanging slats for a designer ceiling.', 'baffle ceiling chhat slat'],
  'wpc-timber-tubes': ['Timber Tubes', 'WPC tubes for ceilings and partitions.', 'timber tube tubes partition divider'],
};
const productOf = (link: Element) =>
  PRODUCTS[(link.closest('a')?.getAttribute('href') || '').split(/[?#]/)[0].split('/').filter(Boolean).pop() || ''];

const OUR_SITE = ['goalsfloors.com'];

const readable = (slug: string) =>
  decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b(spc|wpc|pvc|upvc|pu|cpc|hdf|mdf|uv|ncr)\b/g, (word) => word.toUpperCase())
    .replace(/\b(india|gurgaon|gurugram|delhi|noida|tokyo)\b/g, (word) => word[0].toUpperCase() + word.slice(1));

// Articles link to our own products and to other websites alike, so here the line names the place first.
// Everything that is not a product gets the robot's default line: which page, or which other website, and if it is a new tab.
const articleLink = (element: Element) => {
  const link = element.closest('a');
  if (!link || (link.origin !== location.origin && !OUR_SITE.includes(link.hostname.replace(/^www\./, '')))) return null;
  const tab = link.target === '_blank' ? ' Opens in a new tab.' : '';
  const product = /^\/products\//.test(link.pathname) && productOf(link);
  if (product) return `This takes you to our ${product[0]} page. ${product[1]}${tab}`;
  const article = link.pathname.match(/^\/blogs\/([^/]+)/)?.[1];
  return article ? `This takes you to our article on ${readable(article)}.${tab}` : null;
};

// The answers are prewritten (src/lib/chat), so the robot gives them in its own bubble and the chat stays closed.
// The chat is told about each one: it keeps it in the conversation and does not suggest it again.
const answered = new Set<string>();
interface Offer { text: string; answer: string; wait: number; done: () => void; more: () => Offer[] }
const offer = (id: string): Offer => ({
  text: ALL_FAQS[id].question,
  answer: ALL_FAQS[id].answer,
  wait: THINKING_TIME,
  done: () => {
    answered.add(id);
    send('answered', { faqId: id });
  },
  more: () => pageQuestions(1, [id]),
});

/** Questions of the page that is open now, the useful ones first. Answered ones come back only when no other is left. */
const pageQuestions = (count = 99, skip: string[] = []) => {
  const own = questionsFor(location.pathname);
  const fresh = pickQuestions(own, count, [...answered, ...skip]);
  return (fresh.length ? fresh : pickQuestions(own, count, skip)).map(offer);
};

export function goluSettings({ navigate }: { navigate: (url: string) => void }) {
  const quiz = { text: 'Take the 1-minute quiz', run: () => send('open', { quiz: true }) };

  return {
    avatar: 'robot',
    color: 'orange',
    name: 'Goals AI',
    lang: 'en',
    font: 'page',
    random: 'normal',
    progress: true,
    guardSubmit: false, // the site's own form checks stay in charge
    fps: 30, // 3D frames per second. Up to 60
    sharp: 1.25, // picture sharpness, 1 to 2
    antialias: false, // true gives smoother edges
    navigate,
    sameSite: OUR_SITE,
    enter: 'right', // slides in from here once its 3D is ready: right, left, bottom or none
    above: '.whatsapp-float-container', // its resting corner is right above the WhatsApp button
    // the category capsule on the home page: while it is there, the robot sits on the left, just above it
    bar: { box: '[data-category-capsule]', on: 'body.category-capsule-visible', max: 960 },
    siteChat: {
      open: (question?: string) => send('open', question ? { question } : {}),
      close: () => send('close'),
      seat: SEAT, // while the chat is open the robot sits in its header
      size: 1.9, // how big it is there, next to the seat
    },
    questions: { list: () => pageQuestions(), first: 10, every: 30 }, // asks this page's own questions: seconds after the page opens, then seconds between two
    site: { name: 'Goals Floors' },

    rules: [
      // --- arriving ---
      { when: 'page', url: '/products/*', once: 'visit', wait: 1, say: 'Want to know if this suits your room? Ask me.', play: 'curious' },
      { when: 'page', url: '/sample-kit', once: 'visit', say: 'Ten real pieces to touch at home. Scroll on, I will wait.', play: 'happy' },
      { when: 'page', url: '/compare', once: 'visit', say: 'Pick two materials and I will watch who wins.', play: 'think' },
      { when: 'load', say: ["Hi! I'm Goals AI. What are we making over, a floor or a wall?", "Hello! I'm Goals AI. Press me and ask about any floor or wall."], play: 'wave', buttons: [{ text: 'Show me around', tour: true }, quiz] },

      // --- cursor on a link or button ---
      { when: 'hover', url: '/blogs/*', on: '.wp-content a[href]', say: articleLink, play: 'point' },
      { when: 'hover', on: 'a[href^="/products/"]', say: (link: Element) => productOf(link)?.[1] || 'See this product.', play: 'happy' },
      { when: 'hover', on: 'a[href*="category=wall-panels"]', say: 'All indoor wall panels and louvers.', play: 'point' },
      { when: 'hover', on: 'a[href*="category=outdoors"]', say: 'Grass, louvers and decking for outside.', play: 'point' },
      { when: 'hover', on: 'a[href*="category=premium-flooring"]', say: 'All four kinds of flooring.', play: 'point' },
      { when: 'hover', on: 'a[href*="category=ceilings"]', say: 'Baffle ceilings and timber tubes.', play: 'point' },
      { when: 'hover', on: 'a[href="/products"]', say: 'Our whole range, in one place.', play: 'point' },
      { when: 'hover', on: 'a[href="/compare"]', say: 'Put two materials side by side and see which wins.', play: 'curious' },
      { when: 'hover', on: 'a[href="/sample-kit"]', say: '10 real cuts at your door for ₹499.', play: 'celebrate' },
      { when: 'hover', on: 'a[href="/dealer"]', say: 'Join 400+ dealers across India.', play: 'proud' },
      { when: 'hover', on: 'a[href="/catalogs"]', say: 'All our catalogs, ready to view or download.', play: 'happy' },
      { when: 'hover', on: 'a[href="/blogs"]', say: 'Tips and guides for your project.', play: 'curious' },
      { when: 'hover', on: 'a[href="/about"]', say: 'Who we are and how we work.', play: 'proud' },
      { when: 'hover', on: 'a[href="/contact"]', say: 'Ask for a quote or a free site visit.', play: 'happy' },
      { when: 'hover', link: 'whatsapp', say: 'This opens WhatsApp with the Goals Floors team.' },
      { when: 'hover', link: 'call', say: 'This calls our sales line.' },
      { when: 'hover', link: 'mail', say: 'This opens an email to our support team.' },
      { when: 'hover', link: 'map', say: 'This shows the way to our Gurugram showroom.' },

      // --- forms ---
      { when: 'filled', on: 'form', say: 'Everything is filled in. Send it whenever you like!', play: 'coin' },
      { when: 'sent', url: '/contact', say: 'Your request is in! Our project manager will contact you within 2 business hours.', play: 'fireworks' },
      { when: 'sent', say: 'It is in! The team will get back to you.', play: 'fireworks' },
      { when: 'failed', say: 'That did not go through. Please check the note on the page, or message us on WhatsApp.', play: 'worried' },

      // --- resting, leaving ---
      { when: 'time', after: 40, once: 'visit', say: 'Not sure what suits your space? A short quiz finds it.', play: 'curious', buttons: [quiz, { text: 'Later', play: 'nod' }] },
      { when: 'bottom', say: 'That is the whole page. Shall I show you something else?', play: 'proud', buttons: [{ text: 'All products', go: '/products' }, { text: 'Get a quote', go: 'contact' }] },

    ],

    starters: ['Which floor for a kitchen?', 'How fast is delivery?', 'Can it go over old tiles?'],

    tour: [
      { title: 'Welcome to Goals Floors', url: '/', target: 'main h1', play: 'happy', say: 'Wall panels, floors, ceilings and outdoor surfaces, all from one brand in Gurugram. Follow me!' },
      { title: 'Shop by category', url: '/', target: 'text:Shop by Category', play: 'point', say: 'Every category is here. Press one and you land on its page.' },
      { title: 'Compare two products', url: '/', target: 'text:Smart Side-by-Side Comparison', play: 'think', say: 'Stuck between two? Pick both here and it compares them for you.' },
      { title: 'Why Goals Floors', url: '/', target: 'text:The Goals Floors Advantage', play: 'proud', icon: 'tick', say: '2-hour express dispatch in Gurgaon and NCR, and more than 2,500 designs.' },
      { title: 'What clients say', url: '/', target: 'text:Client Stories', play: 'love', icon: 'heart', say: 'Words from people who have already used our floors and panels.' },
      { title: 'The sample kit', url: '/sample-kit', target: 'text:What Comes Inside', play: 'celebrate', say: '10 real pieces to touch at home, for ₹499. Terms apply.' },
      { title: 'Ask for a quote', url: '/contact', target: 'text:Request a Quote', play: 'happy', icon: 'mail', say: "Last stop. Fill this in and I'll check it as you go." },
    ],

    // where things are, so "show me ..." opens the right page and scrolls to the right place
    pages: [
      ...Object.entries(PRODUCTS).map(([id, [title, say, words]]) => ({ id, title, url: '/products/' + id, target: 'main h1', words: words + ' price rate daam cost', say })),
      { id: 'all', title: 'All products', url: '/products', words: 'products range all everything sab catalogue' },
      { id: 'compare', title: 'Compare', url: '/compare', words: 'compare comparison versus vs difference better antar', say: 'Pick two materials here and it compares them for you.' },
      { id: 'kit', title: 'Sample Kit', url: '/sample-kit', words: 'sample kit samples swatch namuna touch', say: '10 real production cuts for ₹499. Terms apply.' },
      { id: 'home', title: 'Home', url: '/', words: 'home start main' },
      { id: 'blogs', title: 'Blog', url: '/blogs', words: 'blog article guide tips' },
      { id: 'dealers', title: 'Find a Dealer', url: '/dealers', words: 'dealers near shop city' },
      { id: 'multiverse', title: 'Goals Multiverse', url: '/multiverse', words: 'multiverse' },
      { id: 'terms', title: 'Terms', url: '/terms', words: 'terms return refund' },
      { id: 'privacy', title: 'Privacy Policy', url: '/privacy', words: 'privacy data' },
      { id: 'dealer', title: 'Become a Dealer', url: '/dealer', words: 'dealer dealership distributor franchise margin wholesale', say: 'The dealer form is on this page, and I will check it with you.' },
      { id: 'catalogs', title: 'Catalogs', url: '/catalogs', words: 'catalog catalogs catalogue pdf brochure download' },
      { id: 'about', title: 'About us', url: '/about', words: 'about story founder company kaun' },
      { id: 'contact', title: 'Contact', url: '/contact', target: 'text:Request a Quote', words: 'contact quote enquiry form estimate consultation site visit book sampark', say: "Fill this in and I'll check it as you go." },
      { id: 'visit', title: 'Showroom', url: '/contact', target: 'text:Visit Our Corporate Studio', words: 'showroom studio address location visit map pata dukaan kahan timing', say: 'H-36/27A, H-Block, Sikanderpur, DLF Phase-1.' },
    ],

    text: {
      open: 'chat',
      popular: 'People often ask this on this page:',
    },
  };
}
