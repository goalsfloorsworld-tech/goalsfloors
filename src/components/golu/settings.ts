/**
 * Golu, the 3D robot: everything it says and does on goalsfloors.com.
 *
 * Read `rules` as "when this happens, say this and play that". The first rule that fits is used.
 * No rule for something? Golu falls back to its own default line.
 *
 * Prices, warranty and delivery times below were read from this site on 30 Dec 2026.
 * When they change on a page, change them here too.
 */

type Goto = (url: string) => void;

interface AskData {
  question: string;
  history?: { role: string; content: string }[];
}
interface Answer {
  say: string;
  mood?: string;
  goto?: string | null;
}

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

export function goluSettings({ navigate, openConsultant, ask }: { navigate: Goto; openConsultant: () => void; ask: (data: AskData) => Promise<Answer> }) {
  const quiz = { text: 'Take the 1-minute quiz', run: openConsultant };

  return {
    avatar: 'robot',
    color: 'orange',
    name: 'Golu',
    lang: 'en',
    font: 'page',
    random: 'normal',
    progress: true,
    guardSubmit: false, // the site's own form checks stay in charge
    fps: 30, // 3D frames per second. Up to 60
    sharp: 1.25, // picture sharpness, 1 to 2
    antialias: false, // true gives smoother edges
    navigate,
    ai: ask, // typed questions go to the site's own /api/chat-ai
    site: { name: 'Goals Floors' },

    rules: [
      // --- arriving ---
      { when: 'page', url: '/products/*', once: 'visit', wait: 1, say: 'Want to know if this suits your room? Ask me.', play: 'curious' },
      { when: 'page', url: '/sample-kit', once: 'visit', say: 'Ten real pieces to touch at home. Scroll on, I will wait.', play: 'happy' },
      { when: 'page', url: '/compare', once: 'visit', say: 'Pick two materials and I will watch who wins.', play: 'think' },
      { when: 'load', say: ["Hi! I'm Golu. What are we making over, a floor or a wall?", "Hello! I'm Golu. Tell me the room and I'll find the right surface."], play: 'wave', buttons: [{ text: 'Show me around', tour: true }, quiz, { text: 'Help me choose', choose: true }] },

      // --- cursor on a link or button ---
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

      // --- questions with a fixed answer. These come before the AI ---
      { when: 'ask', words: 'quiz discount offer vip coupon match', say: 'The product match quiz is in our consultant chat. Shall I open it?', buttons: [quiz] },
      { when: 'ask', words: 'delivery deliver fast express hours shipping kitne din kab', say: 'Standard stock comes with 2-hour express delivery within Gurugram and Delhi. Custom or very large orders can take 3 to 5 business days.', go: 'contact', play: 'proud' },
      { when: 'ask', words: 'install installation fitting fitter labour lagana', say: 'Yes, our in-house certified team can install it. You can also buy only the material.', go: 'contact' },
      { when: 'ask', words: 'old tiles existing marble break breaking over tile todna purani', say: 'Yes. Laminate flooring clicks together over flat, dry tiles, marble or concrete, with a foam sheet below. Nothing needs breaking.', go: 'laminate-flooring', play: 'happy' },
      { when: 'ask', words: 'waterproof water kitchen bathroom basement damp wet paani', say: 'For kitchens, basements and damp rooms go for SPC flooring, it is 100% waterproof. Laminate is for bedrooms and living rooms.', go: 'spc-flooring' },
      { when: 'ask', words: 'price laminate wooden spc flooring rate cost daam kitna', say: 'Laminate flooring: Classic series ₹90 per sq.ft. and Majestic ₹129 per sq.ft. SPC flooring starts at ₹180 per sq.ft. For the rest, ask for a quote.', go: 'laminate-flooring' },
      { when: 'ask', words: 'warranty guarantee years saal', say: 'It depends on the product, and laminate runs 10 to 15 years by grade. Please confirm the written warranty for your product with the team.', go: 'contact' },
      { when: 'ask', words: 'showroom address where visit timing hours open kahan pata time', say: 'H-36/27A, H-Block, Sikanderpur, DLF Phase-1, Gurugram 122002. Monday to Friday 9 AM to 9 PM, Saturday and Sunday 10 AM to 8 PM.', go: 'visit' },
      { when: 'ask', words: 'phone number call whatsapp email contact', say: 'Call or WhatsApp +91 72176 44573, or write to support@goalsfloors.com.', go: 'contact' },
      { when: 'ask', words: 'free site visit measurement consultation measure naap', say: 'Yes, you can book a free site visit in Gurugram and Delhi NCR from the contact page.', go: 'contact', play: 'happy' },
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
      { id: 'dealer', title: 'Become a Dealer', url: '/dealer', words: 'dealer dealership distributor franchise margin wholesale', say: 'The dealer form is on this page, and I will check it with you.' },
      { id: 'catalogs', title: 'Catalogs', url: '/catalogs', words: 'catalog catalogs catalogue pdf brochure download' },
      { id: 'about', title: 'About us', url: '/about', words: 'about story founder company kaun' },
      { id: 'contact', title: 'Quote form', url: '/contact', target: 'text:Request a Quote', words: 'contact quote enquiry form estimate consultation site visit book sampark', say: "Fill this in and I'll check it as you go." },
      { id: 'visit', title: 'Showroom', url: '/contact', target: 'text:Visit Our Corporate Studio', words: 'showroom studio address location visit map pata dukaan kahan timing', say: 'H-36/27A, H-Block, Sikanderpur, DLF Phase-1.' },
    ],

    choose: {
      intro: 'Two quick questions, then one pick.',
      questions: [
        {
          ask: 'What are we making over?',
          options: [
            { label: 'Bedroom or living room floor', score: { 'laminate-flooring': 9, 'herringbone-laminate-flooring': 8 }, why: 'Laminate feels warm and suits these rooms.' },
            { label: 'Kitchen or basement floor', end: true, score: { 'spc-flooring': 20 }, why: 'It is waterproof, so spills and damp are fine.' },
            { label: 'An inside wall', score: { 'wall-panels': 9, 'cobra-pu-stone': 8, 'tokyo-charcoal-moulding': 8 } },
            { label: 'Outside', score: { 'wpc-decking': 9, 'artificial-grass': 8, 'wpc-exterior-louvers': 8 } },
            { label: 'A ceiling or partition', score: { 'wpc-baffle-ceiling': 9, 'wpc-timber-tubes': 8 } },
          ],
        },
        {
          ask: 'And the look?',
          options: [
            { label: 'Straight wood lines', score: { 'laminate-flooring': 2, 'wall-panels': 2, 'wpc-decking': 2, 'wpc-baffle-ceiling': 2 }, why: 'You get neat, straight lines.' },
            { label: 'Zigzag pattern', score: { 'herringbone-laminate-flooring': 5 }, why: 'Herringbone is the classic zigzag.' },
            { label: 'Rough stone', score: { 'cobra-pu-stone': 5 }, why: 'It gives the look of rough stone.' },
            { label: 'Frames and borders', score: { 'tokyo-charcoal-moulding': 5 }, why: 'Mouldings draw frames and borders.' },
            { label: 'Green', score: { 'artificial-grass': 5 }, why: 'It stays green in all weather.' },
            { label: 'Open slats', score: { 'wpc-exterior-louvers': 4, 'wpc-timber-tubes': 4 }, why: 'Slats keep it open and light.' },
          ],
        },
      ],
      results: Object.fromEntries(Object.entries(PRODUCTS).map(([id, [title, line]]) => [id, { title, page: id, but: line }])),
    },

    text: {
      who: "I'm Golu, the robot on Goals Floors. I show the way, check your form and help you pick.",
      chatHello: "Name the room and I'll take you to the right product, or help you pick one.",
      result: 'My pick for you: {title}',
      unknown: "I'm not sure about that one, so I won't guess. The team can tell you on WhatsApp or by phone.",
    },
  };
}
