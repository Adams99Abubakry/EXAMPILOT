const subjects = [
  "Use of English",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Economics",
  "Government",
  "Literature in English",
  "Geography",
  "Commerce",
  "Accounting",
  "Agricultural Science",
  "History",
  "Computer Studies",
  "CRS",
  "IRS",
  "Yoruba",
  "Igbo",
  "Hausa",
  "French",
];
const demo = [
  [
    "Vocabulary",
    "The committee was reluctant to approve the new proposal.",
    "Unwilling|Eager|Unable|Prepared",
    "Reluctant describes hesitation or unwillingness to do something.",
    "Choose the option nearest in meaning to the underlined word.",
  ],
  [
    "Grammar",
    "Neither of the candidates ___ arrived.",
    "has|have|are|were",
    "Neither takes a singular verb here.",
  ],
  [
    "Antonyms",
    "Which word is opposite in meaning to “scarce”?",
    "Abundant|Rare|Costly|Little",
    "Abundant means present in large quantities.",
  ],
  [
    "Idioms",
    "If Tola “broke the ice” at the meeting, what did she do?",
    "Started a friendly conversation|Ended the meeting|Spoke angrily|Left early",
    "Breaking the ice helps people feel at ease.",
  ],
  [
    "Prepositions",
    "Amina is proficient ___ mathematics.",
    "in|on|to|by",
    "Proficient in means skilled at a subject.",
  ],
  [
    "Spelling",
    "Which word is spelt correctly?",
    "Accommodation|Accomodation|Acommodation|Acomodation",
    "Accommodation has two c’s and two m’s.",
  ],
  [
    "Speech",
    "Which word rhymes with “light”?",
    "Height|Weight|Heat|Late",
    "Height and light end in the same sound /aɪt/.",
  ],
  [
    "Grammar",
    "By the time we arrived, the train ___.",
    "had left|leaves|will leave|has left",
    "The earlier past action takes the past perfect.",
  ],
  [
    "Vocabulary",
    "Which word means “lasting for a very short time”?",
    "Fleeting|Permanent|Endless|Frequent",
    "A fleeting moment passes quickly.",
  ],
  [
    "Punctuation",
    "Which phrase describes a bag belonging to one girl?",
    "The girl’s bag|The girls’ bag|The girls bag|The girl bag",
    "Add an apostrophe and s to a singular noun.",
  ],
].map(([topic, q, a, why, hint]) => ({
  topic,
  q,
  a: a.split("|"),
  why,
  hint,
  s: subjects[0],
}));
const bank = [...demo];
for (let i = 1; i <= 24; i++) {
  function add(n, topic, q, x, d, why) {
    bank.push({
      s: subjects[n],
      topic,
      q,
      a: [x, x + d, x + 2 * d, x + 3 * d].map(String),
      why,
    });
  }
  let x = i + 4,
    y = (i % 7) + 2;
  add(
    0,
    "Concord",
    "Select the verb that agrees with the subject. " +
      [
        "The teacher",
        "My brother",
        "The captain",
        "The manager",
        "Our neighbour",
        "The driver",
      ][i % 6] +
      ", along with " +
      x +
      " others, ___ at the gate.",
    0,
    1,
    "The singular subject determines the verb. The phrase set off by commas does not change it.",
  );
  bank.at(-1).a = ["is", "are", "were", "be"];
  add(
    1,
    "Algebra",
    `Solve for x if ${y}x + 3 = ${x * y + 3}.`,
    x,
    2,
    "Subtract 3 and divide by " + y + ".",
  );
  add(
    2,
    "Mechanics",
    `What net force in N accelerates a ${x} kg mass at ${y} m/s²?`,
    x * y,
    5,
    "Force equals mass times acceleration.",
  );
  add(
    3,
    "Moles",
    `How many grams are in ${x} moles of water (18 g/mol)?`,
    x * 18,
    18,
    "Multiply the amount by the molar mass.",
  );
  add(
    4,
    "Cell division",
    `If ${x} cells each undergo two complete mitotic divisions, how many cells result?`,
    4 * x,
    x,
    "Each round doubles the population.",
  );
}
require("./core")(bank, subjects);
require("./subjects")(subjects, bank);
module.exports = { bank, demo, subjects };
