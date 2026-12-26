// Everything the story can remember. The checker rejects names that are not listed here.
type Entry = { title: string; text: string };

export const EVIDENCE = {
  warning_texts: { title: 'Texts from an unknown number', text: '"Don\'t get on that plane." Sent to my phone before boarding. The sender knew my flight.' },
  news_clip: { title: 'The first broadcast', text: 'Maya\'s recording of the news. Behind the reporter, a man in a grey coat is already wearing a light meter on his chest.' },
  altered_board: { title: 'The changed departure', text: 'Flight 702 was listed for 21:10. At 17:52 it was moved to "BOARDING". Every other flight was cancelled.' },
  jonah_tag: { title: 'Courier tag N-7', text: 'A tag from the stranger\'s bag. No airline, no name. Only "N-7" and a black half circle.' },
  elena_order: { title: 'Elena\'s order', text: 'A supervisor nobody knows told Elena: keep the passenger in 3A away from the flight deck. Seat 3A is Walter.' },
  manifest_page: { title: 'Torn manifest page', text: 'Row 22 is missing from the passenger list. Someone tore it out by hand, after takeoff.' },
  torn_uniform: { title: 'Torn piece of uniform', text: 'Blue crew fabric caught on the medical locker. But no crew member has a torn sleeve.' },
  count_transmission: { title: '"Confirm passenger count"', text: 'A voice on Noah\'s radio asked for our passenger count, then said: "The manifest has changed."' },
  maya_recording: { title: 'Maya\'s field recording', text: 'A doctor describes a sunlight death. The recording is dated five weeks before the emergency.' },
  calder_log: { title: 'Calder tower log', text: 'Calder was told to expect Flight 702 two hours BEFORE our engine warning. The landing was planned.' },
  pell_story: { title: 'What Pell heard', text: 'A man called Calder and said: "Keep 702 on the ground until we know the old man is alive."' },
  adrian_messages: { title: 'Adrian\'s messages', text: 'Adrian bought his seat from a network called Voss. His price: deliver "the passenger in 3A".' },
  ronan_ledger: { title: 'Ronan\'s ledger', text: 'Ironhaven was paid to hold Flight 702. One line reads: "3A must not be harmed. 19A is wanted alive."' },
  tessa_chart: { title: 'Tessa\'s hospital band', text: 'Tessa was in the sun for nine minutes and lived. A program has been following her ever since.' },
  lila_drawing: { title: 'Lila\'s drawing', text: 'A child drew our plane. She drew one more person than we counted, standing beside the cargo door.' },
  maya_photo: { title: 'Maya\'s photograph', text: 'Maya\'s sister at a field station, two years ago. The man beside her is a younger Walter.' },
  haven_recording: { title: 'The Haven Point tape', text: '"Haven Point is ready to receive." The tape is dated eleven months before the first death.' },
  victor_confession: { title: 'Victor\'s confession', text: 'Victor helped plan the evacuation sites. They were never meant for everyone. The founder walked away. His name was Aldous Wren.' },
  lang_testimony: { title: 'Lang\'s testimony', text: 'Voss does not run a rescue. He collects people from a list, and leaves the rest at the fence.' },
  blackridge_records: { title: 'Blackridge radio records', text: 'Forty-one aircraft called Blackridge for help. Six were allowed to land.' },
  nightfall_file: { title: 'PROJECT NIGHTFALL — HAVEN POINT', text: 'A list of names. Several of us are on it. Beside each name: KEEP, WATCH, or USE.' },
  exposure_reports: { title: 'Early exposure reports', text: 'Fourteen sunlight deaths, recorded across nine months. Every one was marked "do not publish".' },
  original_manifest: { title: 'The original manifest', text: 'The first passenger list of Flight 702. Eleven names were added in one hour. The rest of us were cover.' },
  boarding_record: { title: 'My boarding record', text: 'My ticket was ordinary. Someone wrote beside my name: "No connection. Leave aboard. Helps the flight look normal."' },
  walter_identity: { title: 'Aldous Wren', text: 'Walter Finch does not exist. His real name is Dr. Aldous Wren. He started Project Nightfall.' },
  iris_message: { title: 'The voice beyond Haven Point', text: '"If anyone is still alive, do not let them open the eastern doors." The voice is Dr. Iris Wren, Walter\'s daughter.' },
  east_doors: { title: 'The eastern doors', text: 'The Meridian opens toward the sunrise. The doors need eleven minutes to close, and someone must hold the wheel outside.' },
  west_log: { title: 'Station Halcyon log', text: 'Far to the west, a station wrote: "Day 4. We stood in the sun for eleven minutes. Nobody died." Then silence.' },
} satisfies Record<string, Entry>;

export const ITEMS = {
  torch: { title: 'Torch', text: 'Heavy, bright, and nearly out of battery.' },
  first_aid: { title: 'First aid kit', text: 'Bandages, tape, burn gel.' },
  staff_card: { title: 'Vesper staff card', text: 'It opened doors in an airport that no longer matters. Maybe others too.' },
  crowbar: { title: 'Crowbar', text: 'Marcus says it is the most honest tool ever made.' },
  foil_blanket: { title: 'Foil blankets', text: 'Three emergency blankets. They reflect light.' },
  cutting_torch: { title: 'Cutting torch', text: 'From the Ironhaven warehouse. Cuts steel for about four minutes.' },
  jonah_badge: { title: 'Black half-circle badge', text: 'Jonah\'s badge. It opens Nightfall doors.' },
  handheld_radio: { title: 'Handheld radio', text: 'Noah tuned it. It hears things it should not.' },
  walter_letter: { title: 'Walter\'s letter', text: 'Folded four times. "For my daughter, if you reach her and I do not."' },
  keycard: { title: 'Blackridge keycard', text: 'Level 2. Still warm from somebody\'s pocket.' },
  haven_code: { title: 'Haven Point code', text: 'Six digits, written on Victor\'s wrist and then on mine.' },
  lila_star: { title: 'Paper star', text: 'Lila made it so I would "have one light that is safe".' },
} satisfies Record<string, Entry>;

/** Promises the player can make. The final summary lists which were kept. */
export const PROMISES = {
  claire_ethan: 'You promised Claire you would look after Ethan.',
  walter_call: 'You promised Walter you would get his message to his daughter.',
  tessa_secret: 'You promised Tessa you would keep her illness secret.',
  daniel_noone: 'You promised Daniel that nobody else would be left behind.',
  amara_pell: 'You promised Amara you would tell the others the truth about Pell only when she was ready.',
  maya_truth: 'You promised Maya the evidence would not be buried.',
  miriam_medicine: 'You promised Miriam you would send medicine back to Saint Oran.',
  lang_out: 'You promised Lang you would get him out of Blackridge.',
} satisfies Record<string, string>;

/** Flags that travel between chapters. Flags used inside one chapter start with c1_, c2_ ... and need no entry. */
export const FLAGS = {
  // chapter 1
  panic_choice: "ch1: 'daniel' | 'maya' | 'elena' | 'bennetts' | 'supplies' - who the player went to when the airport panicked",
  jonah_bag: "ch1: 'carried' | 'refused' | 'asked' | 'reported' - what the player did about the stranger's bag. 'reported' means Jonah was arrested and boarded hurt and in hiding",
  officer_warning: "ch1: 'believed' | 'proof' | 'ignored' | 'told' - reaction to the officer who said do not board",
  stayed_behind: 'ch1: true if the player first refused to board and got on through the cargo route',
  lena_reply: "ch1: 'yes' | 'boarding' | 'what' | 'ignored' - reply to the unknown contact (Lena Cross)",
  saw_lena: 'ch1: true if the player watched the woman pounding on the glass and understood a word',
  warned_passengers: 'ch1: true if the player told people about the warning',
  // chapter 2
  ethan_case: "ch2: 'defended' | 'daniel' | 'explained' | 'quiet' | 'searched'",
  ethan_tied: 'ch2: true if Ethan was restrained',
  knows_ethan_secret: 'ch2: true if the player knows Ethan stole the medicine for Tessa',
  accused_wrong: "ch2: 'marcus' | 'noah' | 'elena' | 'none' - who was wrongly accused",
  tessa_weak: 'ch2: true if Tessa was treated late and is still weak',
  seat22c: 'ch2/ch3: true if the player noticed that seat 22C was erased',
  told_daniel_warning: 'ch2: true if the player told Daniel or Maya about the warning texts',
  adrian_knows_tessa: 'ch2: true if Adrian heard that Tessa lived nine minutes in the sun',
  heard_song: 'ch5: true if the player heard where the daughter of Walter always stopped on the piano',
  // chapter 3
  jonah_calder: 'ch3: true if Jonah helped the player at Calder',
  pell_fate: "ch3: 'rescued' | 'left' | 'unknown'",
  amara_secret: 'ch3: true if the player knows Amara locked Pell out',
  trapped_fate: "ch3: 'you' | 'daniel' | 'marcus' | 'refused' | 'waited'",
  trapped_alive: 'ch3: true if the trapped survivor lived',
  daniel_burned: 'ch3: true if Daniel was burned by the sun',
  calder_deal: "ch3: 'fair' | 'took' | 'gave' - how the player traded with Amara's people",
  // chapter 4
  adrian_deal: "ch4: 'secret' | 'exposed' | 'leveraged' | 'pretend' | 'unaware'",
  adrian_power: 'number, ch4-ch7: how much influence Adrian has gained. 0..5',
  faction: "ch4: 'daniel' | 'adrian' | 'neither'",
  ronan_state: "ch4: 'ally' | 'neutral' | 'enemy'",
  tessa_reason: "ch4: 'sold' (Adrian's deal handed her over) | 'fled' (she ran because she was afraid)",
  dace_ally: 'ch4: true if Dace secretly helped the player',
  marcus_past: 'ch4: true if the player knows about the conviction of Marcus',
  edda: "ch4/ch6: 'asked' (the player told Ronan they would look for his daughter Edda) | 'found' (she left Blackridge) | 'lost' (the player saw her and left her there)",
  marcus_blamed: 'ch4/ch5: true if Marcus took the blame for something in front of the group',
  // chapter 5
  oran_rules: "ch5: 'accepted' | 'lied' | 'refused'",
  shelter_choice: "ch5: 'hurt' | 'young' | 'builders' | 'vote' | 'trusted' | 'all'",
  oran_lost: "ch5: character id of the person lost at Saint Oran, or 'none'",
  oran_accused: "ch5: 'ethan' | 'marcus' | 'tessa' | 'miriam' | 'none'",
  confession: "ch5: 'daniel' | 'maya' | 'sofia' | 'victor' | 'adrian'",
  jonah_found: 'ch5: true if the player followed the drawing and found Jonah at the lighthouse',
  tessa_back: 'ch5: true if Tessa came back to the plane',
  daniel_message: 'ch5: true if the player knows Daniel was warned before boarding',
  // chapter 6
  gabriel_deal: "ch6: 'accepted' | 'challenged' | 'secret' | 'exception' | 'resisted'",
  gabriel_favor: 'number, ch6-ch8: how useful Gabriel thinks the player is. 0..5',
  gabriel_alerted: 'ch6: true if the escape was loud and Gabriel warned Haven Point',
  gabriel_follows: 'ch6: true if Gabriel follows the plane and appears in ch7/ch8',
  lang_fate: "ch6: 'freed' | 'left' | 'dead'",
  victor_truth: 'ch6: true if Victor told the player the truth',
  victor_ignored: 'ch5/ch6: true if the player dismissed the warnings of Victor',
  took_place: 'ch6: true if the player took a place on the Blackridge list that belonged to someone else',
  // chapter 7
  haven_empty: 'ch7: true if Haven Point was already abandoned on arrival',
  betrayer: "ch7: 'adrian' | 'victor' | 'maya' | 'gabriel' | 'ethan' | 'none'",
  betrayal_stopped: 'ch7: true if the player saw it coming and stopped it',
  walter_known: "ch7: 'exposed' | 'protected' | 'deal' | 'private' - what the player did with the identity of Walter",
  hid_evidence: 'number, any chapter: times the player hid evidence from Maya or the group',
  shared_evidence: 'number, any chapter: times the player shared evidence with the group',
  selfish: 'number, any chapter: times the player put only themself first',
  led_group: 'number, any chapter: times the player took command',
  crew_tired: 'number: times the pilots were short of food or sleep',
  door_plan: "ch7/ch8: 'wheel' | 'hatch' | 'code' | 'none' - best known way through the eastern doors",
  haven_support: 'number, ch7: how many people at the council spoke for the player',
} satisfies Record<string, string>;

export const ENDINGS = {
  last_survivor: { n: 1, title: 'THE LAST SURVIVOR', line: 'Are you the only one left?' },
  together: { n: 2, title: 'TOGETHER', line: 'Nobody was counted. Everybody was named.' },
  betrayed: { n: 3, title: 'THE BETRAYED', line: 'You heard the lock before you understood it.' },
  no_way_home: { n: 4, title: 'NO WAY HOME', line: 'The engines went quiet one at a time.' },
  truth: { n: 5, title: 'THE TRUTH', line: 'Every radio in the dark said the same thing.' },
  sacrifice: { n: 6, title: 'THE SACRIFICE', line: 'Someone has to hold the wheel.' },
  impostor: { n: 7, title: 'THE IMPOSTOR', line: 'He knew the way because he built it.' },
  empty_haven: { n: 8, title: 'THE EMPTY HAVEN', line: 'The lights were on. The beds were cold.' },
  new_order: { n: 9, title: 'THE NEW ORDER', line: 'The list is yours now.' },
  broken_promise: { n: 10, title: 'THE BROKEN PROMISE', line: 'You said the words. They stopped listening.' },
  final_broadcast: { n: 11, title: 'THE FINAL BROADCAST', line: 'If you can hear this, you are not alone.' },
  beyond: { n: 12, title: 'BEYOND THE LIGHT', line: 'THE JOURNEY IS NOT OVER.' },
} satisfies Record<string, { n: number; title: string; line: string }>;

export type EvidenceId = keyof typeof EVIDENCE;
export type ItemId = keyof typeof ITEMS;
export type PromiseId = keyof typeof PROMISES;
export type EndingId = keyof typeof ENDINGS;
