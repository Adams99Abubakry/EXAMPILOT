module.exports = (bank, subjects) => {
  function vocab(topic, pairs, opposite = false) {
    pairs.split("|").forEach((x, i, a) => {
      let [word, key] = x.split("=");
      bank.push({
        s: subjects[0],
        topic,
        q:
          "Which word is " +
          (opposite ? "opposite" : "nearest") +
          " in meaning to “" +
          word +
          "”?",
        a: [
          key,
          ...[5, 11, 17].map((n) => a[(i + n) % a.length].split("=")[1]),
        ],
        why:
          word +
          " is " +
          (opposite ? "the opposite of " : "close in meaning to ") +
          key +
          ".",
      });
    });
  }
  vocab(
    "Synonyms",
    "candid=frank|abrupt=sudden|frugal=thrifty|fragile=delicate|diligent=hardworking|tedious=boring|obscure=unclear|tranquil=peaceful|hostile=unfriendly|timid=shy|rapid=swift|obsolete=outdated|accurate=precise|abundant=plentiful|resilient=adaptable|vivid=striking|brilliant=excellent|concise=brief|costly=expensive|enormous=huge|wary=cautious|lenient=merciful|arrogant=conceited|dejected=sad|vacant=empty|impartial=unbiased|fortunate=lucky|essential=necessary|evident=obvious|durable=long-lasting",
  );
  vocab(
    "Antonyms",
    "ancient=modern|artificial=natural|permanent=temporary|complex=simple|generous=stingy|minor=major|private=public|transparent=opaque|optimistic=pessimistic|innocent=guilty|narrow=wide|rural=urban|voluntary=compulsory|rigid=flexible|frequent=rare|active=inactive|visible=invisible|shallow=deep|humble=proud|noisy=quiet|loyal=disloyal|legal=illegal|distant=near|early=late|maximum=minimum|victorious=defeated|smooth=rough|exterior=interior|modest=boastful|harmless=dangerous",
    true,
  );
  const sentences = [
    ["She has lived here ___ 2018.", "since", "for", "during", "from"],
    ["The child is afraid ___ the dark.", "of", "by", "at", "with"],
    ["He apologised ___ arriving late.", "for", "with", "at", "by"],
    [
      "The prize was divided ___ the two finalists.",
      "between",
      "above",
      "through",
      "inside",
    ],
    [
      "If I had known, I ___ earlier.",
      "would have called",
      "will call",
      "call",
      "am calling",
    ],
    ["The news ___ encouraging.", "is", "are", "were", "have been"],
    ["I look forward to ___ you.", "seeing", "see", "saw", "seen"],
    ["Hardly had I left ___ the rain began.", "when", "than", "then", "while"],
    [
      "No sooner had she arrived ___ the bell rang.",
      "than",
      "when",
      "until",
      "but",
    ],
    ["This is the man ___ car was stolen.", "whose", "whom", "who", "which"],
    [
      "There is very ___ milk left in the jug.",
      "little",
      "few",
      "many",
      "several",
    ],
    [
      "I would rather ___ at home tonight.",
      "stay",
      "stayed",
      "staying",
      "to stay",
    ],
    ["The teacher insisted ___ punctuality.", "on", "for", "at", "with"],
    [
      "Each of the players ___ a medal.",
      "has",
      "have",
      "are having",
      "were given",
    ],
    [
      "She speaks English more ___ than her brother.",
      "fluently",
      "fluent",
      "fluency",
      "fluentness",
    ],
    ["The plane took ___ at dawn.", "off", "out", "to", "over"],
    ["They succeeded ___ solving the puzzle.", "in", "on", "by", "to"],
    [
      "You have met her before, ___?",
      "haven’t you",
      "don’t you",
      "weren’t you",
      "didn’t you",
    ],
    ["The furniture ___ made of oak.", "is", "are", "have", "were"],
    [
      "My sister prefers tea ___ coffee.",
      "to",
      "than",
      "over than",
      "with than",
    ],
  ];
  for (let [q, ...a] of sentences)
    bank.push({
      s: subjects[0],
      topic: "Usage",
      q,
      a,
      why: q.replace("___", a[0]),
    });
  for (let i = 1; i <= 12; i++) {
    let n = i + 4,
      m = (i % 5) + 2;
    function add(j, topic, q, x, d, why) {
      bank.push({
        s: subjects[j],
        topic,
        q,
        a: [x, x - d, x + d, x + 2 * d].map(String),
        why,
      });
    }
    add(
      1,
      "Geometry",
      "A triangle has base " +
        2 * n +
        " cm and height " +
        m +
        " cm. Find its area in cm².",
      n * m,
      m,
      "Multiply half the base by the height.",
    );
    add(
      1,
      "Percentages",
      "What is " + 5 * m + "% of " + 20 * n + "?",
      m * n,
      2,
      "Multiply the number by the percentage divided by 100.",
    );
    add(
      2,
      "Electricity",
      "A current of " +
        m +
        " A flows through a " +
        n +
        " Ω resistor. What is the voltage in volts?",
      m * n,
      2,
      "Ohm’s law gives V = IR.",
    );
    add(
      2,
      "Motion",
      "A cyclist covers " +
        m * n +
        " metres in " +
        m +
        " seconds. Find the average speed in m/s.",
      n,
      1,
      "Divide distance by time.",
    );
    add(
      3,
      "Atomic structure",
      "An atom has mass number " +
        (2 * n + 1) +
        " and atomic number " +
        n +
        ". How many neutrons does it contain?",
      n + 1,
      1,
      "Subtract the atomic number from the mass number.",
    );
    add(
      3,
      "Stoichiometry",
      "How many moles of oxygen atoms are present in " + n + " moles of CO₂?",
      2 * n,
      n,
      "Each molecule contains two oxygen atoms.",
    );
    add(
      4,
      "Ecology",
      "A quadrat of " +
        m +
        " m² contains " +
        m * n +
        " plants. Find the density in plants per m².",
      n,
      2,
      "Population density equals count divided by area.",
    );
    add(
      4,
      "Genetics",
      "A species has " +
        2 * n +
        " chromosomes in each normal diploid body cell. How many are in a normal gamete?",
      n,
      1,
      "Meiosis halves the diploid chromosome number.",
    );
  }
};
