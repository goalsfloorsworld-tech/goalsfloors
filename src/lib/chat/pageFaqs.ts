import type { FAQItem } from './faqDatabase';

// Questions for the pages that had none, plus prices, sizes, packing and fitting for every product page.
// Every answer comes from what this website itself says. When a price changes in
// src/data/products or src/data/multiverse, change it here too.
// To add one: put a new [question, answer] at the END of its list (ids are made from the position).
type QA = [question: string, answer: string];

const SPC = '[SPC Flooring](/products/spc-flooring)';
const LAM = '[Laminate Flooring](/products/laminate-flooring)';
const HYB = '[Hybrid Flooring](/products/hybrid-laminate-flooring)';
const HER = '[Herringbone Flooring](/products/herringbone-laminate-flooring)';
const PAN = '[Wall Panels](/products/wall-panels)';
const CON = '[Contour Panels](/products/contour-panels)';
const COB = '[Cobra PU Stone](/products/cobra-pu-stone)';
const TOK = '[Tokyo Moulding](/products/tokyo-charcoal-moulding)';
const BAF = '[Baffle Ceiling](/products/wpc-baffle-ceiling)';
const TUB = '[Timber Tubes](/products/wpc-timber-tubes)';
const LOU = '[Exterior Louvers](/products/wpc-exterior-louvers)';
const UPF = '[Upfit Panels](/products/upfit-panels)';
const DEC = '[WPC Decking](/products/wpc-decking)';
const GRA = '[Artificial Grass](/products/artificial-grass)';
const CONTACT = '[Contact page](/contact)';
const COMPARE = '[Compare tool](/compare)';
const KIT = '[Sample Kit](/sample-kit)';
const CATALOGS = '[Catalogs](/catalogs)';
const DEALERS = '[Dealers page](/dealers)';
const DEALER = '[Dealer page](/dealer)';
const TERMS = '[Terms](/terms)';
const OAK = '[Oak Wood SPC](/multiverse/flooring/spc-oak)';
const ELITE = '[Elite 12 inch Panel](/multiverse/wall-panels/elite-12-inch-fluted-panel)';
const METAL = '[Metallic Fluted Panels](/multiverse/wall-panels/metallic-fluted-panel)';
const PRIMO = '[Primo Panels](/multiverse/wall-panels/primo-12-inch-pvc-panel)';

const TOPICS: Record<string, QA[]> = {
  // ---------- Product pages: the facts people ask first ----------
  spcfloor_fact: [
    ['What is the price of SPC Flooring?', `On the ${SPC} page, G-F SPC 301 (Cobra Silver) is ₹180 per sq.ft, G-F SPC 303 (Smoked Ash) is ₹195 and G-F SPC 302 (Herringbone) is ₹215.`],
    ['What size are the SPC planks?', 'SPC 301 planks are 1220 x 153 mm, SPC 303 planks are 1220 x 183 mm and the herringbone SPC 302 planks are 600 x 125 mm.'],
    ['How thick is the SPC and its wear layer?', 'The SPC planks are 6 mm thick with a 0.5 mm wear layer on top.'],
    ['How many sq.ft come in one SPC box?', 'SPC 301 comes with 10 planks (20 sq.ft) in a box. The herringbone SPC 302 comes with 20 planks (16.15 sq.ft) in a box.'],
    ['How long does SPC installation take?', `The ${SPC} page says a flawless finish takes 24 to 48 hours. The work is dry and dust-free, and the planks click together without glue.`],
    ['Which SPC accessories can I buy?', 'Matching SPC skirting is ₹800 per piece, the transition reducer and the T-profile are ₹750 each, and quarter round beading is ₹450 per piece.'],
  ],
  laminate_fact: [
    ['What is the price of Laminate Flooring?', `On the ${LAM} page, the Classic Series is ₹90 per sq.ft and the Majestic Series is ₹129 per sq.ft.`],
    ['How many sq.ft come in one laminate box?', 'Classic comes with 8 planks (20.80 sq.ft) in a box. Majestic comes with 10 planks (25.95 sq.ft) in a box.'],
    ['How thick is the laminate and what is its grade?', 'Both series are 8 mm thick, AC-4 grade, with an HDF core.'],
    ['How big a gap is left near the walls for laminate?', 'An 8 to 10 mm gap is left around all the walls so the floor can expand with the seasons. Matching skirting covers it.'],
    ['Can I use a wet mop on laminate?', `Use only a slightly damp, well-wrung mop. Avoid buckets of water, steam cleaning and harsh scrubbers. If you wet mop every day, look at ${SPC} or ${HYB}.`],
  ],
  hybrid_fact: [
    ['What is the price of Hybrid Flooring?', `On the ${HYB} page, Smartline 101 to 104 is ₹279 per sq.ft and Hybrid Oak 101 to 104 is ₹329 per sq.ft.`],
    ['What is the difference between Smartline and Hybrid Oak?', 'Both are 12 mm thick. Smartline is AC-4 and comes 18.5 sq.ft to a box. Hybrid Oak is AC-5 and comes 15.8 sq.ft to a box.'],
    ['Do I have to break my old floor for Hybrid Flooring?', 'No. It is laid directly over existing flat tiles or marble, with a foam underlay below. The planks click together without glue.'],
    ['Can I use a wet mop on Hybrid Flooring?', 'Yes. Its surface is 100% waterproof, so a wet mop (pocha) is safe for daily cleaning.'],
    ['How thick is Hybrid Flooring?', 'All the hybrid planks on this page are 12 mm thick.'],
  ],
  herringbone_fact: [
    ['What is the price of Herringbone Laminate?', `All the G-F HB designs on the ${HER} page are ₹189 per sq.ft.`],
    ['How many sq.ft come in one herringbone box?', 'One box covers 20.41 sq.ft.'],
    ['Which herringbone designs are there?', 'The page lists G-F HB 5001 to 5006, and 5010 and 5011. All of them are 8 mm, AC-4 grade, with an HDF core.'],
    ['How much extra material should I order for herringbone?', 'Herringbone usually needs 10% to 15% extra, because the pattern needs more cutting. A straight floor needs 5% to 10%.'],
    ['Is there a waterproof herringbone?', `Yes. This laminate is not for standing water, but ${SPC} has a herringbone design too, G-F SPC 302 at ₹215 per sq.ft, and it is 100% waterproof.`],
  ],
  panels_fact: [
    ['What is the price of Wall Panels?', `On the ${PAN} page: Primo Series ₹499, Premium 17mm Fluted ₹499, Elite PVC 12 inch ₹549 and Metallic Fluted ₹650, all per panel. For Primo Fluted and Elite Fluted, ask the team for today's price.`],
    ['What size is one wall panel?', 'Most panels are 2950 x 300 mm (about 9.7 x 1 ft). The Premium 17mm Fluted panel is 2930 x 169 mm.'],
    ['How much wall does one panel cover?', 'The 12 inch PVC panels cover 9.5 sq.ft each. The Premium 17mm Fluted panel covers 5.28 sq.ft.'],
    ['How many panels come in a box?', 'The Primo and Elite PVC panels and the Premium 17mm Fluted panels come 10 to a box.'],
    ['How thick are the wall panels?', 'The PVC panels are 5 mm, the fluted panels are 9 mm and the heavy WPC series is 17 mm.'],
    ['Which corner and edge profiles are available?', 'U and L profiles are ₹75 per piece. The 30mm corner profile is ₹125 in black and ₹150 laminated. Each one is 3 metres long.'],
  ],
  contour_fact: [
    ['What is the difference between CL, CM and CS?', 'Only the width. CL is 253 mm, CM is 152 mm and CS is 72 mm. All three are 25 mm thick and 2900 mm high, so you can mix them on one wall.'],
    ['How much wall does one Contour box cover?', 'One box has 6 pieces (2 CL, 2 CM and 2 CS) and covers 30 sq.ft.'],
    ['How is Contour different from a fluted panel?', 'Fluted WPC panels are usually 9 to 17 mm thick with narrow, even grooves. Contour is 25 mm thick and curved, in three widths, so the shadow lines are deeper and softer.'],
    ['Can Contour Panels go on the ceiling?', 'Yes. They are made for walls and ceilings, and slim LED channels can sit between the strips.'],
    ['How are Contour Panels fixed?', 'With PU adhesive and hidden brad nails, on levelled plaster, plywood or a WPC grid. The edges lock into each other.'],
    ['What if my wall is damp or uneven?', 'Fix the leak first, then put a level WPC or plywood grid on the wall and mount the panels on that. The panels themselves do not absorb water.'],
    ['How do I clean Contour Panels?', 'Wipe them with a dry or slightly damp microfiber cloth. No polish, paint or chemical cleaner is needed.'],
    ['Where do Contour Panels look best?', 'TV walls, bed headboard walls, office receptions, hotel lobbies, restaurants and showrooms are the most common places.'],
    ['Do you deliver Contour Panels outside Delhi NCR?', 'Yes. The page lists box delivery across India, to cities such as Mumbai, Bengaluru, Hyderabad, Pune, Ahmedabad, Jaipur and Chandigarh.'],
    ['Which Contour finish looks like fabric?', 'Bronze Jute and Silver Jute have a woven fabric texture. Windsor Oak and Tuscan Brown look like wood. Antique Gold and Antique Copper look like metal.'],
    ['Can I order only one Contour width?', 'Yes. You can order single widths for your own layout. CS is ₹600, CM is ₹1,200 and CL is ₹1,800 per piece, with taxes, freight and installation extra.'],
  ],
  cobra_fact: [
    ['What is the price of Cobra PU Stone?', `On the ${COB} page, the 30 mm panels (096 to 099) are ₹1,490 per sheet and the 60 mm panels (092 to 095) are ₹1,790 per sheet.`],
    ['How much wall does one PU Stone sheet cover?', 'One sheet is 1200 x 600 mm and covers 7.75 sq.ft.'],
    ['How many PU Stone panels come in a box?', '13 pieces in a box for the 30 mm panels, and 10 pieces for the 60 mm panels.'],
    ['Should I take the 30mm or the 60mm PU Stone?', 'The 60 mm panel is thicker, so the rock texture can be deeper. The 30 mm panel costs ₹300 less per sheet. Both cover the same area.'],
    ['Do I need cement for PU Stone?', 'No. It is pasted with heavy-duty PU adhesive on plaster, plywood or drywall. High walls also get hidden screws in the joints.'],
  ],
  tokyo_fact: [
    ['What is the price of Tokyo Moulding?', `On the ${TOK} page: 22 mm ₹119, 30 mm ₹209, 38 mm ₹339, 45 mm ₹469 and 65 mm ₹629 per piece. The 150 mm skirting is ₹1,299.`],
    ['How long is one moulding piece?', 'Each piece is 2440 mm long, which is 8 feet.'],
    ['How do I work out how many moulding pieces I need?', 'Add up the length of every frame and line on your wall in feet, then divide by 8, because one piece is 8 feet. Add a little extra for the corner cuts.'],
    ['Can I paint the moulding in my own colour?', 'Yes. The pieces come pre-primed in white, so you can paint them in any shade once they are fixed.'],
    ['Do I need nails to fix the moulding?', 'No. PU adhesive is enough on flat plaster, plywood, MDF or gypsum. Press each piece for 10 to 20 seconds.'],
  ],
  baffle_fact: [
    ['What is the price of a WPC Baffle Ceiling?', `On the ${BAF} page, the Cobra WPC baffles are ₹890 per panel and the Goals Ceil tube with track is ₹1,100 per piece.`],
    ['What size is one baffle?', 'Cobra baffles are 2950 x 50 x 60 mm. Goals Ceil tubes are 2950 x 50 x 75 mm.'],
    ['What is the difference between Cobra and Goals Ceil baffles?', 'Cobra baffles are WPC and 60 mm high. Goals Ceil baffles are uPVC, 75 mm high, and come with their own track.'],
    ['What gap should I keep between baffles?', 'The page suggests 100 mm between panels for a balanced look.'],
    ['Which fittings are needed for a baffle ceiling?', 'Depending on the design: track ₹300, metal keel ₹400, suspension rod ₹300, baffle clip ₹15 and end caps ₹10 to ₹20 per piece.'],
  ],
  timber_fact: [
    ['What is the price of WPC Timber Tubes?', `All four colours on the ${TUB} page are ₹1,390 per piece.`],
    ['What size is one timber tube?', 'Each tube is 2950 mm long, 100 mm wide and 50 mm high.'],
    ['Which timber tube colours are there?', 'Cobra Walnut, Cobra TOG, Cobra Natural and Cobra Wenge.'],
    ['How are timber tubes fixed?', 'Metal clips are screwed to the floor and ceiling, and the hollow tube slides over them. No screw is visible from outside.'],
    ['Do timber tubes look the same from both sides?', 'Yes. They are finished on both sides, so they work well as open partitions.'],
  ],
  louvers_fact: [
    ['What is the price of Exterior Louvers?', `On the ${LOU} page, all four colours are ₹349 per sq.ft. The matching corner L-profile is ₹1,349 per piece.`],
    ['Which louver colours are there?', 'Coffee, Teak, Grey and Ipe, and each one has a corner profile in the same colour.'],
    ['What goes behind the louvers?', 'A frame of aluminium or MS pipes is fixed to the wall first. The louvers then lock on with hidden stainless steel clips.'],
    ['How do I clean louvers on a building front?', 'Wash them with a water hose. For bird droppings or stubborn dirt, use a soft brush with mild soap. Avoid acids and strong chemicals.'],
    ['Where can exterior louvers be used?', 'Building fronts, villa facades, balcony screens, outdoor ceilings, boundary walls, main gates, rooftop cafes and showroom entrances.'],
  ],
  upfit_fact: [
    ['What is the price of Upfit Panels?', `The ${UPF} page lists every colour at ₹1,200 per panel. The panels come in two widths, so check with the team which width that price is for.`],
    ['What sizes do Upfit Panels come in?', 'Two widths, 230 mm and 305 mm. They cover 7.3 sq.ft and 12 sq.ft per panel.'],
    ['Which Upfit colours are there?', 'White, Teak, Walnut, Brown, Ozone, Ebony, Grey and Premium.'],
    ['Which profiles do I need with Upfit Panels?', 'J profile (₹400) for the edges, H profile (₹600) to join two panels and L profile (₹600) for outer corners. Each is 3050 mm long.'],
    ['How do I clean an Upfit ceiling?', 'Wipe it with a damp microfiber cloth. For heavy dirt, wash it with a garden hose and mild soap.'],
  ],
  decking_fact: [
    ['What is the price of WPC Decking?', `On the ${DEC} page, the CEO boards (Wine, Brown, Ash, Coffee) are ₹379 per sq.ft. The G-F boards (Ipe, Teak, Grey, Redwood) are ₹490 per sq.ft.`],
    ['What size is one decking board?', 'The boards are 2900 x 145 mm. CEO boards are 22 mm thick and G-F boards are 21 mm thick.'],
    ['How many decking boards do I need?', 'One board covers 4.53 sq.ft. Divide your area by 4.53, then add some extra for cutting.'],
    ['Which clips and edges are used for decking?', 'Stainless steel starter clips (₹15), deck clips (₹10), and edge profiles at ₹1,000 or ₹1,500 per piece, depending on the style.'],
    ['What is under the decking boards?', 'A levelled aluminium or galvanized frame, so water drains away and air moves under the deck.'],
  ],
  grass_fact: [
    ['What is the price of Artificial Grass?', `On the ${GRA} page: 25 mm ₹45, 35 mm ₹65, 40 mm ₹75 and 50 mm ₹110 per sq.ft. The designer grass is ₹95 per sq.ft.`],
    ['How big is one roll of grass?', 'One roll covers 539 sq.ft.'],
    ['Which grass thickness should I choose?', '25 mm costs the least. 50 mm is the thickest and densest, with 24 stitches per 10 cm. 35 mm and 40 mm sit in between and are close in price.'],
    ['Which designer grass patterns are there?', 'Leaf Green, Wave Pattern, Hexa Green and Zentra, all 35 mm high.'],
    ['How is grass fixed on a balcony?', 'On tiles or concrete it is held with heavy-duty double-sided tape or grass adhesive. On soil it goes over crushed stone dust and is pinned with U-pins.'],
  ],

  // ---------- All products ----------
  products: [
    ['Which product should I start with?', `For floors, look at ${SPC}, ${LAM}, ${HYB} and ${HER}. For walls, ${PAN}, ${CON} and ${COB}. For outdoors, ${DEC}, ${LOU} and ${GRA}.`],
    ['Which is the lowest priced flooring here?', `${LAM} starts at ₹90 per sq.ft. ${SPC} starts at ₹180, ${HER} is ₹189 and ${HYB} starts at ₹279.`],
    ['Which floors are 100% waterproof?', `${SPC} and ${HYB}. Standard ${LAM} and ${HER} should not be flooded with water.`],
    ['What can I use on a damp wall?', `Look at ${PAN} or ${CON}, which do not absorb water. Get the leak itself repaired first, so the adhesive holds.`],
    ['What do you have for a balcony?', `${GRA} or ${DEC} for the floor, ${UPF} for the ceiling and ${LOU} for the side screens.`],
    ['What do you have for ceilings?', `${BAF} for open linear ceilings, ${TUB} for ceiling louvers and partitions, and ${UPF} for balcony and porch ceilings.`],
    ['What is good for a TV wall?', `${PAN}, ${CON} and ${COB} are the popular ones. ${TOK} adds frames and borders around them.`],
    ['What can I use for the front of my building?', `${LOU} are made for building fronts. They are UV coated, waterproof and fixed with hidden clips.`],
    ['What works as a room partition?', `${TUB}. They are finished on both sides and need no visible screws.`],
    ['How do I find a product quickly?', 'Use the search box at the top of this page, or pick a category: Flooring, Wall Panels, Ceilings & Partitions, or Exterior & Outdoor.'],
    ['Can I compare two products?', `Yes. Open the ${COMPARE}, pick any two materials and you get a side by side comparison.`],
    ['Can I see real samples first?', `Yes. The ${KIT} has 10 real panel pieces for ₹499. You can also visit the showroom in Sikanderpur, Gurugram.`],
    ['Where can I download product brochures?', `On the ${CATALOGS} page.`],
    ['Which floor is best for pets?', `${SPC} has a 0.5 mm wear layer and ${HYB} comes in AC-5 grade, and both are waterproof, so claws and spills are less of a worry.`],
    ['Which floor can I lay over old tiles?', `${SPC}, ${LAM}, ${HYB} and ${HER} can all go over tiles that are flat, clean and dry.`],
    ['What suits an office?', `For floors, ${SPC} or ${LAM}. For the reception wall, ${PAN} or ${COB}. For the ceiling, ${BAF}.`],
    ['Which wall product looks like real stone?', `${COB}. It is light, needs no cement and comes in 30 mm and 60 mm thickness.`],
    ['Are the prices on the site final?', `They are the listed prices for material. Taxes, freight and installation can be extra, so ask for a full quotation on the ${CONTACT}.`],
    ['Which floor is best for a kitchen?', `${SPC} or ${HYB}. Both are 100% waterproof, so spills and wet mopping are fine.`],
    ['Which floor is best for a bedroom?', `${LAM} feels warm and starts at ₹90 per sq.ft. ${HER} gives the zigzag look at ₹189.`],
    ['What can I use in a bathroom?', `In the dry area, ${SPC} or ${HYB} for the floor and ${PAN} for the walls. Keep them away from direct shower water.`],
  ],

  // ---------- Compare ----------
  compare: [
    ['How does the comparison tool work?', 'Pick a category, then product A and product B, and press Compare Now. You get a side by side result with a clear suggestion.'],
    ['Is the comparison free?', 'Yes. It is free and you do not need an account.'],
    ['Which products can I compare?', 'Four floors (SPC, Laminate, Herringbone, Hybrid), the wall panels and claddings, and ceilings and partitions such as Baffle Ceiling, Timber Tubes and Upfit Panels.'],
    ['What does the comparison look at?', 'Price, thickness, durability, water resistance, installation and maintenance.'],
    ['Is the comparison written by AI?', 'Yes, it is made with AI from the product details on this site. Before you order, check the price and size on the product page or with our team.'],
    ['SPC or Laminate: which one should I take?', `${SPC} if the room gets wet, such as a kitchen or ground floor. ${LAM} if you want a warmer feel at a lower price for bedrooms and living rooms.`],
    ['Which wall panel suits damp walls?', `${PAN} and ${CON} do not absorb water. Fix the leak first, then mount the panels.`],
    ['Which is easier on the budget, panels or PU Stone?', `A ${PAN} panel starts at ₹499 and the 12 inch ones cover 9.5 sq.ft. A ${COB} sheet starts at ₹1,490 and covers 7.75 sq.ft.`],
    ['Can I compare more than two products?', 'The tool compares two at a time. Run it again with the winner and a third product.'],
    ['I am still confused. Can someone help me?', `Yes. Ask me here, take the quiz in this chat, or send your details on the ${CONTACT} for a free consultation.`],
    ['What is the best floor for a rented house?', `A click-lock floor such as ${SPC} or ${LAM} needs no glue and goes over the old tiles, so the old floor is not broken.`],
    ['Which material is best for Gurgaon weather?', `For humid or damp spots, take waterproof materials: ${SPC}, ${HYB}, ${PAN} or ${CON}. For outdoors, ${LOU} and ${DEC} are UV protected.`],
  ],
  // One short answer for each pair people compare. The id is found from the two products in the address.
  pair: [
    ['SPC or Laminate: what is the main difference?', `${SPC} has a stone-plastic core and is 100% waterproof, from ₹180 per sq.ft. ${LAM} has a wood-fibre core, feels warmer underfoot and starts at ₹90, but must be kept away from standing water.`],
    ['SPC or Herringbone: what is the main difference?', `${SPC} is waterproof and lies in straight planks. ${HER} gives the zigzag pattern in 8 mm laminate at ₹189 per sq.ft. SPC also has one herringbone design at ₹215.`],
    ['SPC or Hybrid: what is the main difference?', `Both are waterproof. ${SPC} is 6 mm with a stone-plastic core, from ₹180 per sq.ft. ${HYB} is 12 mm thick with a wood look and comes in AC-4 and AC-5 grades, from ₹279.`],
    ['Laminate or Herringbone: what is the main difference?', `Both are 8 mm, AC-4, with an HDF core. ${LAM} lies in straight planks from ₹90 per sq.ft. ${HER} makes a zigzag pattern at ₹189 and needs more cutting and a trained fitter.`],
    ['Laminate or Hybrid: what is the main difference?', `${LAM} is 8 mm and starts at ₹90 per sq.ft, and water should not stand on it. ${HYB} is 12 mm with a 100% waterproof core and starts at ₹279.`],
    ['Herringbone or Hybrid: what is the main difference?', `${HER} is about the pattern: 8 mm, AC-4, ₹189 per sq.ft. ${HYB} is about strength and water: 12 mm, waterproof, from ₹279.`],
    ['Wall Panels or PU Stone: what is the main difference?', `${PAN} give a wood, fabric, marble or metal look from ₹499 per panel. ${COB} gives a deep 3D rock look from ₹1,490 per sheet. Both are pasted with adhesive, without cement.`],
    ['Wall Panels or Exterior Louvers: what is the main difference?', `${PAN} are for inside walls. ${LOU} are for outside: they are UV coated and fixed on a metal frame, at ₹349 per sq.ft.`],
    ['Wall Panels or Charcoal Moulding: what is the main difference?', `${PAN} cover the whole wall. ${TOK} makes frames and borders on it, in 8 foot pieces from ₹119. Many people use both together.`],
    ['PU Stone or Exterior Louvers: what is the main difference?', `${COB} gives a rock texture and is pasted with adhesive. ${LOU} give a ribbed wood look, made for building fronts, on a metal frame.`],
    ['PU Stone or Charcoal Moulding: what is the main difference?', `${COB} is a full 3D stone wall. ${TOK} is a slim decorative line or frame that you can paint in your own colour.`],
    ['Exterior Louvers or Charcoal Moulding: what is the main difference?', `${LOU} are for building fronts and balconies. ${TOK} is for inside walls and can be painted.`],
    ['Baffle Ceiling or Timber Tubes: what is the main difference?', `${BAF} hangs from the ceiling in open lines and hides ducts and wires, from ₹890 per piece. ${TUB} are wider, finished on both sides and also work as partitions, at ₹1,390.`],
    ['Baffle Ceiling or Upfit Panels: what is the main difference?', `${BAF} is for inside ceilings in offices and cafes. ${UPF} are for outside ceilings such as balconies, porches and chajjas.`],
    ['Timber Tubes or Upfit Panels: what is the main difference?', `${TUB} make partitions and ceiling louvers inside. ${UPF} close the ceiling of a balcony or porch and can be washed with a hose.`],
  ],

  // ---------- Sample kit ----------
  samplekit: [
    ['What is inside the sample kit?', '10 real pieces of panels, a hardbound folder with carry straps, clips and edge L-profiles, and the spec sheets.'],
    ['How much does the sample kit cost?', 'The kit costs ₹499. That amount can be adjusted in your material bill, as the terms explain.'],
    ['How do I get my ₹499 back?', `It is credited in your final bill when you order at least 100 panels (10 boxes) within 30 days of buying the kit. The full rule is in the ${TERMS}.`],
    ['What if I order after 30 days?', `As per the ${TERMS}, orders placed after 30 days, or below 100 panels, do not qualify for the kit refund.`],
    ['I want two kits. How does the refund work?', `Each kit needs its own 100 panels. So for a refund on 2 kits the order has to be at least 200 panels, and 300 for 3 kits. See the ${TERMS}.`],
    ['How do I book the sample kit?', 'Press Book via WhatsApp on this page and the team will take your address and order.'],
    ['How fast will the kit reach me?', 'Orders before 2 PM are sent the same day across Gurgaon, South and West Delhi, Noida and Faridabad. Elsewhere in India it takes 2 to 4 business days.'],
    ['Is GOALS a different brand?', 'No. GOALS is the brand mark used by Goals Floors on its panels, floors and folders.'],
    ['Can I choose the 10 pieces myself?', `This page mentions a custom kit for ₹100 extra. Ask the team on the ${CONTACT} whether it is open for orders now.`],
    ['Is the sample kit useful for architects?', 'Yes. It is made for client meetings, with real production pieces, fitting hardware and the technical sheets in one folder.'],
    ['Can I see the kit before I buy?', 'Yes. The 3D model on this page turns around 360 degrees, so you can look at the covers, the hinges and the straps.'],
    ['Does the kit have flooring samples too?', 'The kit is mainly wall panel pieces, and this page also mentions SPC flooring cuts. Ask for the flooring pieces you need when you book.'],
    ['Why should I take a sample before ordering?', 'Colours look different in your own light. Keep the piece on your wall in the morning and in the evening before you decide.'],
    ['Is the sample kit the same as the PDF catalog?', `No. The kit is a physical folder with real pieces. The PDF brochures on the ${CATALOGS} page are for reading on screen.`],
    ['What do dealers pay for a sample folder?', `The ${DEALER} lists physical sample catalogs for dealers at ₹1,500 per folder.`],
    ['Can I see these products without buying the kit?', `Yes. Visit the showroom in Sikanderpur, Gurugram, or find a dealer near you on the ${DEALERS}.`],
  ],

  // ---------- Catalogs ----------
  catalogs: [
    ['What can I find in the catalogs?', 'Designs, sizes, specifications and installation guidance for each product range, as PDF brochures.'],
    ['How do I open a catalog?', 'Pick one on this page. It opens in a reader in your browser.'],
    ['How do I download a catalog?', 'Open the catalog and use its download button.'],
    ['The catalog does not scroll on my phone. What should I do?', 'Tap the fullscreen button in the reader. The page suggests it for phones.'],
    ['Which catalog should I open for waterproof floors?', `The [SPC Flooring Catalog](/catalogs/spc-flooring). You can also see prices on the ${SPC} page.`],
    ['Which catalog has wall panels?', 'Primo Series, Elite Panel, Flute Panel, Versaflute, Versapanel and Versasheet are all wall panel ranges.'],
    ['Which catalog has laminate floors?', 'There are many, such as Foundation AC4, Majestic Lamiwood, Radiant Lamiwood, Heritage 12mm and Rustic Royal Oak.'],
    ['Which catalog has herringbone and chevron?', 'Herringbone 12mm AC5, Herringbone Marvel, Herringbone 3.0 Pietra and the Chevron Collection.'],
    ['Which catalog is for outdoor work?', 'WPC Decking, Exterior Louvers and Upfit Panels.'],
    ['Do the catalogs show prices?', `Ask the team for the latest price of a catalog design. Prices of the main products are on their own [product pages](/products).`],
    ['I like a design in the catalog. What next?', `Note its name or code and send it on the ${CONTACT} or on WhatsApp, with your area in sq.ft. The team will share the price and stock.`],
    ['Can I get a printed catalog?', `The ${KIT} is the physical folder, with real sample pieces. It costs ₹499.`],
    ['Which catalog is for ceilings?', 'Baffle Ceiling, Timber Tubes and, for outside ceilings, Upfit Panels.'],
    ['Which catalog has a marble look for walls?', 'The Versasheet Catalog. It covers UV PVC sheets made as an alternative to stone and marble.'],
  ],
  catalog: [
    ['What is in the Upfit Panels catalog?', `Exterior waterproof ceiling designs and their dimensions. See ${UPF} for prices.`],
    ['What is in the Primo Series catalog?', `The Primo range of interior wall panels. Prices are on the ${PAN} page.`],
    ['What is in the Baffle Ceiling catalog?', `Linear and acoustic ceiling systems for offices and homes. Prices are on the ${BAF} page.`],
    ['What is in the Elite Panel catalog?', `Fluted and flat interior wall panels. Prices are on the ${PAN} page.`],
    ['What is in the Exterior Louvers catalog?', `UV-resistant louver systems for building fronts. Prices are on the ${LOU} page.`],
    ['What is in the Flute Panel catalog?', `Fluted wall cladding that adds a 3D texture to inside walls. Prices are on the ${PAN} page.`],
    ['What is in the SPC Flooring catalog?', `Waterproof, scratch-resistant stone plastic composite floors. Prices are on the ${SPC} page.`],
    ['What is in the Timber Tubes catalog?', `Hollow tube profiles for ceilings, room dividers and partitions. Prices are on the ${TUB} page.`],
    ['What is in the Tokyo Moulding catalog?', `Decorative mouldings for walls. Prices are on the ${TOK} page.`],
    ['What is in the Versaflute catalog?', `Flexible fluted panel systems for creative wall work. Ask for its price on the ${CONTACT}.`],
    ['What is in the Versapanel catalog?', `Heavy-duty inside wall panels for busy and commercial spaces. Ask for its price on the ${CONTACT}.`],
    ['What is in the Versasheet catalog?', `UV PVC sheets that look like stone and marble. Ask for its price on the ${CONTACT}.`],
    ['What is in the WPC Decking catalog?', `Co-extrusion (CEO) decking and WPC boards for outdoors. Prices are on the ${DEC} page.`],
    ['What is in the Rustic Royal Oak catalog?', 'A 12 mm laminate range rated AC5, with wood textures.'],
    ['What is in the Radiant Lamiwood catalog?', 'A 12 mm laminate range rated AC5.'],
    ['What is in the Majesty Grande & Oak Artisan catalog?', 'Laminate floors with a handcrafted look.'],
    ['What is in the Majestic Lamiwood catalog?', 'An 8 mm laminate range rated AC4, for homes and light commercial use.'],
    ['What is in the Herringbone 12mm catalog?', `Herringbone laminate, 12 mm thick and rated AC5. The 8 mm herringbone is on the ${HER} page.`],
    ['What is in the Heritage 12mm catalog?', 'A 12 mm laminate range with classic wood looks.'],
    ['What is in the Herringbone Marvel catalog?', `An 8 mm herringbone laminate collection. Also see ${HER}.`],
    ['What is in the Foundation AC4 catalog?', `An 8 mm laminate range rated AC4. Also see ${LAM}.`],
    ['What is in the Velora catalog?', '8 mm laminate planks with natural, warm wood looks.'],
    ['What is in the Leopoldo catalog?', 'An 8 mm designer laminate range with distinct textures and rich colours.'],
    ['What is in the Mosaique catalog?', 'An 8 mm laminate series with artistic floor designs.'],
    ['What is in the Opulent & Refined catalog?', 'The high-end flooring collection.'],
    ['What is in the Panorama catalog?', 'Wide-plank floors, which make a room look more open.'],
    ['What is in the Reserve catalog?', 'A small, curated flooring collection for homes and designers.'],
    ['What is in the Herringbone 3.0 Pietra catalog?', 'Herringbone floors with a stone finish.'],
    ['What is in the Immenso & Livanti catalog?', 'Oversized planks with detailed natural wood looks.'],
    ['What is in the Basic Collection catalog?', `Essential laminate floors made for good value. Also see ${LAM}.`],
    ['What is in the Chevron catalog?', 'Laminate floors in a continuous V pattern.'],
    ['What is in the Elevate AC5 catalog?', 'An 8 mm laminate range rated AC5, for busy places.'],
    ['What is in the Fortezza catalog?', 'An 8 mm laminate range built to resist wear.'],
  ],

  // ---------- Blog ----------
  blogs: [
    ['What can I read on this blog?', 'Guides, trends and ideas about flooring, wall panels and finishes for homes and offices.'],
    ['How do I find an article on my topic?', 'Use the search box at the top of this page and type a word such as SPC, panel or decking.'],
    ['Can I write for this blog?', 'Yes. Press the write card on this page, sign in and write your draft.'],
    ['I want help choosing, not reading. What should I do?', `Take the quiz in this chat, or use the ${COMPARE} to put two materials side by side.`],
    ['Where can I see the products from the articles?', 'All of them are on the [products page](/products).'],
    ['Which floor do people ask about most?', `${SPC}, because it is 100% waterproof and goes over old tiles. ${LAM} is asked about for its lower price.`],
    ['Are wall panels better than paint?', `Panels cover a damaged wall, do not need repainting and wipe clean. Paint costs less at first. ${PAN} start at ₹499 per panel.`],
    ['How do I clean wooden floors?', `Sweep or vacuum daily, then use a well-wrung mop. Only waterproof floors such as ${SPC} are fine with a wet mop.`],
    ['How do I stop damp from spoiling my wall?', `Repair the leak first. After that, waterproof panels such as ${PAN} or ${CON} keep the wall looking clean.`],
    ['Can I get an estimate for my room?', `Yes. Send the length and width of the room and the product you like on the ${CONTACT}.`],
    ['What is the difference between WPC and PVC panels?', 'WPC has wood fibre and plastic, so it is heavier and feels more solid. PVC panels are lighter and usually cost less. Both handle moisture.'],
    ['What does AC4 or AC5 mean?', 'It is the wear rating of a laminate floor. A higher number means the surface resists scratches and heavy use better.'],
  ],
  blogpost: [
    ['Which product is this article about?', `Look for the product links in the article, or open the [products page](/products) to see the full range.`],
    ['Can I see these materials in person?', `Yes. Visit the showroom in Sikanderpur, Gurugram, or order the ${KIT} with real pieces.`],
    ['How do I get a price for my own space?', `Share your area in sq.ft and the product on the ${CONTACT}. The team will prepare a quotation.`],
    ['Who can fit this for me?', 'Goals Floors gives installation support in Gurgaon and Delhi NCR for many products. Tell the team your location when you ask for a quotation.'],
    ['Can you suggest a floor for my room?', `Tell me the room and whether it gets wet. In short: ${SPC} or ${HYB} for wet areas, ${LAM} for dry rooms on a budget, ${HER} for the look.`],
    ['Can you suggest something for my wall?', `${PAN} for a clean modern look, ${CON} for curves and deep shadows, ${COB} for a stone look, and ${TOK} for frames.`],
    ['Where can I read more articles?', 'Go back to the [blog page](/blogs) and search by topic.'],
    ['Can I compare the materials in this article?', `Yes. Open the ${COMPARE} and pick any two.`],
  ],
  writeblog: [
    ['How do I add a picture to my article?', 'Put the cursor on an empty line and click the plus icon. You can add pictures, dividers and code blocks there.'],
    ['How do I make text bold or add a link?', 'Select the words. A small menu opens with bold, italics, headings and links.'],
    ['Do I need to sign in to write?', 'Yes. The editor asks you to sign in first.'],
    ['What should I write about?', 'Your own experience with flooring, panels, interiors or a project you finished.'],
    ['What is the meta description?', 'One or two lines that tell a reader, and Google, what your article is about.'],
  ],

  // ---------- Dealers ----------
  dealers: [
    ['How do I find a dealer near me?', 'Choose your city in the filter on this page, or type the product you need, then press Search.'],
    ['What does a verified dealer mean?', 'Only dealers approved by Goals Floors, with a complete profile, are shown on this page.'],
    ['No dealer is showing for my city. What can I do?', `Clear the filter and search again. If there is still none, write to us on the ${CONTACT} and the team will guide you.`],
    ['Can I search dealers by product?', 'Yes. Type the product name, such as SPC Flooring, in the product search.'],
    ['What is on a dealer page?', 'The shop name, area, products, photos of their work, and buttons to call or WhatsApp them. There is also a form to ask for a quote.'],
    ['Do I buy from the dealer or from Goals Floors?', `You can do either. Contact a dealer from this page, or send your enquiry to Goals Floors on the ${CONTACT}.`],
    ['I run a shop. How do I get listed here?', `Apply on the ${DEALER}. After approval and a complete profile, your shop appears on this page.`],
    ['How many dealers does Goals Floors have?', 'The website says more than 400 dealers across India.'],
    ['Can I see the product at a dealer shop?', 'Call the dealer first and ask which samples they have in the shop.'],
    ['What should I ask a dealer before I order?', 'Ask for the exact product code, the price with GST, the delivery charge, the fitting charge and the warranty in writing.'],
    ['Can a dealer also install the floor?', 'Many projects need a fitter, so ask the dealer whether they arrange one and what they charge.'],
    ['Is this page for becoming a dealer?', `No, this page is for finding one. To become a dealer, open the ${DEALER}.`],
  ],
  dealershop: [
    ['How do I contact this dealer?', 'Use the Call Now or WhatsApp button on this page, or fill in the quote form below.'],
    ['What happens after I fill in the quote form?', 'Your details go to this dealer, so they can contact you about your project.'],
    ['Is this a real Goals Floors dealer?', 'Yes. Only dealers approved by Goals Floors get a page here.'],
    ['Can I see work done by this dealer?', 'If the dealer has added photos, they are in the Our Work section on this page.'],
    ['Which products does this dealer have?', 'They are listed under the shop name at the top of this page.'],
    ['What should I keep ready before I call?', 'Your room size in sq.ft, the product you like, your address and the date you need the work done.'],
    ['Can I look at other dealers too?', `Yes. Go back to the ${DEALERS} and change the city or product.`],
  ],
  dealer_more: [
    ['Is there a minimum order for dealers?', 'There is no minimum order for dealers in Gurugram and NCR. Outstation dealers have to order a minimum quantity.'],
    ['How much is a physical sample catalog for dealers?', 'It is ₹1,500 per folder.'],
    ['Do I need to log in to apply?', 'No. You can fill in the partnership form on this page without an account.'],
    ['Who pays for delivery?', `As per the ${TERMS}, dealers pay the freight. If material breaks on the way, Goals Floors covers that cost.`],
    ['Do dealers have to pay in advance?', `Normally yes, 100% in advance. Dealers with a few good years of business may get a credit facility. See the ${TERMS}.`],
    ['How early should a dealer place an order?', `The ${TERMS} advise ordering at least 7 days ahead, because an out-of-stock item can take up to 120 hours to restock.`],
    ['Will you write about my shop on your website?', 'The dealer page says top dealers get their own SEO article on the website, which helps local customers find them.'],
    ['Where will customers see my shop?', `Approved dealers with a complete profile are listed on the ${DEALERS}.`],
  ],

  // ---------- Multiverse ----------
  multiverse: [
    ['What is Goals Multiverse?', 'A digital showroom of selected premium products from Goals Floors: one flooring range and three wall panel ranges for now.'],
    ['Which products are in the Multiverse?', `${OAK}, ${ELITE}, ${METAL} and ${PRIMO}.`],
    ['How is the Multiverse different from the products page?', 'The products page has the complete range. The Multiverse goes deeper into a few designs, with their series, sizes and uses.'],
    ['What is the lowest priced wall panel in the Multiverse?', `The ${PRIMO} GF series, at ₹499 per panel.`],
    ['Which Multiverse panel has a metal look?', `${METAL}, in Silver, Gold and Copper, at ₹650 per panel.`],
    ['Which Multiverse panel has the fewest joints?', `The ${ELITE}. At 300 mm wide, it leaves fewer lines on the wall than narrow panels.`],
    ['Are all Multiverse products waterproof?', 'Yes. All four ranges are described as 100% waterproof and termite-proof.'],
    ['Which Multiverse product is for the floor?', `${OAK}. It is 6 mm thick with a 0.5 mm wear layer and clicks together without glue.`],
    ['Can I see these in person?', `Yes, at the experience center in Sikanderpur, Gurugram, or at a dealer. Find one on the ${DEALERS}.`],
    ['Can I get a catalog for these?', `Yes. Open the ${CATALOGS} page and look for Primo Series, Elite Panel, Flute Panel or SPC Flooring.`],
    ['Which Multiverse panel is good for a TV wall?', `All three panels are used there. ${METAL} stand out most, and ${PRIMO} give a softer wood look.`],
    ['Do these panels need carpentry?', 'No. They lock into each other and are fixed with adhesive, so there is no cement or heavy carpentry.'],
  ],
  spcoak: [
    ['What is the price of Oak Wood SPC?', 'The Cobra Silver Series is ₹180 per sq.ft and the EIR Real Wood Series is ₹195. Herringbone patterns go up to ₹215.'],
    ['What does EIR mean?', 'Embossed In Register. The texture follows the printed wood grain, so the plank looks and feels closer to real wood.'],
    ['Cobra Silver or EIR: which one should I take?', 'Both are 6 mm with a 0.5 mm wear layer. Cobra Silver has a handscraped wood grain at ₹180. EIR has the more realistic texture at ₹195.'],
    ['Can I lay Oak SPC over my tiles?', 'Yes, if the old floor is flat and level. That saves the cost and time of breaking it.'],
    ['Does the floor sound hollow when I walk?', 'No. An IXPE underlay below it absorbs the sound and gives a cushioned feel.'],
    ['Can I use pocha on Oak SPC?', 'Yes. It is 100% waterproof, so a wet mop with a normal floor cleaner is fine.'],
    ['Is Oak SPC safe for children and pets?', 'Yes. The page describes it as non-toxic, formaldehyde-free and anti-skid.'],
    ['Where can I use Oak SPC?', 'Living rooms, bedrooms, kitchens, dining areas, offices, showrooms and damp-prone basements.'],
    ['How much does one box of Oak SPC cover?', 'One box of the Cobra Silver Series covers 20 sq.ft.'],
    ['Oak SPC or real hardwood?', 'SPC gives the oak look at a lower price and needs no polishing. It is also safe from water and termites.'],
  ],
  elite: [
    ['What is the price of the Elite panel?', 'It is ₹549 per panel for the Elite Signature Series (GF-401 to GF-412).'],
    ['How much wall does one Elite panel cover?', 'One panel is 2950 x 300 mm and covers 9.5 sq.ft.'],
    ['How many Elite panels do I need for a 10 x 10 ft wall?', 'The wall is 100 sq.ft and one panel covers 9.5 sq.ft, so about 11 panels. Take one or two extra for cutting.'],
    ['Why is a 12 inch panel better?', 'It is wider, so there are fewer joints on the wall. Marble and other large patterns look more continuous.'],
    ['Can I use Elite panels in a bathroom or kitchen?', 'Yes, in the dry areas of a bathroom and as a kitchen backsplash. Keep them away from open flames.'],
    ['Does my wall need preparation?', 'Very little. If the wall is sound, the panels go over paint, tiles or even mild seepage.'],
    ['How do I clean Elite panels?', 'Wipe them now and then with a damp microfiber cloth.'],
    ['What is the difference between Elite Signature and Elite Fluted?', 'Elite Signature is a flat 5 mm panel. Elite Fluted (FP 714 to 722) is 9 mm with grooves. Both are 300 mm wide.'],
    ['How many Elite panels come in a box?', '10 pieces in a box.'],
    ['How heavy is one Elite panel?', 'About 2.8 kg for the 5 mm panel, so it is easy to carry and fix.'],
  ],
  metallic: [
    ['What is the price of Metallic Fluted Panels?', 'They are ₹650 per panel.'],
    ['Which metallic colours are there?', 'Silver, Gold and Copper.'],
    ['What size is one metallic panel?', '2950 x 300 mm, 9 mm thick, and about 3.2 kg.'],
    ['Will the metallic finish rust?', 'No. It is a metal look on PVC and WPC, not real metal, so it does not rust.'],
    ['Where do metallic panels look best?', 'TV walls, living room feature walls, bed walls, office receptions and showrooms.'],
    ['Do I have to break my wall to fix them?', 'No. They are pasted over the existing wall with strong adhesive.'],
    ['How long does the fitting take?', 'The page says it can be done in a few hours, without cement work.'],
    ['How do I keep the shine?', 'Wipe with a clean, soft cloth. No polish or repainting is needed.'],
    ['Can metallic panels go on a damp wall?', 'Yes, the panels themselves do not swell with moisture. Get the leak repaired first so the adhesive holds well.'],
  ],
  primo: [
    ['What is the price of Primo Panels?', `The Primo GF series (GF-301 to GF-324) is ₹499 per panel. For Primo Fluted (FP 701 to 713), ask the team for today's price.`],
    ['What size is a Primo panel?', 'The 5 mm panel is 2950 x 300 mm and covers 9.5 sq.ft. The fluted one is the same size and 9 mm thick.'],
    ['Flat Primo or fluted Primo?', 'The flat GF panels are 5 mm and cost less. The fluted FP panels are 9 mm with grooves, which add depth and soften the echo.'],
    ['Does Primo look like real wood?', 'Yes. The Classic Wood series copies the grain, texture and warmth of natural timber.'],
    ['Can Primo hide a damp wall?', 'Yes. The panels are waterproof and cover peeling paint. Repairing the leak first is still the right start.'],
    ['Is Primo fitting messy?', 'No. The panels lock into each other and are fixed with PU adhesive, without dust. A normal feature wall takes a few hours.'],
    ['Is Primo better than cheap PVC panels?', 'Primo uses A+ grade virgin polymer, which the page says resists impact better and keeps its colour longer.'],
    ['How many Primo panels come in a box?', '10 pieces in a box for the GF series.'],
    ['How do I clean Primo panels?', 'Wipe them with a microfiber cloth. They need no paint or polish.'],
    ['Where can I use Primo?', 'TV walls, bedroom headboard walls, office receptions, damp walls and lobbies.'],
  ],

  // ---------- Terms and privacy ----------
  terms: [
    ['What is the return policy?', 'Only within 3 days of delivery, and only if the box is fully sealed. Otherwise there is a no return policy.'],
    ['I opened one box. Can I return the rest of it?', 'No. Once a box is opened and even one piece is used, the rest of that box is not taken back.'],
    ['Where can I read about the warranty?', 'In the Warranty & Returns section of this page. The period can differ by product, so ask the team for the warranty of your product in writing.'],
    ['Is the 2-hour delivery guaranteed?', 'No. Goals Floors tries to deliver within 2 hours in Gurugram and NCR, but traffic, accidents or emergencies can delay it.'],
    ['How early should I place an order?', 'At least 7 days before you need the material.'],
    ['What if an item is out of stock?', 'Restocking can take up to 120 hours.'],
    ['Who pays if material breaks on the way?', 'Goals Floors covers the cost of material that breaks in transit.'],
    ['Is GST included in the dealer margin?', 'No. Dealers get 40% to 50% off the website MRP, and GST is added on the final bill.'],
    ['Do I have to pay in advance?', 'Normally yes, 100% before dispatch. Long-standing dealers may be offered credit.'],
    ['Will the price change after I have paid?', 'No. If the full payment is made, you get the material at the booked rate even if the market price goes up.'],
    ['How does the sample kit refund work?', 'The fee is credited in your bill if you order at least 100 panels (10 boxes) within 30 days of buying the kit. Each kit needs its own 100 panels.'],
    ['Is the sample kit fee refunded in cash?', 'No. It is adjusted in your final material invoice.'],
    ['Does a dealer get a whole area exclusively?', 'No. Leads are shared by Trust Score, which looks at how long you have been a dealer, how much you buy and how close you are to the customer.'],
    ['Why can a dealer account be blocked?', 'For selling fake products under the Goals Floors name, payment fraud or bounced cheques, misbehaving with staff, or harming the brand.'],
    ['Who is responsible for my dealer password?', 'You are. Keep the password and OTP safe, because orders placed from your account count as yours.'],
    ['What if a flood or strike delays my order?', 'Goals Floors is not responsible for delays caused by events outside its control, such as floods, curfews or strikes.'],
    ['Who pays if my client fines me for a delay?', 'The dealer does. The terms say Goals Floors does not cover penalties from a dealer’s client, so order 7 days ahead.'],
    ['Which court handles a dispute?', 'The courts of Gurugram, Haryana, under the laws of India.'],
    ['Can I use photos from this website?', 'No. The content belongs to Goals Floors, and copying the images can lead to legal action.'],
    ['When were these terms last updated?', 'The page says May 2026.'],
  ],
  privacy: [
    ['What information do you collect?', 'Contact details, business location, verification documents such as a visiting card or GST certificate, and a short business profile, when you apply as a dealer or send a project enquiry.'],
    ['Do you sell my data?', 'No. The policy says personal and business records are never sold, rented or traded to marketing companies.'],
    ['Who do you share my details with?', 'Delivery partners, payment gateways, and government authorities or courts when the law requires it.'],
    ['Will I get promotional messages?', 'Not right now. If that starts later, the policy says there will be an easy way to unsubscribe.'],
    ['Do you use cookies or tracking?', 'The site uses Google Analytics and Meta Pixel to understand how it is used.'],
    ['How do I delete my account?', 'There is no delete button on the website. Call the support team and ask them to close the account.'],
    ['Is everything deleted when I close my account?', 'No. Billing, invoice and GST records are kept for a few years, because Indian tax law requires it.'],
    ['Is my data safe?', 'It is stored on secured databases and servers. The policy also says honestly that no system on the internet is 100% safe.'],
    ['Why does the driver need my phone number?', 'So the material reaches the right place. Delivery partners get your address and phone number for that order.'],
    ['Who do I write to about my privacy?', 'Write to support@goalsfloors.com.'],
    ['Why do you ask dealers for a visiting card?', 'To verify the business before a dealer account is approved.'],
    ['When was this policy last updated?', 'The page says May 2026.'],
    ['Is my payment handled safely?', 'Payments go through payment gateways that follow the PCI-DSS standard.'],
  ],

  // ---------- More for pages that already had questions ----------
  home_more: [
    ['How fast can material reach my site?', `Goals Floors offers 2-hour express dispatch in Gurgaon and NCR. Traffic or stock can delay it, so order early if your date is fixed.`],
    ['How long does delivery take?', `In Gurgaon and NCR, material in stock is sent by 2-hour express dispatch, though traffic can delay it. Custom or very large orders can take 3 to 5 business days. Confirm the date for your order on the ${CONTACT}.`],
    ['Is the consultation free?', `Yes. Consultation and site measurement are free. Book it from this page or from the ${CONTACT}.`],
    ['How do I compare two products?', `Use the side by side comparison on this page, or open the full ${COMPARE}.`],
    ['What is trending in Gurgaon right now?', `This page lists ${HER}, ${GRA}, ${PAN} and ${SPC} as the most enquired.`],
    ['Can I hold a sample in my hand first?', `Yes. The ${KIT} has 10 real pieces and costs ₹499.`],
    ['What is the starting price for floors and walls?', `Floors start at ₹90 per sq.ft (${LAM}). Wall panels start at ₹499 per panel (${PAN}).`],
    ['Is there a dealer near me?', `Search your city on the ${DEALERS}.`],
    ['How often do new designs come?', 'The catalog is refreshed every 3 to 4 months.'],
    ['Do you work with architects and builders?', `Yes. Tell the team about your project on the ${CONTACT}. Architects can also use the ${KIT} in client meetings.`],
    ['What can you do for me in this chat?', 'I can suggest a product, tell you prices and sizes, run a short quiz, take you to the right page and pass your enquiry to the team.'],
  ],
  about_more: [
    ['Who is the founder of Goals Floors?', 'Shakti FTN started it in 2021, backed by Goals Enterprises, which was founded by Mr. Umesh Kumar.'],
    ['Where is the head office?', 'In Sikanderpur, Gurugram. The warehouse is there too.'],
    ['What is the mission of Goals Floors?', 'To make premium wall panels and floors available at honest prices, and to end project delays with fast delivery.'],
    ['How does a project with you start?', 'Share your floor plan. The team works out the material and wastage, sends samples for approval, then dispatches after your order is confirmed.'],
    ['Do you help the carpenter on site?', 'Yes. The team gives installation manuals and technical guidance to your on-site fitters.'],
    ['Do you also supply skirting and clips?', 'Yes. Matching skirting for floors and hidden clips for wall panels come from the same place.'],
    ['What are your plans for the future?', 'To take the same service across India over the next 3 years.'],
  ],
  contact_more: [
    ['What are your working hours?', 'Monday to Friday 9 AM to 9 PM, and Saturday and Sunday 10 AM to 8 PM.'],
    ['What is your email?', 'Write to support@goalsfloors.com.'],
    ['What is your phone number?', 'Sales is on +91 72176 44573. The same number is on WhatsApp.'],
    ['Is there a minimum quantity for retail customers?', 'No fixed minimum is given for homes. B2B pricing with an account manager starts at orders above 1,000 sq.ft.'],
    ['How long does a custom or very large order take?', 'This page says 3 to 5 business days for custom orders or large commercial quantities.'],
    ['Can I buy only material, without fitting?', 'Yes. You can take only the supply, or use the in-house installation team too.'],
    ['How do I ask for exterior cladding?', `Write “Exterior” in your request, so the team shows you the UV-resistant range. You can see ${LOU} now.`],
    ['What happens after I send the form?', 'A project manager contacts you, usually within 2 business hours. Then come material selection, a site visit and delivery.'],
    ['How do I work out my area?', 'Multiply length by width in feet. A 12 x 10 ft room is 120 sq.ft. Add 5% to 10% for cutting.'],
  ],
};

export const PAGE_FAQS: Record<string, FAQItem> = {};
export const PAGE_TOPICS: Record<string, string[]> = {};

for (const [topic, list] of Object.entries(TOPICS)) {
  PAGE_TOPICS[topic] = list.map(([question, answer], i) => {
    const id = `${topic}_${i + 1}`;
    PAGE_FAQS[id] = { id, question, answer };
    return id;
  });
}
