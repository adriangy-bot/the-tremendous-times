// ============================================================================
// THE TREMENDOUS TIMES — 36-Unique Non-Repeating Sarcastic Satire Pools
// Every slot has 36 distinct entries so zero paragraphs, quotes, subheadings,
// experts, citizens, headlines, or stats ever repeat within a 36-story edition.
// ============================================================================

export function getPermutedIndex(globalIdx, length, salt = 0) {
  // Choose a stride coprime to 36 (e.g., 5, 7, 11, 13, 17, 19, 23, 25, 29, 31)
  const strides = [5, 7, 11, 13, 17, 19, 23, 25, 29, 31];
  const stride = strides[Math.abs(salt) % strides.length];
  const offset = Math.abs(salt * 7 + 3) % length;
  return (offset + globalIdx * stride) % length;
}

export const UNIQUE_BYLINES = [
  'John Barron, Chief Spin & Superlatives Correspondent',
  'David Dennison, Senior Beltway Absurdity Desk',
  'Baron Von Scoop, White House Damage-Control Pool',
  'Carol Miller, Department of Bold Claims',
  'Chad Sterling, Congressional Gridlock Bureau',
  'Betsy Gavel, Performative Hearings Correspondent',
  'Grant Filibuster, Senate Eyebrow-Furrowing Desk',
  'A Completely Unbiased Columnist (Trust Me)',
  'Prof. Reginald Bigly, Institute of Loud Certainty',
  'Tiffany Goldleaf, Modern Absurdity Columnist',
  'Dewey Decimal, Civilization Review Desk',
  'Archibald Soapbox, Unsolicited Wisdom Editor',
  'Sterling Bullmarket, Wall Street Euphoria Desk',
  'Basis Pointon, Central Bank Scolding Bureau',
  'Penny Pricetag, Cost-of-Living Gaslighting Beat',
  'Mallory Checkout, Consumer Guilt Correspondent',
  'Arthur Ledger, Creative Accounting Editor',
  'Henriette Diplomat, International Eye-Roll Bureau',
  'Silicon Wok, Pacific Trade & Tariffs Desk',
  'Gordon Maple, Polite Neighbor Watch',
  'Gina Geneva, Non-Binding Resolutions Beat',
  'Atlas Mercer, Global Handshake Analyst',
  'Pierre Buffet, Summit Catering & Protocol Desk',
  'Nadia Passport, Emergency Communique Correspondent',
  'Veritas Checker, Department of Selective Outrage',
  'Inkwell Scoop, Rival-Paper Roaster-in-Chief',
  'Numbers McGee, 104%-Certified Pollster',
  'Clicky McMetrics, Cable-News Panic Desk',
  'Gavel & Robe, High-Drama Litigation Beat',
  'Chyron Blitzer, Split-Screen Shouting Correspondent',
  'Dr. Espresso Covfefe, Late-Night Chaos Desk',
  'Lexicon Scanner, Silicon Valley Fever-Dream Beat',
  'Archivist Prime, "Is This Real?" Verification Unit',
  'Stormy Clearsky, Chief Meteorological Spin Doctor',
  'Gale Force, Overdramatic Gust Correspondent',
  'Foggy Sunshine, Department of Denial & Barometers'
];

export const UNIQUE_PUNCHES = [
  'OFFICIALS INSIST IT IS A MASTERSTROKE IF YOU SKIP THE FINE PRINT',
  'CONGRESS VOWS TO DO NOTHING ABOUT IT WITH MAXIMUM OUTRAGE',
  'SPOKESPERSON CALLS CRITICS "JEALOUS OF OUR HISTORIC CHAOS"',
  'LAWMAKERS HEROICALLY FORM A 19-PERSON PANEL TO POINT FINGERS',
  'INSIDERS CONFIRM NOBODY INVOLVED READ PAST PAGE ONE',
  'CABLE NEWS DEPLOYS 14 RETIRED PUNDITS TO YELL OVER EACH OTHER',
  'OFFICIALS ASSURE NATION EVERYTHING IS "FINE, PLEASE STOP ASKING"',
  'AND HONESTLY IT IS EMBARRASSING YOU NEEDED AN OP-ED TO SEE IT',
  'PROVEN 104% UNDENIABLE BY THREE GUYS ARGUING IN A BREAK ROOM',
  'EXPERTS STUNNED COMMON SENSE STILL HAS NOT GONE VIRAL',
  'A BRAVE HOT TAKE GUARANTEED TO CHANGE ZERO MINDS ONLINE',
  'POLL SHOWS EVERYONE AGREES SOMEBODY ELSE SHOULD FIX IT',
  'WALL STREET EXPLAINS WHY YOUR EMPTY WALLET IS ACTUALLY BULLISH',
  'TRADERS CALMLY FLIP MONITORS UPSIDE DOWN TO RESTORE RALLY',
  'ECONOMISTS SCOLD REGULAR AMERICANS FOR STILL BUYING GROCERIES',
  'CEOS CELEBRATE "LIBERATING WORKERS FROM PREDICTABLE PAYCHECKS"',
  'NEW INDEX PROVES INFLATION IS 0% IF YOU EXCLUDE FOOD AND RENT',
  'WORLD LEADERS ISSUE STRONGLY WORDED MEMO NOBODY WILL OBEY',
  'DIPLOMATS SMILE FOR CAMERAS WHILE KICKING EACH OTHER UNDER THE TABLE',
  'SUMMIT ENDS WITH PLEDGE TO HOLD ANOTHER EXPENSIVE SUMMIT SOON',
  'FOREIGN ALLIES POLITELY NOD WHILE QUIETLY CALLING PLAN B',
  'DELEGATES CELEBRATE "CANDID TALKS" (TRANSLATION: SHOUTING OVER DESSERT)',
  'BUREAUCRATS APPLAUD NON-BINDING TARGET FOR THE YEAR 2097',
  'INTERPRETERS REQUEST HAZARD PAY FOR TRANSLATING PASSIVE-AGGRESSION',
  'NETWORKS RESPOND BY MAKING THE RED BANNER 40% LOUDER',
  'ANONYMOUS SOURCES CONFIRM OTHER ANONYMOUS SOURCES ARE GUESSING',
  'RIVAL OUTLETS SHOCKED LECTURING AUDIENCES DID NOT FIX RATINGS',
  'LEGAL PUNDITS PREPARE TO READ 900-PAGE FILINGS WITH GRAVITAS',
  'FACT CHECK RATING: DEEPLY AWKWARD FOR EVERYBODY EXCEPT US',
  'PODCASTERS RACE TO LAUNCH SIX-PART SERIES ABOUT TWO SENTENCES',
  'HISTORIANS BEG 2026 TO PLEASE TAKE ONE QUIET TUESDAY OFF',
  'TECH FOUNDERS IMMEDIATELY PITCH A $49/MONTH APP TO MAKE IT WEIRDER',
  'REALITY ACCUSED OF BLATANTLY STEALING FROM OUR COMEDY DESK',
  'OFFICIALS PROMISE IT IS TOTALLY SUNNY IF YOU KEEP THE BLINDS SHUT',
  'TV WEATHERMEN NAME ORDINARY BREEZE LIKE A MYTHOLOGICAL WARLORD',
  'ADVISORY URGES PACKING A PARKA, SUNGLASSES, AND ZERO EXPECTATIONS'
];

export const UNIQUE_HEADLINE_WRAPPERS = [
  (t) => `NATION STRUGGLES TO ACT SURPRISED UPON LEARNING ${t}`,
  (t) => `OFFICIALS INSIST "${t}" IS ACTUALLY A 104% HISTORIC TRIUMPH IF YOU SQUINT`,
  (t) => `EMERGENCY 47-MEMBER SUBCOMMITTEE FORMED TO STUDY "${t}" SOMETIME IN 2034`,
  (t) => `EXPERTS ADVISE AMERICANS TO IGNORE "${t}" AND SIMPLY FOCUS ON GOOD VIBES`,
  (t) => `SPOKESPERSON BLAMES GRAVITY, RIVAL PAPERS, AND AN INTERN FOR "${t}"`,
  (t) => `SILICON VALLEY FOUNDER PITCHES $49/MONTH APP TO MAKE "${t}" EVEN WEIRDER`,
  (t) => `CONGRESS PROMISES BOLD ACTION ON "${t}" IMMEDIATELY AFTER NEXT 14 RECESSES`,
  (t) => `STUDY FINDS 104% OF AMERICANS ALREADY KNEW "${t}" BEFORE THE $18M REPORT`,
  (t) => `PR TEAM HEROICALLY REBRANDS "${t}" AS "UNPRECEDENTED STRATEGIC MOMENTUM"`,
  (t) => `SATIRE WRITERS FILE FOR UNEMPLOYMENT AFTER REALITY DROPS "${t}"`,
  (t) => `CABLE NEWS DEPLOYS 14 RETIRED PUNDITS TO SHOUT OVER "${t}" IN TINY BOXES`,
  (t) => `INSIDERS CONFIRM NOBODY INVOLVED IN "${t}" READ PAST PAGE ONE`,
  (t) => `WALL STREET FLIPS MONITORS UPSIDE DOWN TO TURN "${t}" INTO BULL MARKET`,
  (t) => `LAWMAKERS FURROW BROWS AT OLYMPIC SPEED OVER "${t}", PASS ZERO BILLS`,
  (t) => `BREAK-ROOM POLL RATES "${t}" AS "WILDLY PREDICTABLE YET STILL EXHAUSTING"`,
  (t) => `BILLIONAIRES ASSURE WORKERS "${t}" IS ACTUALLY GREAT FOR THEIR CHARACTER`,
  (t) => `DIPLOMATS CELEBRATE "${t}" WITH STRONGLY WORDED MEMO NOBODY WILL OBEY`,
  (t) => `HISTORIANS BEG 2026 TO TAKE ONE QUIET TUESDAY OFF AFTER "${t}"`,
  (t) => `PODCASTERS RACE TO LAUNCH 12-PART PRESTIGE SERIES ABOUT "${t}"`,
  (t) => `OFFICIAL FACT SHEET EXPLAINS WHY "${t}" IS SOMEBODY ELSE'S FAULT ENTIRELY`,
  (t) => `CONSULTANTS BILL $22 MILLION TO CONFIRM "${t}" HAPPENED ON PURPOSE`,
  (t) => `AMERICANS ADD "${t}" TO FRIDGE BINGO CARD BEFORE SECOND CUP OF COFFEE`,
  (t) => `NEW FEDERAL TASK FORCE TO DECIDE WHICH FONT TO USE FOR "${t}" REPORT`,
  (t) => `ECONOMISTS SCOLD REGULAR FOLKS FOR REACTING EMOTIONALLY TO "${t}"`,
  (t) => `WHITE HOUSE WHEELS OUT SHINIER GOLD PODIUM TO DISTRACT FROM "${t}"`,
  (t) => `EVERYONE INVOLVED IN "${t}" DECLARES TOTAL VICTORY AND LEAVES EARLY`,
  (t) => `RIVAL NEWSPAPERS STUNNED NOBODY WANTED A 4,000-WORD EXPLAINER ON "${t}"`,
  (t) => `ANONYMOUS SOURCES CONFIRM OTHER ANONYMOUS SOURCES ARE CONFUSED BY "${t}"`,
  (t) => `BREAKING: "${t}" OFFICIALLY EXCEEDS NATIONAL SARCASM CAPACITY AT 104%`,
  (t) => `LEADERS CELEBRATE "FRANK AND CANDID TALKS" ABOUT "${t}" (YELLING OVER DESSERT)`,
  (t) => `TECH CEOS PROMISE "${t}" WILL BE FIXED IN SOFTWARE UPDATE v9.4`,
  (t) => `WEATHER DESK INSISTS "${t}" STILL COUNTS AS 100% CHAMPIONSHIP SUNSHINE`,
  (t) => `BUREAUCRATS CELEBRATE "${t}" WITH GIANT 6-FOOT CEREMONIAL GOLD SCISSORS`,
  (t) => `THINK TANK UNVEILS UNLABELED GREEN ARROW PROVING "${t}" IS FINE`,
  (t) => `LEGAL EXPERTS PREPARE TO READ "${t}" ALOUD WITH MAXIMUM TV GRAVITAS`,
  (t) => `INVESTORS CHEER "${t}" AFTER EXCLUDING FACTS, COSTS, AND REALITY`,
  (t) => `FOREIGN ALLIES POLITELY APPLAUD "${t}" WHILE QUIETLY DIALING PLAN B`,
  (t) => `PRESS CORPS DEMANDS FREE BOTTLED WATER AFTER SITTING THROUGH "${t}"`,
  (t) => `NEW POLL SHOWS 104% AGREE SOMEBODY ELSE SHOULD PROBABLY FIX "${t}"`,
  (t) => `COMMEMORATIVE GOLD STARS HANDED OUT TO EVERYONE WHO SURVIVED "${t}"`,
  (t) => `INTERPRETERS REQUEST HAZARD PAY AFTER TRANSLATING SPIN ON "${t}"`,
  (t) => `AVERAGE CITIZEN AGES FOUR YEARS BEFORE 8:15 AM READING "${t}"`
];

export const UNIQUE_SUBHEADINGS = [
  'OFFICIALS DEPLOY EMERGENCY TALKING POINTS & VERY LARGE CHARTS',
  'BIPARTISAN FINGER-POINTING REACHES OLYMPIC VELOCITY',
  'THE 400-PAGE BINDER NOBODY IN WASHINGTON ACTUALLY OPENED',
  'DAMAGE CONTROL REBRANDED AS "HISTORIC MOMENTUM"',
  'WHAT HAPPENS NEXT (SPOILER: THREE MORE PRESS RELEASES)',
  'INSIDE THE SIX-MINUTE EMERGENCY SPIN MEETING',
  'A MASTERCLASS IN BLAMING LITERALLY EVERYONE ELSE',
  'WHY EVERYBODY ELSE IS WRONG (AND WE BROUGHT A MARKER)',
  'THE COURAGE TO STATE THE OBVIOUS AT MAXIMUM VOLUME',
  'WHAT BILLIONAIRES AND PUNDITS REFUSE TO ADMIT OUT LOUD',
  'OUR COMPLETELY MODEST FIX FOR MODERN CIVILIZATION',
  'WHEN HOT TAKES COLLIDE WITH BASIC ARITHMETIC',
  'WALL STREET DEPLOYS EMERGENCY CHART GYMNASTICS',
  'WHY ECONOMISTS THINK YOU ARE BUYING EGGS INCORRECTLY',
  'CORPORATE EXECUTIVES CELEBRATE "STREAMLINED HUMAN BANDWIDTH"',
  'WHAT THIS MEANS FOR YOUR 401(K) AND YOUR BLOOD PRESSURE',
  'CREATIVE ACCOUNTING ENTERS ITS AVANT-GARDE ERA',
  'SMILES FOR THE CAMERAS, KNIVES FOR THE BUFFET LINE',
  'DECODING DIPLOMATIC SPEAK FOR NORMAL HUMANS',
  'HOW FOREIGN CAPITALS ARE QUIETLY UPDATING BACKUP PLANS',
  'THE NEXT NON-BINDING COASTAL SUMMIT IS ALREADY BOOKED',
  'HIGH-STAKES PROTOCOL AND PASSIVE-AGGRESSIVE SEATING CHARTS',
  'GLOBAL SPIN DOCTORS EARN THEIR OVERTIME',
  'WHAT WAS ACTUALLY SAID AFTER THE MICROPHONES CLICKED OFF',
  'OUR TOTALLY FAIR AND UNBIASED ROAST OF RIVAL MEDIA',
  'HOW CABLE NEWS TURNED ONE MEMO INTO 18 HOURS OF SHOUTING',
  'THE RATINGS CHART NOBODY IN STUDIO 4B WANTS TO SHOW',
  'OFFICIAL VERDICT: FOUR OUT OF FOUR DEEP EYE-ROLLS',
  'BILLABLE HOURS SURGE AS PUNDITS DISCOVER NEW ADJECTIVES',
  'BREAKING NEWS GRAPHICS REACH DANGEROUS LEVELS OF RED',
  'REALITY ONCE AGAIN REFUSES TO STAY IN ITS LANE',
  'HOW SILICON VALLEY TURNED COMMON SENSE INTO A SUBSCRIPTION',
  'OVERNIGHT EDITORS REACH FOR THE EMERGENCY ESPRESSO',
  'MOTHER NATURE IGNORES STRONGLY WORDED PRESS RELEASE',
  'METEOROLOGISTS VS. GUYS IN SHORTS SAYING "IT IS FINE"',
  'YOUR COMPLETELY RELIABLE FORECAST FOR THE NEXT 14 MINUTES'
];

export const UNIQUE_QUOTES = [
  '"Frankly, if you ignore the facts, the timeline, and basic cause-and-effect, this is easily the finest hour in American governance since indoor plumbing."',
  '"We did not drop the ball—we courageously introduced the ball to the floor so voters can admire our bold partnership with gravity."',
  '"Our committee takes this crisis so seriously that we already drafted a fiercely worded post and booked three Sunday talk shows before lunch."',
  '"Critics love to nitpick boring details like reality, budgets, and consequences, which only proves how terribly low-energy they are."',
  '"Nobody could have predicted this completely predictable outcome—except the twelve people who sent us warning memos we marked unread."',
  '"We welcome full transparency, provided every question is submitted in writing, notarized, and answered sometime in 2034."',
  '"Yes, the wheels came off the bus, but look how impressively fast the axle is still spinning!"',
  '"Why fix an actual problem when you can publish a 1,200-word column scolding everyone under 40 and collect a speaking fee?"',
  '"We polled our own editorial board and achieved 100% unanimous consensus—mostly because we locked the door before dissenters arrived."',
  '"If Western civilization unravels by Friday, at least we will have a viral 45-second clip proving we called it first."',
  '"People keep asking for nuance, which is just a fancy French word used by folks who hate bold exclamation points."',
  '"Nothing brings Americans together quite like universally agreeing that whoever is in charge right now should be fired immediately."',
  '"Sure, your groceries doubled and your rent spiked, but have you seen how radiant our quarterly shareholder deck looks?"',
  '"We are not laying people off—we are generously liberating staff from the suffocating monotony of biweekly direct deposits."',
  '"If consumers would simply stop splurging on luxuries like milk, heat, and dental checkups, our inflation chart would be flawless."',
  '"The market is not panicking; it is merely performing an aggressive downward cardio routine to stay nimble."',
  '"Technically, you are wealthier than ever if you measure net worth exclusively in corporate gratitude and pizza-party coupons."',
  '"In diplomacy, \'a frank exchange of views\' means two leaders spent forty minutes arguing over who gets the shinier podium."',
  '"We resolved zero disputes today, which thankfully justifies flying 400 delegates to a five-star resort again next spring."',
  '"Every foreign counterpart assured us relations are rock solid, right before quietly ordering three backup supply chains."',
  '"Our joint statement contains 1,800 words and zero enforceable verbs—a true monument to modern statecraft."',
  '"Nothing says lasting peace like smiling warmly for photographers while your trade ministers sharpen tariffs in the hallway."',
  '"We agreed in principle to form a committee that will explore whether an exploratory framework might be worth exploring."',
  '"The summit buffet ran out of shrimp at 1:15 PM, triggering the only genuine bipartisan urgency of the entire afternoon."',
  '"Whenever ratings dip two points, our proven journalistic fix is a louder swoosh sound effect and six tiny shouting boxes."',
  '"An unnamed source familiar with the matter confirmed off the record that literally nobody involved is familiar with the matter."',
  '"Why issue a correction when you can launch a twelve-part prestige podcast examining why viewers misunderstood your genius?"',
  '"We have no new facts since 9 AM, so let us bring in four former officials to speculate wildly at top volume."',
  '"Our legal panel has read three paragraphs of the filing and is already 100% certain this changes everything forever."',
  '"If a press release drops and nobody overlays dramatic cello music on top of it, did journalism even occur?"',
  '"Our comedy writers no longer invent premises—we just open the wire, stare silently at the ceiling, and add italics."',
  '"Somewhere in Palo Alto, a founder is already pitching a venture round to fix this mess using a worse chatbot and a monthly fee."',
  '"At 2:14 AM, all distinctions between official policy and fever-dream group texts officially dissolve."',
  '"Sure, the barometer is screaming and patio chairs are airborne, but spiritually the vibes remain partly sunny."',
  '"Federal spokespeople assured residents that ignoring the radar is a bold, cost-saving alternative to buying an umbrella."',
  '"Local meteorologists have upgraded a brisk afternoon breeze to \'Sky-Titan Omega\' to justify three extra commercial breaks."'
];

export const UNIQUE_DESC_TAGS = [
  '—a detail spokespeople swiftly rebranded as "bold, dynamic momentum."',
  '—which communications aides immediately reframed as "an inspiring stress test."',
  '—prompting senior advisors to insist everything is unfolding "right on schedule."',
  '—a revelation officials greeted with practiced smiles and zero eye contact.',
  '—triggering an emergency shipment of glossy talking-point binders across town.',
  '—leaving spin doctors scrambling to locate the nearest silver lining.',
  '—which insiders hailed as "proof that our process is delightfully unpredictable."',
  '—a twist nobody in leadership wanted mentioned before the evening news.',
  '—sparking an instant race to blame the previous calendar year.',
  '—an inconvenience PR teams immediately labeled "constructive friction."',
  '—causing three separate press secretaries to suddenly lose cell reception.',
  '—which lobbyists celebrated as "a lucrative new consulting opportunity."',
  '—prompting Wall Street analysts to squint heroically at their spreadsheets.',
  '—a development executives described as "temporary turbulence on the road to synergy."',
  '—sending corporate lawyers lunging for the nearest redaction marker.',
  '—which leadership brushed off as "mere background noise from the math department."',
  '—turning an ordinary news briefing into an Olympic-level gymnastics routine.',
  '—giving diplomats yet another excuse to draft a vague four-page communique.',
  '—prompting foreign ministries to issue polite nods and frantic side-texts.',
  '—a detail interpreters delicately softened by roughly eighty percent.',
  '—forcing summit planners to rearrange the seating chart twice before dinner.',
  '—sparking fresh calls for an urgent, strictly non-binding luncheon.',
  '—which trade officials called "spirited negotiation," despite the flying folders.',
  '—leaving international observers reaching for their strongest espresso.',
  '—handing cable news producers enough red-banner fuel to last until Tuesday.',
  '—which media executives greeted with the solemn glee of a ratings spike.',
  '—prompting rival newsrooms to dust off their most dramatic orchestral stingers.',
  '—sending courtroom commentators sprinting toward the nearest makeup chair.',
  '—an update that instantly birthed fourteen breathless newsletter alerts.',
  '—which fact-checkers rated "impressively brazen, even for this quarter."',
  '—making satire editors seriously consider switching careers to artisanal woodworking.',
  '—inspiring Silicon Valley founders to pitch an AI wrapper around it within minutes.',
  '—confirming once again that 2026 refuses to run a single normal news cycle.',
  '—which local officials countered by bravely refusing to look out the window.',
  '—prompting TV forecasters to unzip their most urgent neon windbreakers.',
  '—a forecast residents promptly ignored while wearing flip-flops anyway.'
];

export const UNIQUE_EXCERPTS = [
  (src, topic) => `After ${src} reported that ${topic}, officials rolled out a daring PR strategy: insisting it is a triumph if you squint hard enough and skip the facts.`,
  (src, topic) => `Responding to fresh ${src} reporting that ${topic}, Washington and corporate PR teams immediately sprang into action—not to fix anything, obviously, but to fight over credit.`,
  (src, topic) => `With ${src} revealing that ${topic}, experts confirmed the episode has crossed the rare threshold where satire writers can simply copy the wire and clock out early.`,
  (src, topic) => `Minutes after ${src} broke word that ${topic}, senior aides heroically deployed three unlabeled bar charts and a stern reminder not to believe your own eyes.`,
  (src, topic) => `Following ${src} reports that ${topic}, leadership assured skeptical Americans that the mess is actually "phase two of an extraordinary success story."`,
  (src, topic) => `As ${src} detailed how ${topic}, insiders spent the morning furiously editing a press release to turn glaring chaos into "proactive recalibration."`,
  (src, topic) => `No sooner had ${src} published word that ${topic} than lawmakers rushed to microphones to express deep shock at the exact outcome they were warned about.`,
  (src, topic) => `In the wake of ${src} reporting that ${topic}, pundits nationwide seized the opportunity to lecture everyone else with 100% confidence and 0% skin in the game.`,
  (src, topic) => `Armed with fresh ${src} details showing ${topic}, columnists and talk-show hosts raced to prove they had totally seen this coming since 2019.`,
  (src, topic) => `Reacting to ${src} coverage of ${topic}, think-tank voices unveiled a courageous solution: write an angry essay and hope somebody else does the actual work.`,
  (src, topic) => `After ${src} highlighted that ${topic}, internet commenters achieved historic unity by agreeing that literally everyone involved except themselves is clueless.`,
  (src, topic) => `Reading ${src} dispatches on ${topic}, observers marveled at how effortlessly modern institutions convert obvious blunders into paid speaking tours.`,
  (src, topic) => `Wall Street shrugged off ${src} reports that ${topic} by inventing a sleek new metric where bad news for regular families counts as thrilling efficiency.`,
  (src, topic) => `Following ${src} news that ${topic}, financial analysts reassured households that your shrinking budget is merely "building character in a dynamic economy."`,
  (src, topic) => `As ${src} reported that ${topic}, corporate executives hopped on an earnings call to praise "resilient margins" while quietly raising fees by twelve percent.`,
  (src, topic) => `Confronted with ${src} figures showing ${topic}, economists gently suggested Americans could solve the whole crunch by skipping coffee and inheriting a yacht.`,
  (src, topic) => `After ${src} flagged that ${topic}, fund managers calmly rotated their screens 180 degrees until the plunging red line looked like a glorious moonshot.`,
  (src, topic) => `World capitals reacted to ${src} reports that ${topic} by issuing warm public statements and booking emergency private flights to discuss what actually happened.`,
  (src, topic) => `Hours after ${src} noted that ${topic}, diplomats declared "historic alignment"—which usually means everybody agreed on the spelling of the hotel name.`,
  (src, topic) => `With ${src} reporting that ${topic}, foreign delegations unleashed a torrent of polite euphemisms engineered to conceal audible groaning.`,
  (src, topic) => `Following ${src} dispatches that ${topic}, summit organizers celebrated a breakthrough pledge to reconvene next season at an even nicer seaside venue.`,
  (src, topic) => `As ${src} tracked how ${topic}, seasoned envoys reminded reporters that in international affairs, smiling through clenched teeth counts as progress.`,
  (src, topic) => `Prompted by ${src} news that ${topic}, global officials unveiled a bold non-binding charter featuring twenty-seven exclamation-free adjectives.`,
  (src, topic) => `Reacting to ${src} coverage that ${topic}, overseas allies offered enthusiastic applause while quietly triple-checking their contingency plans.`,
  (src, topic) => `Cable networks greeted ${src} reports that ${topic} by enlarging the red "BREAKING" graphic until it consumed half the living-room television.`,
  (src, topic) => `After ${src} revealed that ${topic}, rival media outlets scrambled to book six guests who could shout mutually exclusive predictions simultaneously.`,
  (src, topic) => `As ${src} documented how ${topic}, newsroom producers reached for their most solemn piano underscore and their loudest courtroom graphics.`,
  (src, topic) => `Following ${src} reporting that ${topic}, anonymous sources rushed to leak contradictory spin before anybody could finish reading the original memo.`,
  (src, topic) => `With ${src} detailing that ${topic}, prestige newsletters and podcasts raced to turn a blazingly obvious punchline into a 4,000-word mystery.`,
  (src, topic) => `Watching ${src} break the story that ${topic}, media critics marveled at how fast a three-sentence update became fourteen hours of panel shouting.`,
  (src, topic) => `Barely had ${src} reported that ${topic} before exhausted Americans wondered whether 2026 was accidentally scripted by an over-caffeinated intern.`,
  (src, topic) => `After ${src} surfaced word that ${topic}, Silicon Valley founders immediately began brainstorming how to charge $29 a month to disrupt the fallout.`,
  (src, topic) => `Following ${src} confirmation that ${topic}, overnight editors poured a fourth pot of espresso and checked twice to make sure it was not April Fools.`,
  (src, topic) => `Despite ${src} warning that ${topic}, local officials urged residents to maintain championship optimism and simply pretend the sky is behaving.`,
  (src, topic) => `Responding to ${src} coverage that ${topic}, broadcast meteorologists raced outdoors to shout dramatically into the wind for maximum viewer engagement.`,
  (src, topic) => `Even as ${src} reported that ${topic}, stubborn citizens insisted conditions were "actually pretty mild" while chasing their patio furniture down the block.`
];

export const UNIQUE_LEADS = [
  (dl, src, topic, desc) => `${dl} — Proving once again that irony quietly moved to Canada sometime in 2024, officials launched full theatrical damage control today after ${src} reported that ${topic}.${desc} Within nine minutes of phones buzzing nationwide, aides had drafted three contradictory denials and one victory lap just to see which tested better before lunch.`,
  (dl, src, topic, desc) => `${dl} — In a breathtaking exhibition of modern accountability—defined loosely as blaming everyone else in the room while grinning for cameras—insiders raced to spin ${src} reports that ${topic}.${desc} Witnesses say the official line jumped from "totally overblown" to "actually, it was our brilliant idea" in under four minutes.`,
  (dl, src, topic, desc) => `${dl} — Comedy writers nationwide quietly updated their resumes in sheer professional defeat today following ${src} reports that ${topic}.${desc} Refusing to let stubborn reality spoil a perfectly good news cycle, senior spokespeople wheeled out a polished podium, two unlabeled charts, and enough bravado to power a mid-sized suburb.`,
  (dl, src, topic, desc) => `${dl} — Another tranquil, totally ordinary morning in American public life evaporated before the coffee finished dripping after ${src} revealed that ${topic}.${desc} Officials responded with the serene poise of people caught holding an empty cookie jar while insisting the crumbs on their blazer are a bipartisan milestone.`,
  (dl, src, topic, desc) => `${dl} — Somewhere between the first espresso and the second press alert, Washington achieved a new land-speed record for shifting blame after ${src} reported that ${topic}.${desc} Staffers immediately barricaded the briefing room with talking-point binders thick enough to deflect both follow-up questions and basic logic.`,
  (dl, src, topic, desc) => `${dl} — Taxpayers hoping for one dull, uneventful news day were cruelly disappointed once again when ${src} broke word that ${topic}.${desc} Within minutes, spokespeople assured the country that what looks like a five-alarm mess from the outside is actually "extraordinary strategic choreography" from inside the VIP lounge.`,
  (dl, src, topic, desc) => `${dl} — Alarms barely finished chirping on Capitol Hill before lawmakers began warming up their sternest television eyebrows over ${src} reports that ${topic}.${desc} Press aides swiftly confirmed that while nobody plans to solve the issue before recess, the strongly worded press releases will be truly magnificent.`,
  (dl, src, topic, desc) => `${dl} — Unsolicited certainty reached record atmospheric levels today as pundits and power brokers piled onto ${src} coverage showing ${topic}.${desc} Armed with zero firsthand responsibility and unlimited microphones, commentators spent the morning explaining why everybody except themselves had catastrophically misread the room.`,
  (dl, src, topic, desc) => `${dl} — The national debate over common sense suffered another hilarious detour after ${src} published fresh details that ${topic}.${desc} Within half an hour, op-ed pages and podcast studios were overflowing with bold thinkers heroically volunteering other people to make tough sacrifices.`,
  (dl, src, topic, desc) => `${dl} — If confidence alone could balance budgets or fix institutions, America would have entered a golden age before 10 AM following ${src} reports that ${topic}.${desc} Instead, citizens got a masterclass in loudly declaring victory while quietly kicking the actual problem into next fiscal year.`,
  (dl, src, topic, desc) => `${dl} — Across panel shows, newsletters, and glossy conference stages, elite thought leaders sprang into synchronized hand-wringing after ${src} revealed that ${topic}.${desc} Their unanimous prescription? A pricey summit, a bestselling memoir, and absolutely zero disruption to their own afternoon tee times.`,
  (dl, src, topic, desc) => `${dl} — History may remember this week for many things, though probably none more memorable than the heroic straight faces worn by officials responding to ${src} reports that ${topic}.${desc} Even veteran observers paused to applaud the sheer audacity required to call the episode "smooth sailing."`,
  (dl, src, topic, desc) => `${dl} — Financial commentators pulled off an astonishing feat of arithmetic gymnastics today after ${src} reported that ${topic}.${desc} Armed with neon trendlines and soothing baritone voices, analysts explained to bewildered households why feeling poorer is actually a vibrant sign of macroeconomic vigor.`,
  (dl, src, topic, desc) => `${dl} — Trading floors briefly broke a sweat before remembering their golden rule—never let reality ruin a good slide deck—after ${src} broke news that ${topic}.${desc} By mid-morning, strategists had already rebranded the jitters as "a healthy, character-building recalibration."`,
  (dl, src, topic, desc) => `${dl} — Regular families checking their bank apps received a fresh reminder that Wall Street lives on a separate planet after ${src} detailed how ${topic}.${desc} Corporate spokespeople quickly assured workers that tightening belts builds "agility," speaking comfortably from a catered rooftop conference room.`,
  (dl, src, topic, desc) => `${dl} — Economists dusted off their favorite soothing jargon today—trotting out phrases like "transitory," "soft landing," and "broadly resilient"—after ${src} reported that ${topic}.${desc} Translated into plain English for people who actually buy groceries, that roughly means: buckle up and check the coupon aisle.`,
  (dl, src, topic, desc) => `${dl} — Spreadsheet wizards worked overtime to hide the red ink under cheerful pastel gradients after ${src} confirmed that ${topic}.${desc} Executives insisted the fundamentals have never looked sharper, provided you politely ignore the bottom three rows and any number with a minus sign.`,
  (dl, src, topic, desc) => `${dl} — Global diplomacy once again proved itself the fine art of smiling warmly while muttering under your breath after ${src} reported that ${topic}.${desc} Envoys across three continents immediately went to work drafting statements long enough to bore critics into changing the channel.`,
  (dl, src, topic, desc) => `${dl} — Translators earned hazard pay across multiple time zones today as foreign ministries scrambled to spin ${src} dispatches revealing that ${topic}.${desc} Official readouts praised "constructive dialogue," diplomatic shorthand for forty minutes of tense staring over lukewarm mineral water.`,
  (dl, src, topic, desc) => `${dl} — International summits rarely deliver actual solutions, but they remain undefeated at producing dramatic photo ops—a streak kept gloriously alive after ${src} reported that ${topic}.${desc} Delegations promptly celebrated "meaningful momentum" before boarding separate jets in opposite directions.`,
  (dl, src, topic, desc) => `${dl} — Foreign policy insiders poured themselves an extra-strong cup of coffee as word spread via ${src} that ${topic}.${desc} Within twenty minutes, four embassies issued nearly identical statements promising "close coordination," which translates loosely to "everybody panic quietly in private."`,
  (dl, src, topic, desc) => `${dl} — Protocol officers frantically shuffled flags, microphones, and seating charts today in the wake of ${src} reports that ${topic}.${desc} Behind the velvet ropes, senior aides insisted bilateral warmth was at an all-time high, even as trade lawyers quietly pulled all-nighters next door.`,
  (dl, src, topic, desc) => `${dl} — The delicate ballet of world affairs tripped squarely over its own shoelaces before noon after ${src} surfaced reports that ${topic}.${desc} Undeterred, spokespeople hailed the stumble as "an imaginative new dance step" and invited reporters to admire the footwork.`,
  (dl, src, topic, desc) => `${dl} — Overseas capitals responded with trademark restraint—raising one eyebrow precisely three millimeters—after ${src} reported that ${topic}.${desc} Diplomats assured the press that alliances remain unshakable, right before quietly scheduling emergency backup calls with Plan B.`,
  (dl, src, topic, desc) => `${dl} — Television control rooms erupted like New Year's Eve in Times Square the instant ${src} reported that ${topic}.${desc} Producers immediately cranked up the dramatic brass theme, tripled the font size on the lower-third banner, and summoned every available pundit within taxi range.`,
  (dl, src, topic, desc) => `${dl} — Media executives struggling to hold viewer attention received an unexpected gift from the heavens when ${src} broke word that ${topic}.${desc} Within twelve minutes, split-screen boxes had multiplied from two to six so nobody could hear anyone else finish a sentence.`,
  (dl, src, topic, desc) => `${dl} — Courtroom analysts and veteran press critics scrambled for airtime like kids chasing an ice-cream truck after ${src} revealed that ${topic}.${desc} Before page two of the report was even loaded, three competing hot takes had already declared it "the defining moment of the decade."`,
  (dl, src, topic, desc) => `${dl} — Newsroom jargon detectors went straight into the red zone today following ${src} reports that ${topic}.${desc} Rival outlets swiftly unleashed their heaviest arsenal of solemn clichés, ensuring readers could wade through 1,500 words without encountering a single blunt laugh.`,
  (dl, src, topic, desc) => `${dl} — Anonymous insiders—who apparently spend 90% of their workday texting journalists while pretending to be in meetings—lit up every inbox after ${src} reported that ${topic}.${desc} Half insisted the fallout would be seismic; the other half swore nobody would remember it by Tuesday.`,
  (dl, src, topic, desc) => `${dl} — Fact-checkers sharpened their red pencils and legal bloggers brewed fresh pots of tea the moment ${src} confirmed that ${topic}.${desc} What followed was an Olympic sprint to see who could sound most solemnly shocked by something everybody saw coming last month.`,
  (dl, src, topic, desc) => `${dl} — Exhausted readers pinched themselves twice just to verify they were awake after ${src} reported that ${topic}.${desc} At this point, the boundary between hard journalism and absurdist theater has thinned to roughly the width of a single CVS receipt.`,
  (dl, src, topic, desc) => `${dl} — Silicon Valley's bottomless confidence collided head-first with earthly reality once again when ${src} broke word that ${topic}.${desc} Tech evangelists barely blinked, assuring skeptics that whatever broke today will be magically perfected in next quarter's premium subscription tier.`,
  (dl, src, topic, desc) => `${dl} — Late-night archivists and bleary-eyed copy editors shook their heads in awe after ${src} published fresh evidence that ${topic}.${desc} Even seasoned veterans of weird news cycles admitted this one deserves its own velvet-roped display case in the Museum of 2026.`,
  (dl, src, topic, desc) => `${dl} — Mother Nature once again rudely declined to read the chamber-of-commerce brochure after ${src} reported that ${topic}.${desc} Local spokespeople bravely countered by urging citizens to focus less on actual atmospheric data and more on "positive indoor mindset."`,
  (dl, src, topic, desc) => `${dl} — Local news vans floored it toward the nearest exposed highway overpass the second ${src} revealed that ${topic}.${desc} Dressed for an Arctic expedition even if conditions barely warrant a hoodie, reporters stood ready to shout dramatically over rattling street signs.`,
  (dl, src, topic, desc) => `${dl} — Forecasting models and stubborn human denial entered another fierce standoff today after ${src} reported that ${topic}.${desc} While experts urged sensible preparation, approximately four million Americans immediately declared they would still wear shorts to run errands.`
];

export const UNIQUE_OFFICIAL_SPIN = [
  (t) => `Briefing reporters under blinding lights, a senior spokesperson who insisted on being identified only as "Someone Extremely Important" waved away questions about "${t}" with an airy flick of the wrist. "Regular folks get way too bogged down in boring technicalities like 'what actually happened,'" the official explained, tapping a fourteen-pound binder filled with 380 blank pages and one glossy headshot.`,
  (t) => `Asked point-blank whether anyone involved had bothered to consider the obvious fallout of "${t}" beforehand, three advisors stared silently for four full seconds before simultaneously saying "synergy." An aide then distributed a flyer titled "10 REASONS THIS IS ACTUALLY GENIUS," though reporters noted items 4 through 10 were just the word "TREMENDOUS" in progressively larger fonts.`,
  (t) => `Internal memos leaked roughly twelve seconds after being stamped STRICTLY CONFIDENTIAL show leadership weighing two bold choices for "${t}": quietly fixing the underlying problem, or holding a ribbon-cutting ceremony with giant brass scissors to change the subject. Insiders say Option One was laughed out of the conference room before the bagels arrived.`,
  (t) => `Standing before a freshly painted backdrop reading MISSION ACCOMPLISHED (PENDING REVIEW), communications aides insisted that "${t}" represents "a bold leap forward in uncharted accountability." When a journalist asked what that sentence actually meant in English, the moderator cheerfully called on a friendly blogger in the back row.`,
  (t) => `Press staff spent two grueling hours rehearsing how to say "no comment" in fourteen inspiring ways regarding "${t}." Their winning phrase—"we are leaning into an iterative dialogue with key stakeholders"—tested 88% higher with focus groups who had no idea what it meant either.`,
  (t) => `A hurriedly assembled fact sheet on "${t}" assured skeptical voters that "early indicators look wildly encouraging once you exclude every metric currently flashing red." Footnote 14 quietly acknowledged that the chart's vertical axis had been removed "to reduce visual clutter and unnecessary citizen anxiety."`,
  (t) => `Senior leadership responded to "${t}" with the classic three-part Beltway maneuver: first insist the story is wildly inaccurate, next claim it was actually a masterstroke all along, and finally express wounded disbelief that reporters are still bringing up something from twenty minutes ago.`,
  (t) => `Speaking exclusively to a friendly podcast recorded inside a wood-paneled bunker, one insider argued that criticism of "${t}" merely proves "how terrified outdated elites are of fearless disruption." The host nodded solemnly for ninety seconds before pivoting smoothly to a promo code for luxury mattresses.`,
  (t) => `Noticeably absent from the official response to "${t}" was any trace of the word "sorry," which communications directors reportedly banned from headquarters in 2021 as "dangerously off-brand." Instead, aides unveiled a commemorative slogan celebrating "unapologetic forward velocity."`,
  (t) => `To project calm mastery over "${t}," executives unveiled a brand-new 42-slide presentation heavy on stock photos of diverse people smiling at glowing laptops. Slide 39 promised "decisive action soon," carefully omitting both the year and the person responsible for doing it.`,
  (t) => `Asked why the official timeline for "${t}" contradicted yesterday's official timeline by roughly 180 degrees, a deputy press chief smiled patiently. "Yesterday's facts served yesterday's narrative," she explained. "Today we have upgraded to premium, next-generation facts."`,
  (t) => `Lawmakers emerging from a closed-door huddle on "${t}" solemnly vowed to "leave no stone unturned," right before hopping into waiting SUVs headed straight for a fundraising steak dinner three blocks away. Staffers confirmed the stone-turning subcommittee will reconvene sometime after the holiday recess.`,
  (t) => `On an urgent morning call with institutional investors, executives dismissed jitters surrounding "${t}" as "short-term headline noise." One chief financial officer went further, congratulating his own team for "maintaining world-class poise while consumers absorb all the actual inconvenience."`,
  (t) => `Attempting to soothe anxious markets after "${t}," spokespeople unveiled a shiny new adjusted index that strips out volatility, costs, customer complaints, and Thursdays. Under the revised formula, leadership proudly declared performance had surged to an all-time historic peak.`,
  (t) => `Boardroom strategists greeted "${t}" with a four-page memo praising "disciplined belt-tightening across non-executive tiers." Translation for regular employees: the break-room espresso machine is gone, while the C-suite retreat in Aspen remains "mission-critical for alignment."`,
  (t) => `Pressed on how "${t}" affects actual working households, a senior economic advisor paused thoughtfully before recommending that families "reframe rising bills as an exciting gamified budgeting challenge." He then checked his watch and excused himself to catch a private charter.`,
  (t) => `Corporate PR teams worked through lunch drafting an empathetic statement about "${t}" that opened with "We hear you" and closed with a link to a 64-page Terms of Service update. Nowhere in between did the document commit to changing a single dollar or policy.`,
  (t) => `Following closed-door consultations on "${t}," foreign envoys stepped onto the marble terrace to read a statement so artfully vague that both rival delegations immediately claimed total victory on social media. Diplomats privately called the wording "pure poetry."`,
  (t) => `Protocol aides assured the traveling press corps that sharp disagreements over "${t}" never spoiled the luncheon atmosphere—mainly because nobody actually ate while furiously texting talking points to their respective capitals under the tablecloth.`,
  (t) => `A joint working group formed to address "${t}" proudly announced its first major deliverable: agreeing on a logo, a hashtag, and a seven-month schedule to decide who should chair the next exploratory roundtable.`,
  (t) => `Asked whether any country had actually promised to change behavior in response to "${t}," an envoy chuckled softly. "In international affairs, binding commitments are terribly gauche," he said. "We prefer aspirational vibes with a generous 30-year grace period."`,
  (t) => `Embassy spokespeople scrambled to clarify that earlier blunt remarks about "${t}" had been "taken wildly out of context"—specifically, the context of hoping nobody had turned on the C-SPAN microphone yet.`,
  (t) => `Summit organizers insisted that the tense standoff over "${t}" only underscored "the vibrant diversity of global perspectives." Behind the curtain, catering staff quietly hid the glass pitchers just in case negotiations got any more vibrant.`,
  (t) => `Foreign ministry briefers unveiled a sleek 12-point roadmap on "${t}" in which points 1 through 11 praised "mutual respect" and point 12 scheduled a follow-up press conference in a noticeably warmer climate.`,
  (t) => `Media bosses reacting to "${t}" immediately sent an all-hands memo reminding anchors to maintain "gravely concerned posture" while keeping the countdown clock spinning in the bottom-right corner through at least four pharmaceutical ad breaks.`,
  (t) => `Pressed on why their network devoted six uninterrupted hours to speculating about "${t}" instead of waiting twenty minutes for actual documents, one producer shrugged. "Facts are great," he said, "but wild speculation keeps viewers from touching the remote."`,
  (t) => `Rival newsrooms quickly published rival "exclusives" about "${t}" citing three unnamed insiders who, upon closer inspection, appeared to be quoting each other's morning newsletters in a closed loop of pure Beltway energy.`,
  (t) => `Legal teams connected to "${t}" issued competing statements declaring the other side's position "frivolous, reckless, and an affront to civilization," right before billing $1,400 an hour for proofreading the adjectives.`,
  (t) => `Inside Studio 4B, graphics designers raced against the clock to build a 3D animated map for "${t}" complete with pulsing red arrows, dramatic lens flares, and zero data points that could not have fit on a sticky note.`,
  (t) => `Asked whether breathless coverage of "${t}" might be slightly inflating the drama, a veteran TV pundit looked genuinely offended. "If we don't treat every Tuesday memo like the moon landing," he demanded, "why did we buy this giant touchscreen?"`,
  (t) => `Spokespeople addressing "${t}" assured stunned citizens that everything happening right now is "100% normal and frankly overdue," delivering the line with the glassy-eyed calm of someone pretending the kitchen toaster is not currently on fire.`,
  (t) => `Tech founders weighing in on "${t}" promptly published a 3,000-word manifesto blaming "legacy mindsets" and promising that an upcoming beta update will solve the entire mess—just as soon as they close a fresh $400 million funding round.`,
  (t) => `Night-shift aides tasked with explaining "${t}" before sunrise settled on a daring strategy: flood the zone with six unrelated announcements by 7 AM so reporters forget what they originally called to ask about.`,
  (t) => `Emergency planners responding to "${t}" distributed a reassuring brochure reminding residents that "inclement conditions are largely a matter of attitude," while quietly booking themselves hotel rooms with backup generators.`,
  (t) => `Meteorological spin doctors tackled "${t}" by swapping alarming radar purples for "soothing lavender tones" and encouraging viewers to regard gusty gales as "complimentary outdoor air circulation."`,
  (t) => `City officials briefing reporters on "${t}" proudly announced that every salt truck and emergency crew was "fully poised in a state of dynamic readiness"—even as footage behind them showed a lone traffic cone cartwheeling down Main Street.`
];

export const UNIQUE_ESCALATIONS = [
  (src, t) => `By midday, the plot around "${t}" had thickened into a full-blown bureaucratic opera. Three separate offices issued conflicting guidance, two agencies blamed an expired PDF form, and one brave middle manager accidentally hit "Reply All" with a message reading simply: "Wait, didn't we warn them about this in October?"`,
  (src, t) => `On Capitol Hill, the reaction to "${t}" immediately hit peak theatrical gear: lawmakers furrowed brows for C-SPAN, hoisted foam-board enlargements of angry social-media posts, and thundered for accountability from the exact bureaus they had quietly starved of funding six months earlier.`,
  (src, t) => `Lobbyists across K Street reacted to "${t}" like surfers spotting a once-in-a-decade swell. Within an hour, four brand-new coalitions with wholesome names like "Americans for Sensible Tomorrow" had incorporated in Delaware and booked every private dining room within a mile of the Capitol.`,
  (src, t) => `Documents obtained by nobody—because everyone was too busy filming vertical selfie videos about "${t}"—reportedly confirm that the core issue could have been resolved in fifteen minutes last spring if anyone had chosen solving problems over winning news cycles.`,
  (src, t) => `Meanwhile, fundraising consultants wasted zero heartbeats turning "${t}" into pure digital gold. Before the ${src} alert had cooled, both sides blasted out ALL-CAPS text messages warning that civilization hangs by a thread unless you chip in $19 before midnight.`,
  (src, t) => `Inside the briefing room, seasoned reporters exchanged tired glances as officials attempted to rebrand "${t}" as an act of visionary foresight. One veteran correspondent quietly tallied 23 uses of the word "historic" in eleven minutes—a new personal best for the press podium.`,
  (src, t) => `Even the usually unflappable career civil servants tasked with cleaning up after "${t}" were spotted muttering into their lanyards near the elevator banks. "Every time leadership announces a 'streamlined breakthrough,'" whispered one staffer, "we know we're canceling our weekend plans."`,
  (src, t) => `Predictably, the op-ed ecosystem transformed "${t}" into a high-speed tournament of moral superiority. Columnists who live forty miles from the nearest bus stop offered bracing advice for commuters, while billionaire donors gently suggested regular folks simply "embrace resilience."`,
  (src, t) => `Across social feeds, amateur strategists who had never heard of the topic behind "${t}" until 8:42 AM had achieved full self-certified doctorate status by 9:05 AM, firing off twelve-part threads opening with "Let me explain why literally everyone is missing the real story here."`,
  (src, t) => `Think-tank roundtables immediately booked sunlit conference rooms to dissect "${t}" over $18 artisanal sandwiches. After ninety minutes of vigorous nodding, panelists unanimously agreed that ordinary Americans "need to do better," without specifying how or with whose money.`,
  (src, t) => `What makes "${t}" such pure comedic gold is not the original mishap—humans make mistakes every day—but the Olympic-level refusal of powerful people to utter the six humbling words: "We messed up, let's fix it." Instead, America gets another round of glossy slogans.`,
  (src, t) => `By early afternoon, three competing podcasts had already recorded emergency bonus episodes dissecting "${t}" for two hours apiece, featuring hosts solemnly agreeing with each other that society's biggest problem is too many people talking without saying anything.`,
  (src, t) => `Over on Wall Street, analysts responded to "${t}" with their trademark blend of serene optimism and total detachment from grocery receipts. One research note actually praised the squeeze on consumers as "proof of remarkable household elasticity," which is finance-speak for "they have no choice but to pay."`,
  (src, t) => `Silicon Valley and corporate CFOs wasted zero seconds squeezing buzzwords out of "${t}." Within two hours, three quarterly investor decks had been updated to mention "AI-enabled headwind mitigation," even though nobody in the building could explain what the phrase meant.`,
  (src, t) => `Small business owners watching the corporate spin around "${t}" could only laugh—mostly to keep from crying over their supplier invoices. While boardrooms celebrated "proactive margin optimization," Main Street shops were stuck explaining to customers why everything costs three dollars more.`,
  (src, t) => `Monetary watchers glued to the ticker noted that "${t}" sent bond yields wobbling like a grocery cart with one bad wheel. Central bank spokespeople responded by clearing their throats loudly and hinting they remain "data-dependent," meaning they are waiting to see what happens next just like the rest of us.`,
  (src, t) => `Human-resources departments nationwide immediately translated "${t}" into cheerful corporate speak, sending staff an uplifting newsletter about "doing more with less" accompanied by a link to a free five-minute breathing app instead of a cost-of-living raise.`,
  (src, t) => `In diplomatic corridors from Brussels to Tokyo, officials read the ${src} report on "${t}" and immediately activated Protocol 4: express warm public admiration for American partnership while quietly checking how quickly alternative trade lanes can be rerouted.`,
  (src, t) => `Seasoned envoys noted that the real drama surrounding "${t}" played out not on the plenary stage, but beside the espresso station, where two deputy ministers reportedly engaged in a blistering 12-minute duel of exaggerated politeness and passive-aggressive compliments.`,
  (src, t) => `International observers marvelled at how quickly "${t}" produced a 22-page draft communique brimming with bold verbs like "reaffirms," "encourages," and "notes with interest"—diplomatic code for "absolutely nobody is signing a check today."`,
  (src, t) => `Trade negotiators tracking "${t}" barely looked up from their laptops, already busy gaming out tariff retaliations on everything from luxury cheese to semiconductors. "Nothing says global harmony," sighed one delegate, "like weaponizing customs paperwork before dessert."`,
  (src, t) => `Behind closed doors, foreign delegations compared notes on "${t}" with the weary camaraderie of coworkers trapped in a four-hour Zoom call that definitely could have been a two-line email. Still, everyone dutifully lined up for the family photo and smiled on cue.`,
  (src, t) => `Geopolitical consultants—an industry that thrives whenever nobody agrees on anything—celebrated "${t}" by hiking their briefing rates 15% and rolling out freshly color-coded maps covered in ominous dotted arrows.`,
  (src, t) => `By tea time, three European ministries and two Pacific trade bureaus had released carefully calibrated statements on "${t}" that managed to sound simultaneously supportive, alarmed, and completely noncommittal—an acknowledged black belt in foreign-service prose.`,
  (src, t) => `Cable news producers treated "${t}" like an unexpected snow day in ratings season, scrapping two planned policy segments so six pundits could shout over one another inside postage-stamp boxes while a scrolling ticker recycled the same 14 words in all caps.`,
  (src, t) => `Courtroom commentators and legal influencers quickly flooded every feed over "${t}," confidently forecasting five mutually exclusive verdicts while legal clerks back at the courthouse quietly ordered another pallet of printer toner and billed 11 hours just to sigh.`,
  (src, t) => `In rival newsrooms, editors agonized for forty minutes over whether to describe "${t}" as "troubling," "unprecedented," or "sparking debate"—ultimately settling on the boldest phrase in establishment journalism: "raising fresh questions among observers."`,
  (src, t) => `Online aggregators wasted no time slicing "${t}" into forty-seven clickbait headlines designed to maximize blood pressure before noon, including three separate "Here's Why You Should Be Furious" explainers written by people who only skimmed the first paragraph.`,
  (src, t) => `Media analysts tracking audience trust noticed an awkward wrinkle in the coverage of "${t}": the louder the split-screen panelists yelled about "historic stakes," the faster viewers reached for the mute button to watch videos of golden retrievers instead.`,
  (src, t) => `Newsletter moguls and prestige-podcast executives immediately spotted franchise potential in "${t}," racing to register domain names and pitch limited-series audio dramas complete with brooding synth chords and dramatic pauses every four words.`,
  (src, t) => `Meanwhile, Silicon Valley's sharpest minds responded to "${t}" with their classic two-step: first insist the problem is actually a thrilling feature, then announce an AI agent trained on Reddit comments that will allegedly fix everything by Q4.`,
  (src, t) => `Tech bros on group chats wasted zero minutes dissecting "${t}" through the lens of "first-principles disruption," with one startup founder earnestly proposing a $49/month wearable wristband that buzzes gently every time institutional absurdity spikes.`,
  (src, t) => `Historians archiving the weirdness of "${t}" quietly opened a brand-new binder labeled "2026: Seriously, Again?" and wondered how future college sophomores will ever believe this stuff was not fabricated by an overly caffeinated novelist.`,
  (src, t) => `Across weather bureaus and local stations, "${t}" sparked the annual showdown between calm atmospheric physicists and TV producers desperate to slap a mythic superhero name onto an ordinary front so viewers stay tuned past the 6:15 commercial break.`,
  (src, t) => `Hardware stores reported the classic pre-event rush triggered by "${t}": bread and milk vanished in twelve minutes flat, while sensible flashlights and batteries sat untouched beside a mountain of impulse-bought barbecue snacks.`,
  (src, t) => `Municipal spokespeople insisted the city was "100% prepared" for "${t}" right up until the exact minute conditions arrived, at which point they pivoted seamlessly to blaming "unforeseen atmospheric stubbornness" and urging commuters to stay flexible.`
];

export const UNIQUE_EXPERTS = [
  (t) => `To decode the spectacle, cable networks summoned Dr. Barnaby Fudge of the Center for Extremely Confident Predictions, who has missed every major forecast since 2009 yet stays booked through spring. "What amateurs miss about '${t}' is that nobody needs a plan when you have a glossy slide deck and a firm handshake," Fudge declared, pointing at a graph with zero labeled axes.`,
  (t) => `Veteran strategist Col. Winston Podium—who bills $950 an hour to tell executives to "pivot forward"—called "${t}" a triumph of pure optics. "Years ago, officials might have blushed over this," Podium chuckled. "Today? Act offended anyone noticed, blame the previous guy, and watch fundraising surge by 4 PM."`,
  (t) => `Economist and buzzword translator Prof. Evelyn Marbles offered a sharper autopsy. "Whenever institutions face '${t},' they run the sacred three-step playbook," Marbles noted. "Step one: deny it. Step two: call it genius. Step three: pay consultants $18 million to confirm what everyone on Reddit figured out for free."`,
  (t) => `"From a strictly academic standpoint, we are witnessing museum-grade shamelessness," observed Dr. Sheila Bandwidth of the Institute for Urgent Subcommittees. "Listen to how everyone expresses 'deep concern' over '${t}'—which in Washington translates directly to: please keep my name off the subpoena while I book Sunday TV."`,
  (t) => `Senior Fellow Lester Spinelli of the Heritage of Saying Nothing Foundation praised the rollout as "masterful ambiguity." "Notice how officials discussed '${t}' for twenty-two minutes without accidentally committing to a single verifiable verb," Spinelli marveled. "You cannot teach that kind of evasiveness in grad school."`,
  (t) => `Communications historian Dr. Margo Podiums compared the spin around "${t}" to classic Vaudeville. "Normally when a magician drops the rabbit, the crowd laughs," she said. "Here, the magician insists the rabbit is flying, blames the lighting crew, and charges extra for the encore."`,
  (t) => `Former deputy undersecretary Halbert Shrug—now a paid contributor who nods solemnly on three networks—urged patience. "Look, '${t}' sounds messy to civilians," Shrug told viewers, "but once you spend thirty years in Washington, you realize dysfunction is actually our most reliable bipartisan export."`,
  (t) => `Cultural critic Prof. Alistair Snark of the Academy for Exhausted Observers summed up "${t}" in one breath: "We have built a civilization capable of landing rovers on Mars, yet utterly helpless against three guys in tailored suits insisting up is down."`,
  (t) => `Sociologist Dr. Brenda EyeRoll noted that "${t}" exposes a widening gap between institutional rhetoric and lived reality. "Leadership thinks a catchy hashtag solves structural headaches," she said. "Meanwhile, regular folks just want things to work without requiring a press conference."`,
  (t) => `Behavioral economist Dr. Victor Hindsight—who is undefeated at predicting events forty-eight hours after they happen—told reporters he had flagged "${t}" in an unpublished footnote back in 2018. "People never listen until the smoke alarm goes off," he sighed, adjusting his pocket square.`,
  (t) => `Media theorist Prof. Clarissa Loudvoice explained why "${t}" immediately hijacked every conversation. "Modern discourse rewards volume, not accuracy," she remarked. "Whoever invents the catchiest outrage slogan by 11 AM wins the day, even if they never read past the headline."`,
  (t) => `Public-policy scholar Dr. Owen Paperwork warned that "${t}" will almost certainly trigger Washington's favorite reflex: forming a blue-ribbon commission. "Give it six months and $14 million," he predicted, "and they will bravely conclude that 'better communication is needed.'"`,
  (t) => `Wall Street strategist Chet Dividend of Bullish Forever Capital urged investors not to overthink "${t}." "Sure, consumers look stressed," Dividend admitted on air, "but stress drives coffee sales, antacid revenue, and streaming subscriptions—frankly, it is a diversified growth opportunity!"`,
  (t) => `Chief market whisperer Fiona Yieldcurve called the reaction to "${t}" "a textbook victory for creative benchmarking." "Whenever the actual numbers disappoint," she explained brightly, "simply switch to a three-year rolling average adjusted for seasonal vibes and pop the champagne."`,
  (t) => `Labor economist Dr. Arthur Overtime translated the corporate language surrounding "${t}" for regular viewers. "When executives mention 'right-sizing human capital,' check your badge access," he advised dryly. "When they say 'we're a family,' definitely update your resume."`,
  (t) => `Retail analyst Penny Marginson pointed out the comic irony buried inside "${t}." "Economists keep lecturing Americans for feeling gloomy about prices," she said, "right before expensing a $24 airport sandwich on their corporate card."`,
  (t) => `Macro-strategist Gordon Spreadsheet of the Institute for Selective Averages argued that "${t}" looks phenomenal on paper—literally, only on paper. "As long as you never visit a supermarket or pay an electric bill," he joked, "the macroeconomic narrative remains spotless."`,
  (t) => `Former ambassador Jean-Luc Protocol decoded the international reaction to "${t}" with practiced amusement. "In diplomacy, the more times a statement uses the word 'historic,' the smaller the odds anyone actually agreed on lunch, let alone policy," he explained.`,
  (t) => `Global affairs fellow Dr. Ingrid Passport noted that foreign leaders handle episodes like "${t}" with quiet choreography. "Smile warmly on the red carpet, praise enduring friendship, and instruct your trade ministry to diversify everything before Monday," she summarized.`,
  (t) => `Geopolitical analyst Samir Borderline chuckled at the rush of non-binding pledges trailing "${t}." "World summits are essentially luxury group chats where everybody taps the thumbs-up emoji and then does whatever they planned anyway," he said.`,
  (t) => `Trade historian Prof. Malcolm Tariff reminded viewers that "${t}" follows a century-old script. "First comes the chest-thumping speech, then the frantic carve-outs for politically connected industries, and finally regular shoppers quietly picking up the tab."`,
  (t) => `International-law lecturer Dr. Nadia Clause pointed out that the official wording around "${t}" was engineered with surgical vagueness. "Every sentence has at least two escape hatches and zero deadlines," she noted admiringly. "Pure bureaucratic origami."`,
  (t) => `Foreign-desk veteran Hector Motorcade observed that "${t}" sparked record demand for polite synonyms. "Nobody in Geneva ever says 'that idea is completely unhinged,'" he laughed. "They say 'we appreciate our colleague's spirited contribution to the dialogue.'"` ,
  (t) => `Security scholar Prof. Diana Briefing remarked that "${t}" proves summits run on two parallel tracks. "Track one is the shiny podium speeches for TV," she said. "Track two is the hallway whispers where everyone asks, 'Wait—are they actually serious about this?'"`,
  (t) => `Broadcast historian Dr. Walter Chyron called the cable-news sprint over "${t}" "a triumph of graphics over journalism." "When you have no fresh reporting for three hours," he explained, "just add a dramatic whoosh sound and let two former spokespeople yell over each other."`,
  (t) => `Legal commentator Prof. Minerva Motion—who once billed four hours just to decide on a font—said "${t}" is pure jet fuel for courtroom TV. "Every retired prosecutor in America just ironed their best blazer to say 'this could go either way' with maximum gravitas," she observed.`,
  (t) => `Polling analyst Dexter MarginError warned viewers against taking instant hot takes on "${t}" too seriously. "Half the experts weighing in haven't even finished reading the wire summary," he quipped. "They're just winging it on pure hairspray and adrenaline."`,
  (t) => `Journalism critic Prof. Nora Bylines roasted rival outlets' coverage of "${t}" as "performative solemnity." "Why call a farce a farce," she asked dryly, "when you can spend 2,000 words agonizing over 'competing institutional perspectives' and stay invited to Georgetown brunch?"`,
  (t) => `Ratings strategist Buzz Nielsen Jr. smiled broadly at the uproar around "${t}." "Outrage keeps eyeballs glued through commercial breaks," he admitted. "Calm, nuanced explanations? Terrible for mattress-ad conversions."`,
  (t) => `Fact-checking scholar Dr. Vera Footnote shook her head at the velocity of spin surrounding "${t}." "A ridiculous talking point circles the globe six times before the actual footnote finishes downloading," she sighed.`,
  (t) => `Tech ethicist Dr. Milo Glitch of the Center for Asking "Did Anyone Test This?" called "${t}" peak modern hubris. "Silicon Valley's motto used to be move fast and break things," he said. "Now it's break things, blame the user, and offer a $19/month patch."`,
  (t) => `Digital-culture researcher Prof. Tessa Doomscroll noted that "${t}" lasted precisely nine minutes before spawning forty-two memes and three questionable crypto coins. "Attention spans in 2026 move faster than the speed of embarrassment," she observed.`,
  (t) => `AI researcher Dr. Kenneth Hallucinate laughed when asked how chatbots summarized "${t}." "Three models confidently invented a fake senator, cited a Supreme Court case from 1842, and wished me a productive Thursday," he reported.`,
  (t) => `Atmospheric scientist Dr. Clara Barometer urged viewers to ignore the theatrical spin around "${t}." "Weather does not care about press releases or strong opinions," she stated flatly. "Put on a coat and stop arguing with physics."`,
  (t) => `Climate-communications researcher Prof. Gus Windchill amused listeners by translating the hype around "${t}." "Whenever a local station invents a scary nickname for a normal front," he noted, "check the sponsorship banner—it's almost always a tire sale."`,
  (t) => `Emergency-management veteran Chief Ray Sandbag offered the lone sensible take on "${t}." "Officials love holding dramatic podium briefings," he muttered, "when ninety percent of the job is just checking the drain grates and telling people not to drive through puddles."`
];

export const UNIQUE_CITIZENS = [
  (topic) => `"I poured my coffee, read about ${topic}, and immediately aged four years before 8:15 AM," groaned Gary Henderson, a 47-year-old logistics coordinator in Columbus, Ohio, who keeps a laminated bingo card of unbelievable headlines on his fridge. "Honestly, I miss when the wildest morning news was a runaway llama."`,
  (topic) => `At a packed diner outside Des Moines, retired teacher Diane Whitaker lowered her mug and peered over her glasses. "I spent thirty years teaching kids how institutions are supposed to work," she said dryly. "Now I just point at headlines about ${topic} and tell them to learn how to grow their own tomatoes."`,
  (topic) => `"I'm not saying we live inside a lazily written sitcom," said Marcus Delgado, waiting for a delayed commuter train outside Boston with a $7 iced coffee. "I'm just saying if a writer pitched '${topic}' in 2012, the network would have escorted them straight to the parking lot."`,
  (topic) => `"Every single week it's a brand-new 'once-in-a-century' circus," sighed Sandra Patel, who runs a neighborhood bakery in Raleigh, North Carolina. "Nobody in Washington seems to care what flour or eggs cost, as long as their press release gets 40,000 likes before noon."`,
  (topic) => `Across kitchen tables and group chats, reaction was less shock than weary applause. "My coworker texted me the link about ${topic} and I genuinely couldn't tell if it was real news or parody," admitted Trevor Vance, a graphic designer in Austin. "Turns out those are basically the same website now."`,
  (topic) => `"I don't even get mad anymore—I just admire the craftsmanship of the excuses," chuckled Kevin O'Malley, an airport gate agent in Denver. "When I delay a flight two hours, people yell at me. When politicians pull something like this, they call it 'momentum' and sign a book deal."`,
  (topic) => `Standing in a grocery line in Milwaukee, nurse practitioner Tanya Brooks shook her head at the news ticker on her phone. "If I explained a mistake at the hospital the way officials just explained ${topic}, security would walk me out before I finished my sentence," she said.`,
  (topic) => `"My blood pressure doctor explicitly forbade me from reading political spin before lunch," joked Ray Castellano, a retired machinist in Pittsburgh. "I peeked at ${topic} anyway, and now my smartwatch is asking if I'm sprinting up a flight of stairs."`,
  (topic) => `Over in Omaha, high-school coach Darryl Jenkins offered a blunt halftime assessment. "In football, when you fumble on the two-yard line, you don't hold a press conference claiming you invented a visionary new offensive scheme," Jenkins laughed. "Washington could use a film session."`,
  (topic) => `"Honestly, I'm rooting for the interns who have to type these press releases with a straight face," laughed Priya Nair, a software engineer in Seattle. "Reading about ${topic} made me realize comedy writers are seriously underpaid compared to government PR."`,
  (topic) => `At a barbershop in Atlanta, owner Curtis Bell paused mid-clipper to glance at the muted TV. "Same show, different Tuesday," Bell remarked. "Everybody yelling in expensive suits, nobody fixing a pothole, and somehow we're supposed to be impressed."`,
  (topic) => `"I tried explaining ${topic} to my twelve-year-old at breakfast," said Heather Kowalski, a paralegal in Minneapolis. "She stared at me for five seconds and asked if adults are actually in charge of anything. I honestly didn't have a great comeback."`,
  (topic) => `Pumping gas outside Phoenix, delivery driver Carlos Mendez snorted at experts calling the economy "vibe-challenged." "My wallet doesn't have bad vibes," Mendez said. "My wallet has receipts. Tell Wall Street to come buy groceries for a family of four sometime."`,
  (topic) => `"Every time some billionaire goes on TV to explain why rising costs are 'healthy adjustment,' an angel loses its 401(k)," muttered Brenda Sato, an accountant in Portland, Oregon, staring at her lunch menu with grim amusement.`,
  (topic) => `Inside a hardware store in Nashville, contractor Pete Gallagher summed up the national mood in ten words. "They break it, they spin it, we pay for it," Gallagher said, tossing a box of nails onto the counter. "Been that way since I had hair."`,
  (topic) => `"I love how Wall Street acts shocked every time regular people run out of money to spend," laughed Denise Washington, a dental hygienist in Charlotte. "Maybe if CEOs tried paying rent on a normal paycheck for one month, their spreadsheets would make a lot more sense."`,
  (topic) => `Waiting at a car wash in Tampa, small-business owner Samira Haddad rolled her eyes at the latest corporate jargon. "Whenever a giant company says 'we're optimizing efficiency,' you just know customer service is about to become an endless robot phone tree," she predicted.`,
  (topic) => `"Diplomats really do speak another language," chuckled Owen Gallagher, a retired history teacher in Providence, Rhode Island. "When I read 'constructive talks' about ${topic}, I immediately picture two leaders glaring across a fruit platter."`,
  (topic) => `At a coffee shop in San Diego, Navy veteran Andre Miller shook his head smiling. "You fly fifty planes full of advisors halfway around the world just to issue a statement promising to talk again next year," he said. "Honestly, sounds like a great gig if you can get it."`,
  (topic) => `"My cousins overseas texted me asking what on earth is going on after seeing ${topic}," laughed Elena Popescu, a florist in Chicago. "I told them not to worry—we have no idea either, we're just watching the season finale unfold live."`,
  (topic) => `Sitting at a diner counter in Cincinnati, trucker Dale Zimmerman took one look at the international headlines and went back to his pancakes. "World leaders argue, stock charts wiggle, and somehow my diesel still costs too much," he shrugged.`,
  (topic) => `"At least foreign summits give interpreters job security," joked Mei-Ling Zhou, a grad student in Ann Arbor. "Imagine having to politely translate forty minutes of passive-aggressive bragging without cracking up into the headset."`,
  (topic) => `Walking her dog in Arlington, Virginia, federal contractor Rachel Goldman sighed audibly. "Every time a big international kerfuffle like ${topic} hits the wire, my inbox gets 900 'urgent alignment' emails and zero actual answers," she said.`,
  (topic) => `"If my neighbors negotiated fence lines the way world capitals handle ${topic}, we'd be holding a three-day summit at a Marriott just to decide who mows the curb strip," chuckled Tom Lindholm in Madison, Wisconsin.`,
  (topic) => `"I turned on cable news for five minutes to understand ${topic} and left knowing less than when I started," admitted Sharon Alvarez, a librarian in Tucson. "Six people shouting at once isn't journalism—it's Thanksgiving dinner with better lighting."`,
  (topic) => `At a gym in Jersey City, personal trainer Devon Carter pointed up at the row of muted TV screens. "You can tell how slow a news day really is by how big they make the red 'BREAKING' banner," Carter laughed. "Right now it's practically covering the anchors' chins."`,
  (topic) => `"My favorite genre of television is retired officials acting deeply horrified by the exact chaos they helped invent ten years ago," smirked Hannah Meyer, an architect in St. Louis, scrolling past clips about ${topic}.`,
  (topic) => `Sitting in a waiting room in Orlando, retiree Frank DiMarco reached for the remote. "If I wanted to watch grown adults interrupt each other for an hour without answering a single question, I'd just go to my condo board meeting," he grumbled.`,
  (topic) => `"Every single headline now says 'BOMBSHELL' or 'SHOCKING,'" noted Caleb Foster, a barista in Salt Lake City. "Buddy, if everything is a bombshell before 9 AM, maybe just call it 'mildly annoying Tuesday update' and let us breathe."`,
  (topic) => `"I don't even click rival hot-take threads anymore," laughed Naomi Jenkins, a graphic illustrator in Brooklyn. "You already know it's 1,400 words of hand-wringing that ends with 'only time will tell.' Save me the scroll!"`,
  (topic) => `Over in San Jose, QA tester Arjun Mehta laughed at the tech-world reaction to ${topic}. "If our team shipped a product this buggy, we'd pull an all-nighter fixing it," he said. "Billionaire founders just call it 'disruptive' and raise another half-billion."`,
  (topic) => `"Honestly, I'm half-convinced a chatbot is writing half of 2026's news cycle," joked Megan O'Connor, a bookstore manager in Burlington, Vermont. "Nothing else explains how we keep getting plot twists this ridiculous before lunchtime."`,
  (topic) => `"I showed my dad the story about ${topic} and he just quietly folded his glasses and went out to mow the lawn," laughed Jordan Price in Kansas City. "Sometimes yard work is the only rational response to modern headlines."`,
  (topic) => `Standing outside a bakery in Minneapolis wearing a flannel shirt despite the forecast, resident Erik Sorensen scoffed at the panic over ${topic}. "Look, unless the coffee freezes mid-pour, I don't need a dramatic TV special naming the breeze after a Viking god," he insisted.`,
  (topic) => `"Local weather alerts always make it sound like the sky is personally mad at our zip code," laughed Yolanda Reyes in Sacramento. "Meanwhile, the real emergency is every driver immediately forgetting how turn signals work the second a cloud appears."`,
  (topic) => `Grabbing an extra umbrella in Boston, commuter Ben Callahan offered a timeless forecast. "Ignore the press releases, pack layers, and keep your expectations underground," Callahan advised. "Works for the weather and works for Washington."`
];

export const UNIQUE_RIVAL_ROASTS = [
  `Naturally, rival newsrooms tripped over themselves trying to make the farce sound solemn—cueing hushed cello music, sober eyebrow furrows, and cautious phrases like "raises difficult questions." Here at The Tremendous Times, we skip the throat-clearing: our break-room audit confirms the audacity barometer shattered 104% before noon.`,
  `Over on cable news, producers reached for their favorite emergency lever: shrinking actual facts into a tiny box so six shouting panelists could debate whether this counts as a "historic pivot" or an "unprecedented inflection point." Readers here get the blunt translation in five minutes for $0.`,
  `Establishment broadsheets rushed out 2,000-word explainers carefully tiptoeing around the obvious punchline so nobody gets uninvited from Georgetown cocktail parties. Free from that burden, our investigative desk verified with 104% certainty that nobody involved will learn a single lesson before next quarter.`,
  `Predictably, prestige podcasts and Beltway newsletters are already racing to launch six-part deep dives agonizing over "what this really means for our norms." Save your battery life: somebody powerful improvised in public, doubled down with a straight face, and expects applause for the excuses.`,
  `While legacy outlets bravely deployed anonymous sources to confirm that other anonymous sources are "privately uneasy," The Tremendous Times prefers radical honesty: the whole episode looks like a group project started at 11:52 PM before a midnight deadline.`,
  `Rival morning shows dedicated forty-five minutes to dissecting body language, tie colors, and eyebrow angles—anything to avoid stating the blatantly obvious truth that the emperor's latest talking points are completely see-through.`,
  `Across competing op-ed pages, columnists solemnly warned that the situation is "deeply complex and resists easy labels." Actually, it resists easy labels only if you are paid by the word to stretch a two-sentence roast into a Sunday magazine cover.`,
  `Network anchors spent the afternoon tossing to correspondents standing dramatically outside empty marble buildings just to report that "officials inside are still assessing next steps"—journalism's most expensive way of saying nobody returned their calls.`,
  `Meanwhile, glossy Washington insider newsletters celebrated the chaos with breathless bullet points like "SCOOP: Aides are buzzing!" Translation: three junior staffers stood near a coffee machine whispering "uh-oh" for forty seconds.`,
  `Compounding the comedy, three rival fact-checking desks tied themselves into pretzels trying to rate an absurd spin line as "Mostly Missing Context" rather than just printing a giant cartoon horn sound effect and calling it a day.`,
  `Talk-radio hosts and partisan streamers immediately split into opposing cheering sections, proving once again that no blunder is too glaring to find at least four microphones eager to declare it 4D chess.`,
  `Business television responded with its signature calm—flashing giant red arrows, pulsing siren graphics, and an urgent countdown timer to a routine afternoon statement that moved absolutely nothing except viewer blood pressure.`,
  `Financial magazines quickly commissioned 3,500-word profiles framing the corporate fumble as "a daring lesson in founder resilience," complete with black-and-white portraits of executives staring thoughtfully out glass skyscraper windows.`,
  `Meanwhile, rival market blogs published two contradictory headlines twenty minutes apart—first explaining why the news doomed the economy, then explaining why the exact same news sparked a thrilling buying opportunity.`,
  `Trade-press commentators spent all morning praising "nuanced macroeconomic signaling" while ordinary readers simply stared at their checkout receipts wondering when nuance became $8 a carton.`,
  `Wall Street newsletters dutifully recycled corporate press releases word for word, adding only the brave journalistic caveat "some analysts caution"—which is roughly equivalent to whispering "watch out" after the piano already landed.`,
  `Economic roundtables on Sunday television somehow managed to assemble five multimillionaires to debate whether working families are merely imagining higher bills—an impressive triumph of studio soundproofing.`,
  `Foreign-policy journals immediately rolled out stately essays packed with French phrases and Cold War metaphors, turning what was essentially an awkward diplomatic spat over seating and ego into a grand civilizational chess match.`,
  `International cable channels broadcast live shots of motorcades driving slowly through rain for forty uninterrupted minutes while anchors speculated breathlessly about whether a slightly brisk handshake signaled a tectonic geopolitical shift.`,
  `Over at the diplomatic press pool, correspondents furiously transcribed ninety-second platitudes about "shared horizons" and "enduring dialogue," heroically pretending anyone outside three embassies plans to read past paragraph one.`,
  `Global think-tank digests wasted no time churning out 80-page PDF reports on the episode—documents scientifically proven to be skimmed exclusively by the people who wrote them and two exhausted interns.`,
  `Rival foreign bureaus dutifully quoted "senior European officials" who insisted everything was "under careful review," diplomatic slang for hiding under the desk until next week's summit agenda takes over.`,
  `Prestige international magazines framed the squabble as a "delicate inflection in multilateral architecture," whereas here at The Tremendous Times we just call it what it is: expensive grown-ups refusing to share the microphone.`,
  `Overnight wire services refreshed the headline six times just to swap "faces backlash" for "draws scrutiny," demonstrating the thrilling velocity of modern copy-editing.`,
  `Industry media-watchdogs immediately launched a panel to critique how other panels were covering the story—achieving a rare fourth-level meta-loop where zero actual reporting remained visible to the naked eye.`,
  `Courtroom-drama channels rolled out ominous synth music and courtroom sketches with extra-dramatic shading, treating a procedural scheduling memo like the surprise final witness in a 1990s legal thriller.`,
  `Competing digital tabloids slapped "EXPOSED!" in 96-point yellow impact font atop facts that had already been sitting quietly on a public government webpage since Tuesday afternoon.`,
  `Legacy print editors solemnly declared the episode "a watershed test of institutional guardrails"—a phrase they have now used roughly 412 times since January with diminishing returns.`,
  `Social-media news accounts condensed the entire affair into a 14-second vertical clip featuring frantic hand gestures and zero primary sources, racking up two million views before any editor could blink.`,
  `Rival satire sites reportedly stared at the breaking wire for ten quiet seconds, sighed deeply, and went out for early tacos because reality had once again beaten them to the punchline.`,
  `Silicon Valley tech blogs responded by dutifully repeating founder buzzwords like "paradigm shift" and "agentic future," apparently afraid that asking a follow-up question might forfeit their invitation to next month's launch party.`,
  `Viral-news aggregators immediately spun the weirdness into a 17-slide listicle padded with reaction GIFs, proving there is no absurdity on earth too strange to monetize with banner ads.`,
  `Overnight push notifications lit up millions of lock screens as competing apps raced to be first with an urgent alert announcing that an official statement would be released at an unspecified time later.`,
  `Local broadcast news wasted zero seconds dispatching a reporter in a drenched parka to stand beside a mildly damp curb, bravely confirming live on air that wet conditions remain wet.`,
  `National weather portals immediately rolled out an intimidating crimson map for conditions that amounted to "bring a sweater and allow ten extra minutes for traffic," keeping click-through rates delightfully brisk.`,
  `Competing lifestyle columns promptly chimed in with "7 Chic Ways to Stay Productive During Chaos," effortlessly missing the point while linking to a $180 insulated tumbler.`
];

export const UNIQUE_CLOSERS = [
  (dl) => `By dusk in ${dl}, everyone involved had successfully declared total victory, blamed their rivals for the fallout, and scheduled the next awkward update for Friday at 5:55 PM so nobody notices. Readers seeking real accountability are advised to check back around 2031—or keep laughing right here for our binding price of $0.`,
  (dl) => `As night settled over ${dl}, spokespeople promised "historic transparency" just as soon as reporters stop asking follow-up questions and chase tomorrow's circus. Until then, hydrate responsibly, store your expectations in the basement, and keep refreshing our front page.`,
  (dl) => `Press aides wrapped up the evening in ${dl} by awarding themselves commemorative gold stars and assuring Americans the next phase will be "even smoother and completely immune to scrutiny." At press time, three networks were fighting over who gets to run the countdown clock to the next press release.`,
  (dl) => `With lights flickering off across ${dl}, one truth stood taller than every podium: nobody in charge plans to resign, apologize, or learn anything, though at least four memoirs about the ordeal are already being pitched to publishers.`,
  (dl) => `Late-evening dispatches from ${dl} confirmed the crisis has officially entered its favorite bureaucratic stage—the part where everyone forms a task force, hires outside consultants, and hopes the public gets distracted by a celebrity feud before Monday.`,
  (dl) => `Before leaving the podium in ${dl}, officials reminded citizens that skepticism is "very low-energy" and urged full applause for a job barely started. Our investigative unit will remain on standby with fresh popcorn and a calibrated sarcasm meter.`,
  (dl) => `By closing time in ${dl}, the official verdict was unanimous inside the VIP lounge: flawless execution, zero regrets, and ten out of ten on the talking-point landing. Out here in actual America, folks just shook their heads and poured a refill.`,
  (dl) => `If history looks back on today in ${dl}, it will marvel at how much energy powerful people spent explaining why a glaring mess was secretly brilliant—instead of spending half that effort simply fixing it.`,
  (dl) => `As the dust drifted gently over ${dl}, pundits packed up their microphones, declared their own takes vindicated, and hurried home to draft tomorrow's equally urgent outrage. Meanwhile, regular folks went right back to keeping the actual country running.`,
  (dl) => `In the final accounting from ${dl}, zero minds were changed, zero budgets were balanced, and fourteen brand-new buzzwords entered circulation. All in all, a remarkably productive day by modern standards.`,
  (dl) => `Leaving the studios in ${dl}, commentators agreed on only one point: whatever happens next will definitely require another panel, a louder graphic, and at least three sponsored ad reads before the top of the hour.`,
  (dl) => `Long after the cameras cooled in ${dl}, one question lingered in the crisp evening air: if this counts as "peak institutional competence," we shudder to imagine what an off day looks like.`,
  (dl) => `When the closing bell echoed through ${dl}, spreadsheets had been heroically massaged back into pastel shades, executives felt deeply misunderstood, and regular households were once again left holding the receipt.`,
  (dl) => `Financial insiders wrapping up the session in ${dl} vowed to remain "cautiously constructive"—a phrase that sounds remarkably dignified right up until you notice it means "we're guessing just like everybody else."`,
  (dl) => `As evening fell over ${dl}, corporate PR teams toasted a successful day of calling price hikes "value adjustments" and layoffs "agility." Workers nationwide responded with a synchronized, deeply sarcastic slow clap.`,
  (dl) => `Closing out the ledger in ${dl}, analysts promised calmer seas just ahead, conveniently omitting that they have delivered the exact same speech every Tuesday since the Carter administration.`,
  (dl) => `By dinner hour in ${dl}, the stock tickers had quieted, the spin doctors had clocked out, and the only guaranteed bull market left standing was the booming national supply of creative excuses.`,
  (dl) => `As motorcades rolled smoothly out of ${dl}, foreign delegations waved warmly for the lenses while already texting their capitals to prepare for the exact same argument at next season's resort summit.`,
  (dl) => `In the quiet aftermath across ${dl}, interpreters finally rested their vocal cords, diplomats filed away another beautifully meaningless communique, and global realities continued ignoring the press release altogether.`,
  (dl) => `Before boarding their flights out of ${dl}, envoys hailed the gathering as "an indispensable milestone"—mainly because nobody wanted to admit four days of catered lunches produced zero binding signatures.`,
  (dl) => `Evening cables leaving ${dl} summarized the breakthrough cleanly: everyone agreed the situation is important, everyone agreed somebody else should compromise first, and everyone agreed the pastry table was first-rate.`,
  (dl) => `As flags came down outside the venue in ${dl}, seasoned observers marked their calendars for six months from now, when the exact same leaders will reunite to rediscover the exact same deadlock.`,
  (dl) => `Wrapping up talks in ${dl}, spokespeople beamed with pride over a 19-paragraph statement that successfully avoided offending anyone by carefully avoiding saying anything at all.`,
  (dl) => `Night fell peacefully over ${dl} with alliances declared "ironclad" in public, backup plans quietly triple-checked in private, and global satire desks flush with fresh material through next quarter.`,
  (dl) => `Over at the broadcast hubs in ${dl}, producers dimmed the giant breaking-news wall just long enough to charge the graphics servers for tomorrow morning's inevitable crisis—likely involving a typo or a mildly spicy memo.`,
  (dl) => `As late-night anchors signed off in ${dl}, viewers were solemnly reminded to "stay tuned for continuing coverage," meaning the exact same three facts will be repeated with slightly different lighting at 6 AM.`,
  (dl) => `Closing the studio doors in ${dl}, rival media bosses congratulated themselves on another marathon day of turning two minutes of verifiable news into eleven hours of theatrical speculation.`,
  (dl) => `By midnight in ${dl}, the outrage cycle had already pivoted halfway toward tomorrow's shiny object, leaving behind a trail of deleted hot takes and untouched policy binders.`,
  (dl) => `Back in the legal trenches of ${dl}, motions were filed, clocks kept ticking at $1,200 an hour, and pundits safely predicted that whatever the judge decides next week will definitely be "unprecedented."`,
  (dl) => `With the final edition locking in ${dl}, The Tremendous Times stands proud as America's only broadsheet brave enough to skip the phony solemnity and laugh squarely at the circus—still 100% free and 104% sarcastic.`,
  (dl) => `At press time in ${dl}, reality showed zero signs of slowing down, founders were still pitching subscriptions nobody asked for, and our comedy desk had officially requested overtime espresso.`,
  (dl) => `As servers hummed into the night around ${dl}, tech evangelists promised version 2.0 will fix everything version 1.0 broke—right after they finish raising another round to rebrand the bug as a lifestyle.`,
  (dl) => `Closing out another surreal chapter in ${dl}, archivists sealed today's wire in a time capsule with a sticky note for future historians reading simply: "Yes, we promise this actually happened."`,
  (dl) => `As evening clouds drifted across ${dl}, Mother Nature remained blissfully unimpressed by official talking points, reminding residents that a good umbrella still beats a bold press conference every time.`,
  (dl) => `Packing up tripods in ${dl}, TV weather crews thanked viewers for enduring twelve straight minutes of wind-blown drama and promised to invent an even scarier storm name before the weekend.`,
  (dl) => `By nightfall in ${dl}, the barometers settled, the stubborn guys in shorts finally grabbed sweatshirts, and officials triumphantly claimed credit for the eventual return of daylight tomorrow morning.`
];

export const UNIQUE_FACT_GENERATORS = [
  (src, s) => [
    `0 — Officials caught voluntarily saying "yeah, we probably bungled that."`,
    `14 Minutes — Time between the ${src} report dropping and the first fundraising text blaming rivals.`,
    `104% — Share of Americans who read "${s}" and immediately muttered, "Of course."`
  ],
  (src, s) => [
    `380 — Blank pages inside the ceremonial binder waved at today's press briefing.`,
    `7 — Mutually contradictory denials tested by spin aides before lunch.`,
    `1 — Lone intern quietly updating their resume after reading ${src} on "${s}."`
  ],
  (src, s) => [
    `19 — Lawmakers appointed to a brand-new subcommittee to study why nobody read the last report.`,
    `$18 Million — Consulting fee required to confirm what your neighbor figured out in 30 seconds.`,
    `0.0 Seconds — Time spent fixing the actual problem before booking Sunday TV.`
  ],
  (src, s) => [
    `23 — Uses of the word "historic" during an eleven-minute damage-control briefing.`,
    `4 — Unlabeled bar charts wheeled on stage to make "${s}" look bullish.`,
    `98% — Probability this exact headline gets recycled with a new date next quarter.`
  ],
  (src, s) => [
    `12 Seconds — Survival time of a Washington memo marked "STRICTLY CONFIDENTIAL."`,
    `6 — Competing cable-news boxes shouting simultaneously over the ${src} wire.`,
    `100% — Chance the next awkward update drops Friday at 5:58 PM.`
  ],
  (src, s) => [
    `3 — Times spokespeople used "dynamic recalibration" instead of "oops."`,
    `412 — Press releases drafted since January insisting everything is totally under control.`,
    `$0 — Cost of reading the blunt truth right here instead of paying for a pundit newsletter.`
  ],
  (src, s) => [
    `14 Pounds — Weight of the briefing folder nobody in the conference room actually opened.`,
    `88% — Focus-group approval for phrases that sound inspiring while promising nothing.`,
    `2 — Giant brass scissors ordered for an unrelated ribbon-cutting distraction.`
  ],
  (src, s) => [
    `1,200 Words — Average op-ed length required to scold everyone under 40 without offering a fix.`,
    `0 — Minds changed on the internet by loudly declaring "let me educate you."`,
    `45 Seconds — Ideal viral clip length for bragging you called "${s}" first.`
  ],
  (src, s) => [
    `$950/Hour — Going rate for Beltway strategists to advise executives to "lean into the future."`,
    `100% — Unanimity reached inside editorial boards that locked out dissenting voices.`,
    `3 — Luxury mattress promo codes squeezed into one emergency podcast breakdown.`
  ],
  (src, s) => [
    `17 — Buzzwords packed into a single three-sentence corporate empathy memo.`,
    `5 Minutes — Length of the free breathing app offered instead of a raise.`,
    `104% — Current reading on our scientifically calibrated newsroom eye-roll meter.`
  ],
  (src, s) => [
    `180 Degrees — Angle Wall Street traders rotated their monitors to restore a bull chart.`,
    `0% — Official inflation rate once you bravely exclude groceries, rent, utilities, and oxygen.`,
    `$24 — Price of the airport sandwich expensed by an economist lecturing families on thrift.`
  ],
  (src, s) => [
    `42 Slides — Size of the executive deck promising "decisive action soon (year TBD)."`,
    `12% — Fee hike quietly tucked into page 61 of the updated Terms of Service.`,
    `1 — Break-room espresso machine sacrificed in the name of "agility."`
  ],
  (src, s) => [
    `3 — Quarters in a row analysts described rising costs as "temporary character-building."`,
    `94% — Chance a quarterly earnings call mentions AI even if the company sells paperclips.`,
    `0 — CEOs spotted trading their Aspen retreat for a budget motel.`
  ],
  (src, s) => [
    `$7.50 — Price of the iced coffee clutched by commuters reading "${s}" on a delayed train.`,
    `6 — Pastel gradients used to disguise a bright red downward trendline.`,
    `11 — Synonyms for "layoffs" invented by corporate HR departments this week alone.`
  ],
  (src, s) => [
    `2 — Minutes it took financial blogs to publish two opposite takes on the same ${src} chart.`,
    `5 — Multimillionaires booked on Sunday TV to debate whether eggs are really expensive.`,
    `100% — Accuracy of your grocery receipt compared to macroeconomic "vibes."`
  ],
  (src, s) => [
    `400 — Summit delegates flown to a coastal resort to agree on holding another summit next year.`,
    `1,800 Words — Length of today's diplomatic communique containing zero enforceable verbs.`,
    `1:15 PM — Exact minute the international buffet ran out of shrimp.`
  ],
  (src, s) => [
    `30 Years — Standard diplomatic grace period attached to bold non-binding pledges.`,
    `4 — Embassies that simultaneously texted "Wait, are they serious?" after ${src} broke "${s}."`,
    `80% — Amount interpreters politely softened leaders' hallway muttering.`
  ],
  (src, s) => [
    `27 — Vague adjectives packed into a single joint statement praising "shared horizons."`,
    `2 — Backup supply chains quietly ordered during a warm red-carpet handshake.`,
    `15% — Fee hike announced by geopolitical consultants celebrating fresh uncertainty.`
  ],
  (src, s) => [
    `22 Pages — Draft charter mostly devoted to agreeing on the logo for the next roundtable.`,
    `3 Millimeters — Exact height foreign envoys raised one eyebrow upon hearing "${s}."`,
    `0 — Glass water pitchers left within arm's reach during "frank and candid talks."`
  ],
  (src, s) => [
    `40 Minutes — Duration of live cable footage showing motorcades driving slowly in drizzle.`,
    `12 — Passive-aggressive compliments exchanged beside the summit espresso urn.`,
    `2097 — Target year for full compliance with today's historic non-binding goal.`
  ],
  (src, s) => [
    `90% — Share of a Washington insider's workday spent texting "anonymous leaks" to reporters.`,
    `40% — Size increase applied to the red "BREAKING" graphic every time ratings dip.`,
    `18 Hours — Cable coverage squeezed out of a two-sentence ${src} update.`
  ],
  (src, s) => [
    `$1,400/Hour — Legal billing rate for proofreading synonyms of "frivolous" and "outrageous."`,
    `11 Hours — Courtroom clerk overtime spent sighing audibly at fresh 900-page filings.`,
    `5 — Mutually exclusive verdicts guaranteed with 100% certainty by retired TV prosecutors.`
  ],
  (src, s) => [
    `6 — Tiny split-screen shouting boxes needed to prevent anyone from finishing a thought.`,
    `4 — Pharmaceutical commercials aired between two identical repetitions of "${s}."`,
    `96-Point — Tabloid font size deployed for facts already posted online since Tuesday.`
  ],
  (src, s) => [
    `14 Seconds — Length of viral social video summarizing "${s}" with zero primary sources.`,
    `47 — Clickbait headlines spun off one ${src} dispatch before lunchtime.`,
    `1 — Remote control mute button worn smooth by viewers escaping panel yelling.`
  ],
  (src, s) => [
    `12 Parts — Length of the upcoming prestige podcast agonizing over a single awkward memo.`,
    `3 — Anonymous sources accidentally quoting each other's morning newsletters in a loop.`,
    `0 — Corrections issued when "updating the framing" sounds so much classier.`
  ],
  (src, s) => [
    `2:14 AM — Peak hour when official statements and fever-dream group texts merge into one.`,
    `$49/Month — Subscription price Silicon Valley immediately proposed to "disrupt" "${s}."`,
    `3 — Chatbots that hallucinated a fake 1842 court case when asked to explain today's news.`
  ],
  (src, s) => [
    `$400 Million — Venture round pitched to build an AI wrapper around a basic common-sense fix.`,
    `42 — Memes generated within nine minutes of ${src} publishing "${s}."`,
    `4 Pots — Emergency newsroom espresso consumed checking if this is a prank.`
  ],
  (src, s) => [
    `v2.4 — Mythical future software patch promised to fix every glaring flaw shipped today.`,
    `1 — Velvet-roped shelf reserved for "${s}" in the Museum of 2026 Absurdity.`,
    `0 — Quiet Tuesdays successfully completed by the current calendar year.`
  ],
  (src, s) => [
    `12 Minutes — Time required for bread and milk to vanish after a mildly breezy forecast.`,
    `4 Million — Stubborn Americans insisting on wearing shorts no matter what the barometer says.`,
    `1 — Lone traffic cone filmed cartwheeling heroically behind a "100% Prepared" briefing.`
  ],
  (src, s) => [
    `3 — Extra commercial breaks unlocked by naming an ordinary gust after a mythic warlord.`,
    `100% — Official sunshine rating achieved by keeping all office blinds firmly shut.`,
    `10 Minutes — Actual shelf life of any forecast once Mother Nature gets involved.`
  ],
  (src, s) => [
    `5 — Pairs of neon windbreakers ironed by local TV crews awaiting a moderately stiff breeze.`,
    `0 — Turn signals used properly by commuters the instant three raindrops hit the windshield.`,
    `$180 — Price of the insulated tumbler linked inside rival "How to Survive Today" listicles.`
  ],
  (src, s) => [
    `6 — Unrelated press releases scheduled for 6:45 AM to bury yesterday's awkward headline.`,
    `2 — Unread warning memos from October now being furiously searched in trash folders.`,
    `104% — Unanimous break-room approval rating for skipping polite euphemisms.`
  ],
  (src, s) => [
    `9 — Minutes elapsed between smartphones buzzing and the first celebratory victory lap.`,
    `14 — Words recycled nonstop on a scrolling cable ticker for four straight hours.`,
    `1 — Laminated 2026 headline bingo card already missing only "Runaway Llama."`
  ],
  (src, s) => [
    `300 Miles — Radius within which every local TV van raced toward the windiest parking lot.`,
    `80 Pages — Length of the think-tank PDF nobody outside its own author will finish reading.`,
    `0 — Signs of institutional shame detected anywhere on regional radar.`
  ],
  (src, s) => [
    `15 Minutes — Actual time it would have taken to solve "${s}" if nobody preferred TV drama.`,
    `4 — Competing memoirs already pitched by insiders claiming they heroically sounded the alarm.`,
    `$0.00 — Still our fiercely generous price for calling out the circus daily.`
  ],
  (src, s) => [
    `3 — Competing coalitions named "Americans for Brighter Vibes" incorporated before noon.`,
    `99.9% — Odds leadership declares total triumph before anyone finishes reading page two.`,
    `104% — Certified sarcasm purity verified on today's ${src} story.`
  ]
];

// ============================================================================
// Expand all 14 pools from 36 -> 42 unique entries matching 9/6/6/9/6/3/3 rows
// Insertion indices (working back-to-front so indices never shift):
//   after 23 (world-news +2), after 16 (economy +1),
//   after 11 (perfect-opinions +1), after 6 (tremendous-news +2)
// ============================================================================

function expandPoolTo42(arr, { tn2, po1, ec1, wn2 }) {
  arr.splice(24, 0, ...wn2);
  arr.splice(17, 0, po1 && false ? po1 : ec1);
  arr.splice(12, 0, po1);
  arr.splice(7, 0, ...tn2);
}

expandPoolTo42(UNIQUE_BYLINES, {
  tn2: [
    'Maverick Quorum, Emergency Cloture Correspondent',
    'Prescott Binder, Ceremonial Signing Desk'
  ],
  po1: 'Clarissa Contrarian, Viral Hot-Take Bureau',
  ec1: 'Reginald Liquidity, Interest-Rate Translation Beat',
  wn2: [
    'Sabine Motorcade, Bilateral Handshake Correspondent',
    'Marco Tariffs, Global Customs & Buffet Bureau'
  ]
});

expandPoolTo42(UNIQUE_PUNCHES, {
  tn2: [
    'CAPITOL STAFFERS IMMEDIATELY ISSUE 44-PAGE MEMO EXPLAINING WHY IT WAS SOMEBODY ELSE',
    'OFFICIALS CELEBRATE "HISTORIC BIPARTISAN URGENCY" BEFORE LEAVING EARLY FOR LUNCH'
  ],
  po1: 'COLUMNISTS UNANIMOUSLY AGREE REGULAR PEOPLE SHOULD SIMPLY TRY HARDER',
  ec1: 'ANALYSTS ASSURE FAMILIES THAT HIGHER BILLS ARE JUST "PREMIUM ECONOMIC CHARACTER"',
  wn2: [
    'ENVOYS SIGN HISTORIC JOINT PLEDGE TO REVISIT THE TOPIC AFTER NEXT SUMMER',
    'ALLIES APPLAUD LOUDLY ON CAMERA WHILE QUIETLY CHECKING BACKUP TRADE ROUTES'
  ]
});

expandPoolTo42(UNIQUE_SUBHEADINGS, {
  tn2: [
    'INSIDE THE EMERGENCY CAPITOL BLAME-SHIFTING SPRINT',
    'HOW WASHINGTON REBRANDED GRIDLOCK AS "STRATEGIC PATIENCE"'
  ],
  po1: 'UNSOLICITED ADVICE FROM PEOPLE WHO NEVER RIDE THE BUS',
  ec1: 'WHY FINANCIAL EXPERTS LOVE LECTURING YOUR GROCERY CART',
  wn2: [
    'THE ART OF SMILING THROUGH FORTY MINUTES OF DIPLOMATIC FREEZE',
    'NON-BINDING PROMISES REACH BOLD NEW FRONTIERS'
  ]
});

expandPoolTo42(UNIQUE_QUOTES, {
  tn2: [
    '"We didn’t miss the deadline—we boldly liberated the calendar from outdated chronological expectations."',
    '"Every single citizen can sleep soundly knowing we formed two competing task forces to glare at each other."'
  ],
  po1: '"The secret to fixing modern society is simple: everybody else needs to adopt my exact opinions by Tuesday."',
  ec1: '"Your checking account isn’t shrinking—it’s merely adopting a sleek, minimalist lifestyle favored by top economists."',
  wn2: [
    '"We achieved 100% alignment on the catering menu and agreed to passionately disagree on literally everything else."',
    '"Our alliance has never been stronger, which is why we are prudently stockpiling three independent backup plans."'
  ]
});

expandPoolTo42(UNIQUE_DESC_TAGS, {
  tn2: [
    '—sending Capitol press secretaries sprinting for their tallest emergency podium.',
    '—which senior advisors swiftly hailed as "a bold stress-test of democratic flexibility."'
  ],
  po1: '—sparking a fierce midday race among columnists to sound most solemnly unsurprised.',
  ec1: '—prompting market strategists to unveil a soothing pastel chart with all minus signs removed.',
  wn2: [
    '—leaving summit interpreters quietly requesting extra lozenges and a longer coffee break.',
    '—triggering an instant flurry of warmly worded, completely unenforceable press cables.'
  ]
});

expandPoolTo42(UNIQUE_EXCERPTS, {
  tn2: [
    (src, topic) => `Seconds after ${src} reported that ${topic}, Capitol Hill leaders mobilized their finest weapon: an indignant hallway press gaggle promising tough talk and zero actual votes.`,
    (src, topic) => `Confronted with ${src} details showing ${topic}, Washington aides swiftly rebranded the whole episode as "bold institutional improvisation" and distributed glossy folders.`
  ],
  po1: (src, topic) => `Seizing on ${src} reporting that ${topic}, America’s loudest pundit class immediately rushed to lecture regular citizens from comfortably catered studio green rooms.`,
  ec1: (src, topic) => `Shrugging off ${src} numbers revealing that ${topic}, Wall Street cheerleaders assured working families that tightening their belts builds thrilling macroeconomic grit.`,
  wn2: [
    (src, topic) => `Across international capitals, ${src} reports that ${topic} triggered an immediate barrage of warm camera smiles and frantic behind-the-scenes contingency memos.`,
    (src, topic) => `Reacting to ${src} dispatches that ${topic}, seasoned diplomats heroically drafted a 14-page joint declaration containing zero deadlines and maximum applause.`
  ]
});

expandPoolTo42(UNIQUE_LEADS, {
  tn2: [
    (dl, src, topic, desc) => `${dl} — Capitol Hill’s legendary speed at dodging responsibility hit Mach 2 before 10 AM today after ${src} reported that ${topic}.${desc} Within minutes, press aides had assembled three competing blame charts and one sternly worded fundraising alert demanding immediate outrage.`,
    (dl, src, topic, desc) => `${dl} — Bureaucratic confidence achieved lift-off once again today following ${src} reports that ${topic}.${desc} Determined to stay ahead of stubborn facts, senior spokespeople solemnly assured reporters that what appears chaotic to normal eyes is actually "high-level legislative jazz."`
  ],
  po1: (dl, src, topic, desc) => `${dl} — America’s booming industry of unsolicited certainty worked double shifts today after ${src} reported that ${topic}.${desc} Before breakfast dishes were cleared, think-tank fellows and newsletter moguls had already published seventeen bold prescriptions requiring zero sacrifices from themselves.`,
  ec1: (dl, src, topic, desc) => `${dl} — Regular paychecks and Wall Street fairy tales drifted another light-year apart today after ${src} revealed that ${topic}.${desc} Equity cheerleaders barely flinched, soothing anxious households with glossy slides proving everything looks splendid if you earn eight figures.`,
  wn2: [
    (dl, src, topic, desc) => `${dl} — International summits once again proved that smiling warmly while quietly panicking is an Olympic sport after ${src} reported that ${topic}.${desc} Envoys spent the afternoon polishing lofty phrases carefully engineered to commit zero countries to any measurable action.`,
    (dl, src, topic, desc) => `${dl} — Foreign-ministry spin doctors fired up every translator on payroll today in the wake of ${src} dispatches showing ${topic}.${desc} Publicly, delegations hailed "unbreakable synergy"; privately, trade lawyers began redrawing shipping maps before dessert arrived.`
  ]
});

expandPoolTo42(UNIQUE_OFFICIAL_SPIN, {
  tn2: [
    (t) => `Addressing reporters outside a mahogany committee door, a senior Hill strategist dismissed alarms over "${t}" as "textbook media nitpicking." "Sure, nobody passed anything," he admitted cheerfully, "but did you see the energy on our fundraising livestream?"`,
    (t) => `Press aides handling fallout from "${t}" unveiled a shiny tri-fold pamphlet titled "WHY EVERYTHING IS FINE (PLEASE STOP CHECKING)." Inside, four full pages were devoted to bold star icons and a QR code linking to an unrelated ribbon-cutting video.`
  ],
  po1: (t) => `Speaking at a sunlit symposium on "${t}," three bestselling commentators solemnly agreed that everyday Americans suffer from "excessive realism." Their proposed cure: subscribe to three $15/month newsletters explaining why you should feel calmer.`,
  ec1: (t) => `Pressed on how "${t}" squeezes ordinary family budgets, a veteran portfolio chief adjusted his silk cufflinks and urged households to "view rising prices as an inspiring invitation to optimize pantry efficiency."`,
  wn2: [
    (t) => `Emerging onto the marble steps after talks on "${t}," two foreign ministers read identical three-minute statements praising "candid momentum"—diplomatic shorthand for agreeing exclusively on the location of the coat check.`,
    (t) => `Briefing international correspondents on "${t}," summit aides proudly unveiled a bold 2045 exploratory framework whose sole immediate deliverable is booking a noticeably nicer coastal hotel for next autumn.`
  ]
});

expandPoolTo42(UNIQUE_ESCALATIONS, {
  tn2: [
    (src, t) => `Within an hour of ${src} breaking "${t}," Capitol corridors turned into a full-contact press-release relay. Four caucuses demanded urgent hearings, three committees fought over jurisdiction, and exactly zero lawmakers offered to cancel their afternoon flights home.`,
    (src, t) => `Behind closed doors, seasoned staffers tracking "${t}" sighed in unison as leadership rejected a simple two-page fix in favor of a televised 90-minute showdown guaranteed to generate fiery 15-second clips for evening cable.`
  ],
  po1: (src, t) => `Across opinion pages and morning podcasts, "${t}" instantly sparked a fierce competition to see who could deliver the most sweeping lecture about working-class America without once visiting a laundromat or grocery checkout lane.`,
  ec1: (src, t) => `Meanwhile, corporate earnings analysts seized on "${t}" to debut an impressive new jargon cluster—"proactive margin elasticity"—which regular shoppers quickly decoded as paying 14% more for a box that somehow got two ounces lighter.`,
  wn2: [
    (src, t) => `Inside the summit press tent, veteran correspondents traded knowing grins as delegations turned "${t}" into a dazzling display of multilateral choreography: warm handshakes at noon, sharp counter-leaks to foreign papers by 12:15.`,
    (src, t) => `By late afternoon, customs brokers and trade ministries watching "${t}" had already drafted three competing retaliation spreadsheets—proving once more that diplomatic warmth stops sharply at the shipping container terminal.`
  ]
});

expandPoolTo42(UNIQUE_EXPERTS, {
  tn2: [
    (t) => `Capitol analyst Dr. Franklin Cloture of the Center for Endless Subcommittees called "${t}" classic Washington theater. "Why solve a headache quietly," Cloture chuckled, "when you can keep it alive through three election cycles and four donor galas?"`,
    (t) => `Former press deputy Eleanor Spinwheel applauded the choreography around "${t}." "You need world-class poise to look straight into a lens, point at a blazing dumpster, and call it a cozy community bonfire," she admired.`
  ],
  po1: (t) => `Essayist and professional scold Prof. Sebastian Loftytower declared "${t}" a triumph for the commentary economy. "Every messy news cycle guarantees twelve book proposals and forty-five podcast invitations before Friday," he beamed.`,
  ec1: (t) => `Macro-analyst Dr. Beatrice UpsideDown of Bullish Spin Partners told viewers not to panic over "${t}." "If you exclude rent, food, fuel, and insurance," she explained brightly, "the average American is practically swimming in surplus cash!"`,
  wn2: [
    (t) => `Veteran envoy Ambassador Henri Communique smiled knowingly at the language surrounding "${t}." "When diplomats promise \x27deeper future dialogue,\x27" he translated, "it means nobody agreed on anything except avoiding eye contact at dinner."`,
    (t) => `Global-trade scholar Prof. Mei-Ling Harbor noted that "${t}" sparked instant realism at major ports. "Leaders trade grand speeches on the red carpet," she observed, "while freight captains quietly book alternative routes before the applause fades."`
  ]
});

expandPoolTo42(UNIQUE_CITIZENS, {
  tn2: [
    (topic) => `"I watched ten minutes of lawmakers spinning ${topic} and genuinely felt my car insurance go up," laughed Derek Kowalczyk, a mechanic in Cleveland. "If I fixed brakes the way Congress fixes deadlines, nobody would leave the driveway."`,
    (topic) => `Sipping diner coffee in Richmond, Virginia, postal worker Valerie Brooks shook her head at the latest Washington theatrics around ${topic}. "Every week they act stunned by the exact mess they voted for last season," she said.`
  ],
  po1: (topic) => `"Nothing brightens my commute like a guy making $900,000 a year writing a column about ${topic} telling me to stop buying muffins," deadpanned Luis Ramirez, an electrician in San Antonio.`,
  ec1: (topic) => `Bagging groceries in Kansas City, high-school nurse Rachel Boone snorted at Wall Street cheerleaders spinning ${topic}. "Tell those analysts to come push a cart down aisle six and explain my total with a straight face," she joked.`,
  wn2: [
    (topic) => `"Diplomats really do live in a magical universe," chuckled Henrik Lindqvist, a bakery owner in Seattle reading about ${topic}. "Four hundred private jets just to agree on holding another nice lunch next year."`,
    (topic) => `Waiting for a ferry in Portland, Maine, marine technician Sean Murphy shrugged at the global drama over ${topic}. "World leaders trade speeches, stock tickers bounce, and somehow lobster traps still cost twice as much," he grinned.`
  ]
});

expandPoolTo42(UNIQUE_RIVAL_ROASTS, {
  tn2: [
    `Rival Beltway tip-sheets immediately breathless-bulleted the episode as "PLAYBOOK SCOOP: Staffers are whispering!"—omitting that the whispering consisted entirely of asking who took the last blueberry muffin from the press lounge.`,
    `Over at competing Washington desks, editors spent thirty minutes debating whether to call the fiasco "controversial" or "contentious," ultimately settling on the world’s bravest hedge: "drawing mixed reactions."`
  ],
  po1: `Competing Sunday opinion sections promptly rolled out four 1,800-word essays wagging fingers at regular voters—heroically preserving the sacred tradition of blaming audiences whenever institutions stumble.`,
  ec1: `Financial cable channels greeted the numbers with urgent orchestral drums and three different scrolling green-and-red ribbons, ensuring viewers felt maximum anxiety without learning a single practical tip for their grocery budget.`,
  wn2: [
    `Rival international desks solemnly dissected the exact millimeter length of every summit handshake for forty minutes, treating routine protocol fatigue like a coded message from a 1960s spy novel.`,
    `Global policy magazines rushed out stately essays stuffed with Latin phrases and maps covered in menacing arrows, somehow stretching a simple dispute over egos and tariffs into an eight-page treatise.`
  ]
});

expandPoolTo42(UNIQUE_CLOSERS, {
  tn2: [
    (dl) => `As evening shadows stretched across ${dl}, lawmakers packed their briefcases feeling thoroughly heroic—having solved nothing, blamed everybody else, and scheduled another dramatic press conference for next Tuesday.`,
    (dl) => `Closing out another unforgettable shift in ${dl}, spin aides dimmed the podium spotlights and congratulated themselves on turning a glaring headache into twelve gleaming bullet points nobody plans to verify.`
  ],
  po1: (dl) => `By nightfall in ${dl}, the hot-take mills finally cooled down just long enough to recharge for tomorrow’s moral panic—leaving ordinary Americans happily ignoring the lectures and getting on with real life.`,
  ec1: (dl) => `When trading desks locked up in ${dl}, spreadsheets once again glowed reassuring pastel green, executives felt bravely misunderstood, and everyday households went right back to clipping digital coupons.`,
  wn2: [
    (dl) => `With diplomatic motorcades gliding smoothly out of ${dl}, foreign ministries archived another exquisitely vague statement—already penciling in next year’s coastal resort dates to revisit the exact same stalemate.`,
    (dl) => `As night fell over ${dl}, interpreters rested their voices, trade lawyers updated Plan B, and global allies toasted another triumphant afternoon of smiling warmly while agreeing to nothing binding.`
  ]
});

expandPoolTo42(UNIQUE_FACT_GENERATORS, {
  tn2: [
    (src, s) => [
      `44 Pages — Length of today’s Capitol memo blaming literally every department except its own.`,
      `0 — Lawmakers willing to cancel an afternoon flight home to fix "${s}."`,
      `104% — Certainty the exact same emergency press gaggle returns next month.`
    ],
    (src, s) => [
      `2 — Competing congressional task forces launched solely to glare at each other over ${src} reports.`,
      `15 Seconds — Target viral clip length prioritized over passing an actual two-page fix.`,
      `9 — Uses of "high-level legislative jazz" spotted in unofficial talking points.`
    ]
  ],
  po1: (src, s) => [
    `17 — Unsolicited op-eds published before breakfast telling regular folks to "embrace grit."`,
    `$15/Month — Suggested newsletter fee to hear pundits calmly explain "${s}."`,
    `0 — Commentators spotted actually riding a city bus to test their bold theories.`
  ],
  ec1: (src, s) => [
    `14% — Price jump quietly disguised as "proactive margin elasticity" after ${src} dropped "${s}."`,
    `2 Ounces — Mysterious shrinkage observed in grocery boxes while corporate profits cheered.`,
    `100% — Odds Wall Street calls your shrinking budget "character-building."`
  ],
  wn2: [
    (src, s) => [
      `14 Pages — Length of today’s historic joint summit declaration featuring zero deadlines.`,
      `15 Minutes — Gap between a warm red-carpet handshake and sharp backstage counter-leaks.`,
      `2045 — Bold target year chosen for an exploratory committee to reconvene on "${s}."`
    ],
    (src, s) => [
      `3 — Independent backup shipping spreadsheets drafted before summit dessert arrived.`,
      `100% — Multilateral agreement achieved exclusively on the location of the coat check.`,
      `400 — Delegates already voting on which seaside resort hosts next autumn’s sequel.`
    ]
  ]
});
