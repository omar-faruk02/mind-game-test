import l1Data from './l1Prompts.json';
import l2Data from './l2Questions.json';
import l3Data from './l3Decoys.json';
import l4Data from './l4WordSets.json';
import l5Data from './l5Cards.json';
import type { Language } from '../contexts/LanguageContext';
import type { L2Question, L4WordSet } from '../types/game';

export const L1_PROMPTS_EN: Record<string, string> = {
  l1_01: 'The weirdest thing you ever searched on your phone',
  l1_02: 'The biggest excuse or skip you pulled at school or college',
  l1_03: 'A food you never want to try even once in your life',
  l1_04: 'The most pointless thing you did while awake at 3 AM',
  l1_05: 'The last movie scene that made you tear up',
  l1_06: 'Your strangest hobby or daily habit',
  l1_07: 'If you turned invisible for a day, what would you do first?',
  l1_08: 'The most embarrassing thing you heard in a friends hangout',
  l1_09: 'The most useless thing you saved up money to buy',
  l1_10: 'Your best excuse for waking up super late',
  l1_11: 'One bad habit you try to hide from everyone',
  l1_12: 'The last person you told "I am on my way" while still at home',
  l1_13: 'A song you secretly play on loop',
  l1_14: 'Your biggest disaster while trying to cook',
  l1_15: 'Something everyone loves, but you secretly hate',
  l1_16: 'A childhood fear you still have a little bit',
  l1_17: 'The funniest made-up answer you wrote in an exam',
  l1_18: 'Your funniest reason for leaving a message on seen',
  l1_19: 'An app on your phone nobody knows you have',
  l1_20: 'The first crazy thing you would buy if you won 10 million',
  l1_21: 'A topic you could randomly lecture about for an hour',
  l1_22: 'How you acted right after tripping and falling on the street',
  l1_23: 'The most awkward message you accidentally sent to the wrong group',
  l1_24: 'A snack you secretly raid the kitchen for at night',
  l1_25: 'Something you borrowed from a friend and still have not returned',
  l1_26: 'The weirdest thing you do when home completely alone',
  l1_27: 'If you could change your name, what would you pick?',
  l1_28: 'The last time you blamed someone else for your own mistake',
  l1_29: 'The silliest mistake you made while traveling',
  l1_30: 'The weirdest dream you have ever had',
  l1_31: 'What you would say if you bumped into a celebrity on the street',
  l1_32: 'What takes up most of your phone gallery?',
  l1_33: 'A skill everyone thinks you have, but you really do not',
  l1_34: 'Your craziest memory getting soaked in the rain',
  l1_35: 'The last time you forgot someone’s name and just said "bro/sis"',
  l1_36: 'Something you argue with everyone about for no real reason',
  l1_37: 'The game or show you wasted the most hours on',
  l1_38: 'Something you accidentally bought way too much of while shopping',
  l1_39: 'If you could teach one animal to speak, which would you pick?',
  l1_40: 'What are you actually the best at in your friend group?',
};

export const L1_ROASTS_EN = {
  fooledAll: [
    'Give this legend an Oscar right now! Fooled the entire room!',
    'Mind-reader level 999! The whole squad got totally played.',
    'They deserve a PhD in bluffing — nobody caught a thing!',
  ],
  caughtAll: [
    'Their face gave it away instantly! Zero poker face.',
    'Caught red-handed by the detectives! Better acting next time.',
    'Everyone spotted it in one second — weak bluff!',
  ],
  mixed: [
    'Some bought it, some caught it — super tight round!',
    'Good mind game — the room is split right down the middle!',
    'Not totally exposed, but the detectives smelled something fishy.',
  ],
  skipped: [
    'Ran out of time before locking in, so this card was skipped!',
    'Overthinking ate the clock! Move a little faster next time.',
  ],
};

export const L2_QUESTIONS_EN: Record<
  string,
  { rule: string; prompt: string; options: string[] }
> = {
  l2_01: {
    rule: 'Pick the WRONG answer',
    prompt: 'How many days are in a week?',
    options: ['7 days', 'Seven days', '14 / 2 days', '8 days'],
  },
  l2_02: {
    rule: 'Pick what is NOT a fruit',
    prompt: 'Which one below?',
    options: ['Mango', 'Banana', 'Potato', 'Guava'],
  },
  l2_03: {
    rule: 'Pick the one NOT in the question',
    prompt: 'Between red, blue, and yellow, which color is missing here?',
    options: ['Red', 'Blue', 'Yellow', 'Green'],
  },
  l2_04: {
    rule: 'Pick the WRONG sum',
    prompt: 'What is 5 + 5?',
    options: ['10', '2 × 5', '11', '20 / 2'],
  },
  l2_05: {
    rule: 'Pick what does NOT live in water',
    prompt: 'Among these animals:',
    options: ['Hilsa fish', 'Dolphin', 'Crow', 'Whale'],
  },
  l2_06: {
    rule: 'Flip it: pick what is NOT cold',
    prompt: 'Which one below?',
    options: ['Ice', 'Ice cream', 'Boiling water', 'Snow'],
  },
  l2_07: {
    rule: 'Pick the FALSE fact',
    prompt: 'Bangladesh basics:',
    options: ['Capital is Dhaka', 'Currency is Taka', 'National fruit is Jackfruit', 'National flower is Rose'],
  },
  l2_08: {
    rule: 'Pick what does NOT have 4 wheels',
    prompt: 'Normally, which one lacks 4 wheels?',
    options: ['Private car', 'Bicycle', 'Taxi', 'Jeep'],
  },
  l2_09: {
    rule: 'Pick what is NOT mentioned above',
    prompt: 'Not listed in tea, coffee, and lemonade:',
    options: ['Tea', 'Coffee', 'Lemonade', 'Lassi'],
  },
  l2_10: {
    rule: 'Pick the WRONG pair',
    prompt: 'Opposites:',
    options: ['Day — Night', 'Hot — Cold', 'Big — Huge', 'White — Black'],
  },
  l2_11: {
    rule: 'Pick what is NOT an odd number',
    prompt: 'Which number below?',
    options: ['3', '7', '9', '12'],
  },
  l2_12: {
    rule: 'Pick what is NOT used to write',
    prompt: 'Which item below?',
    options: ['Pen', 'Pencil', 'Marker', 'Spoon'],
  },
  l2_13: {
    rule: 'Pick the WRONG answer',
    prompt: 'How many minutes are in 1 hour?',
    options: ['60 minutes', '30 + 30 minutes', '100 minutes', '10 × 6 minutes'],
  },
  l2_14: {
    rule: 'Pick what is NOT a bird',
    prompt: 'From this list:',
    options: ['Magpie Robin', 'Parrot', 'Cat', 'Myna'],
  },
  l2_15: {
    rule: 'Flip it: what does NOT come out at night',
    prompt: 'Seen in the sky:',
    options: ['Moon', 'Stars', 'Sun', 'Firefly'],
  },
  l2_16: {
    rule: 'Pick the WRONG equation',
    prompt: 'Check the math:',
    options: ['3 + 4 = 7', '10 − 4 = 6', '2 × 3 = 6', '9 − 5 = 5'],
  },
  l2_17: {
    rule: 'Pick what is NOT an electronic device',
    prompt: 'Which one below?',
    options: ['Laptop', 'Smartphone', 'Pillow', 'TV'],
  },
  l2_18: {
    rule: 'Pick what is NOT in the question',
    prompt: 'Outside of cricket, football, and badminton:',
    options: ['Cricket', 'Football', 'Badminton', 'Chess'],
  },
  l2_19: {
    rule: 'Pick the WRONG answer',
    prompt: 'How many months are in a year?',
    options: ['12 months', '6 + 6 months', '10 months', '4 × 3 months'],
  },
  l2_20: {
    rule: 'Pick what is NOT sweet',
    prompt: 'Which one normally does not taste sweet?',
    options: ['Honey', 'Sugar', 'Rasgulla', 'Lemon'],
  },
  l2_21: {
    rule: 'Pick what is NOT a body part',
    prompt: 'Which one below?',
    options: ['Eye', 'Ear', 'Nose', 'Glasses'],
  },
  l2_22: {
    rule: 'Pick the FALSE statement',
    prompt: 'Which fact is untrue?',
    options: ['The sun rises in the east', 'Ice floats on water', 'A triangle has 4 sides', 'Humans have 2 lungs'],
  },
  l2_23: {
    rule: 'Pick what does NOT belong in a kitchen',
    prompt: 'Usually found where?',
    options: ['Frying pan', 'Spoon', 'Cooking pot', 'Traffic light'],
  },
  l2_24: {
    rule: 'Pick what is NOT an even number',
    prompt: 'Check these numbers:',
    options: ['4', '8', '15', '20'],
  },
  l2_25: {
    rule: 'Pick the WRONG answer',
    prompt: 'How many letters are in the English alphabet?',
    options: ['26', '20 + 6', '25', '13 × 2'],
  },
  l2_26: {
    rule: 'Pick the city NOT in the question',
    prompt: 'Not among Dhaka, Chattogram, and Sylhet:',
    options: ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi'],
  },
  l2_27: {
    rule: 'Flip it: pick what is NOT soft',
    prompt: 'Which one below is hard?',
    options: ['Cotton', 'Pillow', 'Iron', 'Sponge'],
  },
  l2_28: {
    rule: 'Pick what is NOT a drink',
    prompt: 'Which one below?',
    options: ['Water', 'Milk', 'Juice', 'Brick'],
  },
  l2_29: {
    rule: 'Pick the WRONG answer',
    prompt: 'How many fingers does a human hand usually have?',
    options: ['10 on two hands', '5 on one hand', '7 on one hand', '5 + 5 = 10'],
  },
  l2_30: {
    rule: 'Pick what is NOT a color',
    prompt: 'From this list:',
    options: ['Purple', 'Orange', 'Chair', 'White'],
  },
};

export const L3_DECOYS_EN: string[] = [
  'Opening the fridge at 2 AM even though I know nothing is inside',
  'Never left home, still texted "stuck in bus traffic"',
  'Staring at the wall for 5 minutes right after waking up',
  'Couldn’t find a spoon so I stirred my tea with a pen',
  'Neatly copied the question again in the exam hall',
  'Laughed alone for 10 minutes at an old meme',
  'Mixed up cilantro and mint leaves at the market',
  'Held an umbrella in the rain and still came home soaked',
  'Made all my life decisions staring at 1% phone battery',
  'Accidentally walked home holding someone else’s umbrella',
  'Put sugar instead of salt in noodles and served everyone',
  'Forgot their name and just called them "buddy" all evening',
  'Search history is just "easy recipe" and "why can’t I sleep"',
  'Tripped on the street and started jogging like I was working out',
  'Accidentally replied "bro" to my teacher’s message',
  'Singing wrong lyrics out loud with 100% confidence',
  '80% of my phone gallery is just screenshots and memes',
  'Saved up money and ended up buying a weird lamp',
  'Finished dinner and still stole biscuits at 1 AM',
  'Set 5 alarms and still woke up at 11 AM sharp',
  'Wanting to flip the Ludo board the second I start losing',
  'Declining a call and texting "sorry no network" 5 minutes later',
  'Giving English interviews in front of the mirror when alone',
  'Took 20 selfies, hated them all, and deleted every single one',
  'Borrowed a friend’s charger and now treat it as mine',
  'Followed a tutorial and filled the whole kitchen with smoke',
  'Watching the exact same series for the 4th time',
  'Green mango makes my teeth hurt and I still keep eating it',
  'Sitting with headphones on without any music playing',
  'Left my glasses in the fridge and searched the whole house',
  'Put water on to boil and completely forgot while gaming',
  'Bought a pretty notebook and never wrote past page one',
  'Tried to smack a mosquito and slapped my own cheek hard',
  'Went to the shop, forgot what I needed, bought chips instead',
  'Almost high-fived a stranger’s dog on the street',
  'Put my phone on silent and panicked looking for it everywhere',
  'Got in the elevator and stood 5 minutes without pressing a floor',
  'Missed the bus and acted like I love walking anyway',
  'Randomly exploring foreign streets on Maps at midnight',
  'Always laughing first at my own terrible jokes',
  'Said I’m starting a diet and immediately ate two parathas',
  'Tried to sip juice through a straw while still wearing a mask',
  'Remembered my best friend’s birthday and fell asleep before midnight',
  'Packed my whole bag carefully and forgot only the charger',
  'Bargained down 10 taka and felt like a genius businessman',
  'Turning off the lights and leaping into bed like a ninja',
  'Typing a huge reply, deleting it, and sending just "ok"',
  'Turning on the fan and hiding under a blanket is true happiness',
  'Making hot coffee just to let it go cold and add ice',
  'Planning a morning gym session and going straight back to sleep',
  'Going to tell someone something important and forgetting the main point',
  'Wasting 2 hours watching "how to finish studying in 5 minutes"',
  'Eating hot snacks too fast and burning my tongue every time',
  'Forgetting my own password and feeling hacked',
  'Opening the gallery to clean it and taking 5 more photos instead',
  'Reading old chats and instantly cringing at myself',
  'Asking friends "have you seen my phone?" while it’s in my pocket',
  'Googling the whole movie plot before actually watching it',
  'Dropping my biscuit into hot tea every single time I dip it',
  'Turning off my alarm in my sleep and going back to dreaming',
];

export const L4_SETS_EN: Record<string, { topic: string; words: string[] }> = {
  l4_01: { topic: 'Tea Snacks', words: ['Singara', 'Samosa', 'Piyaju', 'Beguni'] },
  l4_02: { topic: 'Morning Drinks', words: ['Tea', 'Coffee', 'Lassi', 'Juice'] },
  l4_03: { topic: 'Cities in BD', words: ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi'] },
  l4_04: { topic: 'Fruits', words: ['Mango', 'Jackfruit', 'Lychee', 'Blackberry'] },
  l4_05: { topic: 'Sports', words: ['Cricket', 'Football', 'Badminton', 'Ludo'] },
  l4_06: { topic: 'Transport', words: ['Rickshaw', 'Bus', 'Train', 'Boat'] },
  l4_07: { topic: 'Clothing', words: ['Panjabi', 'Shirt', 'T-Shirt', 'Hoodie'] },
  l4_08: { topic: 'Weather', words: ['Rain', 'Sun', 'Fog', 'Storm'] },
  l4_09: { topic: 'Tech', words: ['Phone', 'Laptop', 'Tablet', 'Smartwatch'] },
  l4_10: { topic: 'Study Desk', words: ['Pen', 'Notebook', 'Book', 'Ruler'] },
  l4_11: { topic: 'Kitchen', words: ['Pan', 'Spoon', 'Pot', 'Plate'] },
  l4_12: { topic: 'Sweets', words: ['Rasgulla', 'Sandesh', 'Yogurt', 'Jilapi'] },
  l4_13: { topic: 'Animals', words: ['Cat', 'Dog', 'Rabbit', 'Bird'] },
  l4_14: { topic: 'Flowers', words: ['Rose', 'Water Lily', 'Jasmine', 'Tuberose'] },
  l4_15: { topic: 'Dinner', words: ['Biryani', 'Khichuri', 'Polao', 'Tehari'] },
  l4_16: { topic: 'Entertainment', words: ['Movie', 'Drama', 'Music', 'Podcast'] },
  l4_17: { topic: 'Travel', words: ['Hills', 'Sea', 'Forest', 'Wetland'] },
  l4_18: { topic: 'Spices', words: ['Salt', 'Turmeric', 'Chili', 'Cumin'] },
  l4_19: { topic: 'Furniture', words: ['Bed', 'Sofa', 'Table', 'Wardrobe'] },
  l4_20: { topic: 'Campus', words: ['Classroom', 'Canteen', 'Library', 'Field'] },
  l4_21: { topic: 'Social Media', words: ['Reels', 'Meme', 'Story', 'Post'] },
  l4_22: { topic: 'Colors', words: ['Red', 'Blue', 'Green', 'Yellow'] },
  l4_23: { topic: 'Time of Day', words: ['Morning', 'Noon', 'Afternoon', 'Night'] },
  l4_24: { topic: 'Fitness', words: ['Running', 'Swimming', 'Cycling', 'Yoga'] },
  l4_25: { topic: 'Toolbox', words: ['Hammer', 'Scissors', 'Screwdriver', 'Pliers'] },
};

export const L5_CARDS_EN: Record<string, string> = {
  l5_01: 'The sun rises in the east.',
  l5_02: 'There are 8 days in a week.',
  l5_03: 'Dhaka is the capital of Bangladesh.',
  l5_04: 'Ice turns into water when heated.',
  l5_05: 'A triangle has 4 angles.',
  l5_06: 'There are 60 minutes in an hour.',
  l5_07: 'Water is normally a purple pungent gas.',
  l5_08: 'The Moon is Earth’s only natural satellite.',
  l5_09: 'Fish fly in the sky with wings.',
  l5_10: 'There are 12 months in a year.',
  l5_11: 'A healthy human has 2 eyes.',
  l5_12: '5 + 5 equals 12.',
  l5_13: 'Jackfruit is the national fruit of Bangladesh.',
  l5_14: 'Seawater normally tastes sweet.',
  l5_15: 'The Earth orbits around the Sun.',
  l5_16: 'A crow is a mammal.',
  l5_17: 'There are 60 seconds in 1 minute.',
  l5_18: 'Bees make honey.',
  l5_19: 'A rainbow has 7 colors.',
  l5_20: 'Penguins are birds that can fly.',
  l5_21: '10 × 2 equals 20.',
  l5_22: 'Iron easily floats on water.',
  l5_23: 'Plants release oxygen during photosynthesis.',
  l5_24: 'Water lily is the national flower of Bangladesh.',
  l5_25: 'Sugar tastes sour.',
  l5_26: 'One dozen equals 12 items.',
  l5_27: 'The Sun is a planet.',
  l5_28: 'Ice floats on water.',
  l5_29: 'All 4 sides of a square are equal.',
  l5_30: 'The human heart has 4 chambers.',
  l5_31: 'Giraffes have very short necks.',
  l5_32: 'The English alphabet has 26 letters.',
  l5_33: '100 centimeters equals 1 meter.',
  l5_34: 'In winter, fire normally falls from ice.',
  l5_35: 'Green leaves contain chlorophyll.',
  l5_36: '20 minus 5 equals 14.',
  l5_37: 'The currency of Bangladesh is Taka.',
  l5_38: 'Elephants are the largest land animals on Earth.',
  l5_39: 'Two plus two equals five.',
  l5_40: 'Spiders have 8 legs.',
  l5_41: 'Mangoes usually ripen in summer.',
  l5_42: 'A banana is a leafy vegetable.',
  l5_43: 'Day and night happen because Earth spins on its axis.',
  l5_44: 'There are 24 hours in a day.',
  l5_45: 'A bicycle usually has 6 wheels.',
  l5_46: 'Cats can see better than humans in the dark.',
  l5_47: 'Water freezes into ice at 0 degrees Celsius.',
  l5_48: 'The Magpie Robin is the national bird of Bangladesh.',
  l5_49: 'Lemon juice normally tastes very sweet.',
  l5_50: '1000 grams equals 1 kilogram.',
};

// Build cross-language decoy lookup maps for mixed-language online L3 rounds
const BN_TO_EN_DECOY = new Map<string, string>();
const EN_TO_BN_DECOY = new Map<string, string>();
(l3Data.decoys as string[]).forEach((bn, idx) => {
  const en = L3_DECOYS_EN[idx];
  if (en) {
    BN_TO_EN_DECOY.set(bn.trim(), en);
    EN_TO_BN_DECOY.set(en.trim(), bn);
  }
});

// Build cross-language roast lookup maps for online L1 reveals
const BN_TO_EN_ROAST = new Map<string, string>();
(['fooledAll', 'caughtAll', 'mixed', 'skipped'] as const).forEach((cat) => {
  l1Data.roasts[cat].forEach((bn, idx) => {
    const en = L1_ROASTS_EN[cat][idx];
    if (en) BN_TO_EN_ROAST.set(bn, en);
  });
});

export function getL1PromptText(id: string | undefined, fallback: string, lang: Language): string {
  if (lang === 'en' && id && L1_PROMPTS_EN[id]) {
    return L1_PROMPTS_EN[id];
  }
  if (lang === 'bn' && id) {
    const found = l1Data.prompts.find((p) => p.id === id);
    if (found) return found.text;
  }
  return fallback;
}

export function getL1Roasts(lang: Language) {
  return lang === 'en' ? L1_ROASTS_EN : l1Data.roasts;
}

export function translateRoastText(text: string, lang: Language): string {
  if (lang === 'en') {
    return BN_TO_EN_ROAST.get(text) ?? text;
  }
  return text;
}

export function localizeL2Question(q: L2Question, lang: Language): L2Question {
  if (lang === 'en' && L2_QUESTIONS_EN[q.id]) {
    const en = L2_QUESTIONS_EN[q.id];
    return { ...q, rule: en.rule, prompt: en.prompt, options: en.options };
  }
  const bn = (l2Data.questions as L2Question[]).find((item) => item.id === q.id);
  return bn ?? q;
}

export function getL3Decoys(lang: Language): string[] {
  return lang === 'en' ? L3_DECOYS_EN : (l3Data.decoys as string[]);
}

export function translateL3Option(text: string, lang: Language): string {
  const clean = text.trim();
  if (lang === 'en') return BN_TO_EN_DECOY.get(clean) ?? text;
  return EN_TO_BN_DECOY.get(clean) ?? text;
}

export function localizeL4WordSet(wordSet: L4WordSet, lang: Language): L4WordSet {
  if (lang === 'en' && L4_SETS_EN[wordSet.id]) {
    const en = L4_SETS_EN[wordSet.id];
    return { ...wordSet, topic: en.topic, words: en.words };
  }
  const bn = (l4Data.sets as L4WordSet[]).find((item) => item.id === wordSet.id);
  return bn ?? wordSet;
}

/**
 * Maps a canonical L4 word (stored as Bangla in Firestore for mixed-language room compatibility)
 * to the viewer's language by matching its slot index in the word set.
 */
export function translateL4Word(word: string, wordSetId: string, lang: Language): string {
  if (!word || lang === 'bn') return word;
  const bnSet = (l4Data.sets as L4WordSet[]).find((s) => s.id === wordSetId);
  const enSet = L4_SETS_EN[wordSetId];
  if (!bnSet || !enSet) return word;
  const idx = bnSet.words.indexOf(word);
  if (idx >= 0 && enSet.words[idx]) return enSet.words[idx];
  return word;
}

export function getL5Statement(id: string, fallback: string, lang: Language): string {
  if (lang === 'en' && L5_CARDS_EN[id]) {
    return L5_CARDS_EN[id];
  }
  const bn = l5Data.cards.find((c) => c.id === id);
  return bn?.statement ?? fallback;
}
