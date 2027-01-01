import { FAQ_DATABASE, ROUTE_TO_TOPIC_MAP, type FAQItem } from './faqDatabase';
import { PAGE_FAQS, PAGE_TOPICS } from './pageFaqs';

/** Every prewritten question and answer on the site, by id. */
export const ALL_FAQS: Record<string, FAQItem> = { ...FAQ_DATABASE, ...PAGE_FAQS };

const topic = (...names: string[]) => names.flatMap((name) => PAGE_TOPICS[name] || []);

// The short facts (price, size, packing) come first, so a visitor sees them early.
const PRODUCT_TOPICS: Record<string, string> = {
  '/products/spc-flooring': 'spcfloor_fact',
  '/products/laminate-flooring': 'laminate_fact',
  '/products/hybrid-laminate-flooring': 'hybrid_fact',
  '/products/herringbone-laminate-flooring': 'herringbone_fact',
  '/products/wall-panels': 'panels_fact',
  '/products/contour-panels': 'contour_fact',
  '/products/cobra-pu-stone': 'cobra_fact',
  '/products/tokyo-charcoal-moulding': 'tokyo_fact',
  '/products/wpc-baffle-ceiling': 'baffle_fact',
  '/products/wpc-timber-tubes': 'timber_fact',
  '/products/wpc-exterior-louvers': 'louvers_fact',
  '/products/upfit-panels': 'upfit_fact',
  '/products/wpc-decking': 'decking_fact',
  '/products/artificial-grass': 'grass_fact',
};

const product = (route: string) => [...topic(PRODUCT_TOPICS[route]), ...(ROUTE_TO_TOPIC_MAP[route] || [])];

const PAGES: Record<string, () => string[]> = {
  '/': () => [...topic('home_more'), ...ROUTE_TO_TOPIC_MAP['/']],
  '/about': () => [...topic('about_more'), ...ROUTE_TO_TOPIC_MAP['/about']],
  '/contact': () => [...topic('contact_more'), ...ROUTE_TO_TOPIC_MAP['/contact']],
  '/dealer': () => [...topic('dealer_more'), ...ROUTE_TO_TOPIC_MAP['/dealer']],
  '/products': () => topic('products'),
  '/compare': () => [...topic('compare'), ...topic('pair')],
  '/sample-kit': () => topic('samplekit'),
  '/catalogs': () => topic('catalogs'),
  '/blogs': () => topic('blogs'),
  '/write-blog': () => topic('writeblog'),
  '/dealers': () => topic('dealers'),
  '/multiverse': () => topic('multiverse'),
  '/multiverse/flooring/spc-oak': () => topic('spcoak'),
  '/multiverse/wall-panels/elite-12-inch-fluted-panel': () => topic('elite'),
  '/multiverse/wall-panels/metallic-fluted-panel': () => topic('metallic'),
  '/multiverse/wall-panels/primo-12-inch-pvc-panel': () => topic('primo'),
  '/terms': () => topic('terms'),
  '/privacy': () => topic('privacy'),
};

// Words that tell which product a sentence, a blog address or a catalog address is about.
// The first match wins, so the narrow ones stand before the wide ones.
const WORDS: [RegExp, string][] = [
  [/herringbone|chevron|zig ?-?zag/, '/products/herringbone-laminate-flooring'],
  [/hybrid|smartline/, '/products/hybrid-laminate-flooring'],
  [/\bspc\b|waterproof[- ]floor|vinyl/, '/products/spc-flooring'],
  [/laminate|lamiwood|wooden|\bac[45]\b|oak|plank/, '/products/laminate-flooring'],
  [/louver|elevation|facade|exterior[- ](panel|wall|clad)/, '/products/wpc-exterior-louvers'],
  [/stone|cobra[- ]pu|\brock\b/, '/products/cobra-pu-stone'],
  [/baffle/, '/products/wpc-baffle-ceiling'],
  [/timber|\btubes?\b|partition|rafter|divider/, '/products/wpc-timber-tubes'],
  [/deck/, '/products/wpc-decking'],
  [/grass|turf|lawn/, '/products/artificial-grass'],
  [/contour|\bcpc\b|curved/, '/products/contour-panels'],
  [/mou?lding|tokyo|skirting/, '/products/tokyo-charcoal-moulding'],
  [/upfit|soffit|balcony[- ]ceiling/, '/products/upfit-panels'],
  [/ceiling/, '/products/wpc-baffle-ceiling'],
  [/panel|fluted?|pvc|\bwpc\b|cladding|wall|primo|elite|versa/, '/products/wall-panels'],
];

/** The product page a text is about, or null. */
export const productIn = (text: string): string | null =>
  WORDS.find(([words]) => words.test(text.toLowerCase()))?.[1] ?? null;

// The product names as they stand in a comparison address.
const COMPARED: Record<string, [short: string, route: string]> = {
  'spc-flooring': ['SPC', '/products/spc-flooring'],
  'laminate-flooring': ['Laminate', '/products/laminate-flooring'],
  'herringbone-flooring': ['Herringbone', '/products/herringbone-laminate-flooring'],
  'hybrid-flooring': ['Hybrid', '/products/hybrid-laminate-flooring'],
  'wall-panels': ['Wall Panels', '/products/wall-panels'],
  'contour-panels': ['Contour', '/products/contour-panels'],
  'cobra-pu-stone': ['PU Stone', '/products/cobra-pu-stone'],
  'exterior-louvers': ['Exterior Louvers', '/products/wpc-exterior-louvers'],
  'charcoal-moulding': ['Charcoal Moulding', '/products/tokyo-charcoal-moulding'],
  'baffle-ceiling': ['Baffle Ceiling', '/products/wpc-baffle-ceiling'],
  'wpc-timber-tubes': ['Timber Tubes', '/products/wpc-timber-tubes'],
  'upfit-panels': ['Upfit Panels', '/products/upfit-panels'],
};

const comparison = (slug: string) => {
  const sides = slug.split('-vs-').map((part) => COMPARED[part]).filter(Boolean);
  const pair = topic('pair').filter((id) => {
    const names = ALL_FAQS[id].question.split(':')[0].split(' or ');
    return sides.length === 2 && sides.every(([name]) => names.includes(name));
  });
  return [...pair, ...sides.flatMap(([, route]) => topic(PRODUCT_TOPICS[route])), ...topic('compare')];
};

const catalog = (slug: string) => {
  // "herringbone-pietra" must find "Herringbone 3.0 Pietra" and not another herringbone one.
  const words = slug.replace(/catalogue?|\.pdf/g, '').split('-').filter((w) => w.length > 2);
  const own = topic('catalog').filter((id) => {
    const question = ALL_FAQS[id].question.toLowerCase();
    return words.length > 0 && words.every((w) => question.includes(w.replace(/s$/, '')));
  });
  const best = own.length ? own : topic('catalog').filter((id) => ALL_FAQS[id].question.toLowerCase().includes(words[0] || '?'));
  const route = productIn(slug.replace(/-/g, ' ')) || '/products/laminate-flooring';
  return [...best.slice(0, 1), ...topic(PRODUCT_TOPICS[route]), ...topic('catalogs')];
};

const blog = (slug: string) => {
  const route = productIn(slug.replace(/-/g, ' '));
  return [...(route ? product(route) : topic('blogs')), ...topic('blogpost')];
};

/** The ids of the questions that belong to a page. Never empty. */
export function questionsFor(pathname: string): string[] {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (PAGES[path]) return PAGES[path]();
  if (PRODUCT_TOPICS[path]) return product(path);
  const [, first, second] = path.split('/');
  if (second) {
    if (first === 'compare') return comparison(second);
    if (first === 'catalogs') return catalog(second);
    if (first === 'blogs') return blog(second);
    if (first === 'dealers') return topic('dealershop');
    if (first === 'products') return topic('products');
    if (first === 'multiverse') return topic('multiverse');
  }
  return [...topic('home_more'), ...topic('products')];
}

/** `count` random questions of a page, without the ones in `skip`. The page's own facts come up more often. */
export function pickQuestions(pool: string[], count: number, skip: string[] = []): string[] {
  const left = pool.filter((id) => !skip.includes(id) && ALL_FAQS[id]);
  const facts = left.slice(0, 12);
  const picked: string[] = [];
  while (picked.length < count && picked.length < left.length) {
    const from = Math.random() < 0.6 && facts.some((id) => !picked.includes(id)) ? facts : left;
    const rest = from.filter((id) => !picked.includes(id));
    if (!rest.length) continue;
    picked.push(rest[Math.floor(Math.random() * rest.length)]);
  }
  return picked;
}

/** How long goals-ai thinks before a prewritten answer, in milliseconds. A longer answer takes a little longer. */
export const thinkingTime = (answer: string) => 1300 + Math.min(900, answer.length * 3);

const SMALL = new Set('who was has what which with your this that have does from will much many there about into when where the and for are can you how its please tell want need'.split(' '));
const words = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.replace(/(ies|es|s)$/, ''));

// How much a word tells: "kitchen" stands in few questions and says a lot, "floor" stands in many and says little
let weights: Map<string, number> | null = null;
const weight = (word: string) => {
  if (!weights) {
    const seen = new Map<string, number>();
    for (const faq of Object.values(ALL_FAQS)) for (const w of new Set(words(faq.question))) seen.set(w, (seen.get(w) || 0) + 1);
    weights = new Map([...seen].map(([w, n]) => [w, 1 / Math.sqrt(n)]));
  }
  return weights.get(word) ?? 0.25; // a word no question has, such as one in another language
};

/** The prewritten question closest to what someone typed, or null. Used when the live AI can't be reached. */
export function closestQuestion(text: string, pathname: string): string | null {
  const asked = [...new Set(words(text))];
  const total = asked.reduce((sum, w) => sum + weight(w), 0);
  if (!total) return null;
  const route = productIn(text);
  const near = new Set(route ? product(route) : questionsFor(pathname));
  let best: string | null = null;
  let top = 0;
  for (const id of Object.keys(ALL_FAQS)) {
    const own = words(ALL_FAQS[id].question);
    const same = asked.filter((w) => own.includes(w));
    const part = same.reduce((sum, w) => sum + weight(w), 0) / total;
    if (part < 0.5) continue; // less than half of it is about the same thing
    const score = part + (same.length / own.length) * 0.5 + (near.has(id) ? 0.3 : 0);
    if (score > top) { top = score; best = id; }
  }
  return best;
}
