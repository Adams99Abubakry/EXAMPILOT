// Original practice material. English allocation follows the JAMB IBASS Use of English outline.
// https://ibass.jamb.gov.ng/static/media/Use%20of%20English.d103d53b91e0ef776e71.pdf
const { subjects } = require("./seed");
const items = [];
function add(i, topic, q, a, why, passage) {
  a = a.map(String);
  if (a.length !== 4 || new Set(a).size !== 4 || !why || !subjects[i])
    throw Error(q);
  items.push({
    s: subjects[i],
    topic,
    q,
    a,
    why,
    passage,
    year: "Original UTME practice",
    level: "Mixed",
    status: "Published",
    edition: "ep-utme-1",
  });
}
function rows(i, topic, data, passage) {
  for (const line of data.trim().split("\n")) {
    const [q, key, b, c, d, why] = line.split("|");
    add(i, topic, q, [key, b, c, d], why, passage);
  }
}
rows(
  0,
  "Comprehension",
  `
Why did the committee initially favour a larger tank?|It assumed storage was insufficient.|The pump had failed.|A donor demanded it.|The roof was leaking.|They attributed the shortage to capacity before measuring the losses.
What evidence challenged the first explanation?|The water level fell overnight with all taps closed.|The school roll increased.|The new tank arrived.|Rain fell twice.|A fall when no one drew water indicated a leak.
What does “a fraction” imply about the repair cost?|It was relatively small.|It was unknown.|It exceeded the grant.|It equalled the tank price.|The repair took only a small share of the proposed expenditure.
Which quality did the pupils demonstrate?|Initiative|Impatience|Indifference|Extravagance|They proposed and conducted a simple investigation.
Which title captures the main argument?|Measure before spending|Why schools need bigger tanks|How to attract donors|The value of rainfall|The investigation changed the spending decision.
`,
  "Each afternoon the taps at Oke School ran dry. The works committee blamed the size of the tank and asked for money to buy a larger one. Two pupils suggested a test. They marked the water level at dusk, locked the taps and returned at dawn. The level had fallen by nearly a third. Following a damp strip of soil, the caretaker found a cracked pipe beneath the path. Repairing it cost a fraction of the proposed purchase. For the rest of the term the taps ran until closing time. The committee kept the pupils’ chalk mark, though the rain soon washed it away.",
);
rows(
  0,
  "Comprehension",
  `
What problem prompted the timetable change?|Growers could not attend early sessions.|The market closed permanently.|The library lacked books.|The road was flooded.|Early hours coincided with the growers’ busiest period.
Why did the librarian count different visitors?|To distinguish reach from repeated visits|To calculate fines|To identify traders selling books|To set a borrowing fee|Several visits by one reader can inflate the total.
Which group gained most from the change?|Market traders|Morning joggers|Retired librarians|Travelling performers|Traders made up most of the new membership.
What does “modest” suggest about the rise in visits?|Small|Unexpectedly large|Imaginary|Continuous|The total rose only slightly.
Which conclusion is supported?|Opening hours can affect who uses a service.|Evening readers always borrow more.|All readers dislike mornings.|The trial reduced membership.|The new timetable brought in previously excluded readers.
`,
  "The community library opened from eight until noon. Growers who sold their produce in the morning market rarely entered it. For six weeks, the librarian moved two of the four hours to the evening. The rise in total visits was modest, yet the number of distinct readers nearly doubled. Most new members were market traders. A few long-standing readers now came only once a week instead of every day. In her report the librarian placed the two counts side by side. One, she wrote, told her how busy the building was. The other told her whom it served.",
);
function cloze(text, choices) {
  choices.split("|").forEach((set, i) => {
    const a = set.split("/");
    add(
      0,
      "Cloze",
      "Choose the best word for gap (" + (i + 1) + ").",
      a,
      "The completed phrase is “" +
        text
          .split("(" + (i + 1) + ")")[0]
          .split(" ")
          .slice(-4)
          .join(" ")
          .trim() +
        " " +
        a[0] +
        " " +
        text
          .split("(" + (i + 1) + ")")[1]
          .trim()
          .split(" ")
          .slice(0, 3)
          .join(" ") +
        "”.",
      text,
    );
  });
}
cloze(
  "Before the election, the commission compiled a (1) of eligible voters. Each person was assigned to a polling (2). On election day, officials checked each voter’s (3) against the list. A voter received a ballot (4) and entered a private (5) to mark it. The paper was then dropped into a sealed (6). When voting ended, agents watched officials (7) the votes. Papers bearing two choices were declared (8). The returning officer announced the (9), and the losing candidate filed a (10) at the tribunal.",
  "register/recipe/chorus/caption|unit/verse/chapter/parcel|identity/ambition/salary/appetite|paper/cloth/wire/stamp|booth/parade/crowd/broadcast|box/queue/bench/pole|count/plant/borrow/print|invalid/eligible/elected/unanimous|results/ingredients/ballots/premises|petition/receipt/portrait/manifesto",
);
cloze(
  "At the clinic the nurse took the patient’s (1) with a thermometer. The doctor asked about her (2) and examined her throat. He sent a blood (3) to the laboratory for (4). The findings helped him reach a (5). He wrote a (6) which she took to a pharmacy. The pharmacist explained the correct (7) and warned her about possible side (8). He advised her to complete the (9) of treatment and keep her follow-up (10).",
  "temperature/height/pulse/weight|symptoms/receipts/subjects/credentials|sample/parcel/transfusion/pressure|analysis/discharge/advertising/enrolment|diagnosis/prescription/rumour/forecast|prescription/diagnosis/timetable/complaint|dosage/harvest/route-map/syllabus|effects/roads/doors/issues|course/queue/register/portrait|appointment/exhibition/election/lecture",
);
rows(
  0,
  "Reading text",
  `
Who narrates the story?|The apprentice|The customer|The master|The narrator’s father|The speaker is learning the trade from a master.
What triggered the disagreement?|A disputed payment|A broken machine|A missing customer|A stolen bicycle|The customer said she had paid while the book showed a debt.
Why did the narrator initially remain silent?|Fear of losing the apprenticeship|Inability to read|Loyalty to the customer|A promise to the father|The narrator believed confession might end the training.
What did the paper in the drawer establish?|The customer had paid.|The account was overdue.|The master owed the apprentice.|The shop was closing.|It was the receipt for the disputed transaction.
The phrase “heavier than the machine” conveys|guilt|physical strength|hunger|excitement|The burden is the apprentice’s conscience.
Which action resolves the conflict?|The apprentice produces the receipt.|The customer leaves town.|The master buys another machine.|A new apprentice arrives.|The receipt settles the factual dispute.
Why is the master’s response unexpected?|He entrusts the book to the narrator.|He destroys the book.|He denies the payment.|He dismisses the customer.|The narrator had expected dismissal.
What is the purpose of the second column?|To make records easier to verify|To conceal mistakes|To increase prices|To count machines|Receipt numbers allow the entries to be checked.
Which theme is most prominent?|Honesty and responsibility|The rivalry of siblings|The decline of farming|Competition for wealth|Admitting the error leads to greater responsibility.
The ending suggests the master regards mistakes as|opportunities to learn|grounds for immediate dismissal|a sign of disloyalty|a reason to stop trading|He improves the process and gives the apprentice another chance.
`,
  "Original reading exercise • The Ledger\nOn my third morning as a tailor’s apprentice, I wrote down the price of a uniform but forgot to mark it paid. On Saturday the customer returned. My master tapped the ledger. She shook her head. I knew where I had put the receipt. I also knew how long my father had begged for this apprenticeship. If I spoke, I thought, it would end before the week did. The little drawer beneath my table suddenly seemed heavier than the machine. I opened it, handed her the receipt and explained. My master apologised to her. When she left, he ruled a second column down the page and wrote ‘Receipt number’. Then he pushed the ledger towards me. ‘You will keep it from Monday.’",
);
rows(
  0,
  "Sentence interpretation",
  `
The principal’s warning fell on deaf ears. This means it was|ignored|repeated|misquoted|whispered|The expression means no attention was paid.
Musa called off the meeting. He|cancelled it|attended it|chaired it|extended it|To call off an event is to cancel it.
The proposal is still up in the air. It is|undecided|approved|rejected|confidential|The outcome remains uncertain.
She made light of the difficulty. She|treated it as unimportant|explained it in detail|made it worse|asked for help|The idiom means to minimise the seriousness of something.
The two reports are poles apart. They|differ greatly|agree entirely|are incomplete|were written abroad|Poles apart means very different.
The manager turned a blind eye to the delay. He|deliberately overlooked it|investigated it|caused it|reported it|The expression implies conscious disregard.
The witness stuck to her guns. She|maintained her position|lost her patience|changed her account|asked for protection|The idiom describes refusing to change a position.
We must cut our coat according to our cloth. We must|live within our means|buy expensive clothes|avoid all work|dress alike|Resources set a limit on spending.
`,
);
rows(
  0,
  "Vowels",
  `
Which word has the same vowel sound as seat?|beat|bit|bet|bat|Seat and beat contain /iː/.
Which word has the same vowel sound as cup?|luck|look|lock|lake|Cup and luck contain /ʌ/.
Which word has the same vowel sound as food?|moon|foot|mud|mode|Food and moon contain /uː/.
`,
);
rows(
  0,
  "Consonants",
  `
Which word begins with the same sound as chair?|church|chef|chorus|city|Chair and church begin with /tʃ/.
Which word ends with the same sound as laughed?|washed|played|needed|begged|Both endings are pronounced /t/.
Which word begins with the same consonant as thin?|thought|then|tin|sin|Both start with voiceless /θ/.
`,
);
rows(
  0,
  "Rhymes",
  `
Which word rhymes with though?|show|rough|through|cough|Both end in the vowel of go.
Which word rhymes with weight?|late|height|wet|white|Both end in /eɪt/.
Which word rhymes with blue?|through|toe|blood|book|Both end in /uː/.
`,
);
rows(
  0,
  "Word stress",
  `
Which syllable carries primary stress in “photography”?|second|first|third|fourth|The stress falls on TOG in photography.
Which syllable carries primary stress in “education”?|third|first|second|fourth|The stressed syllable is CA.
Which syllable carries primary stress in “hospital”?|first|second|third|all equally|The stress falls on HOS.
`,
);
rows(
  0,
  "Emphatic stress",
  `
Which question does “BOLA borrowed the book” correct?|Did Musa borrow the book?|Did Bola buy the book?|Did Bola borrow the pen?|Did Bola return the book?|The emphasis contrasts the person.
Which question does “Ada travelled on MONDAY” correct?|Did Ada travel on Friday?|Did Joy travel on Monday?|Did Ada work on Monday?|Did Ada rest on Monday?|The emphasis contrasts days.
Which question does “They BOUGHT the house” correct?|Did they rent the house?|Did we buy the house?|Did they buy the land?|Did she buy the house?|The emphasis contrasts the action.
`,
);
for (let n = 2; n <= 6; n++) {
  function calc(i, t, q, x, step, why) {
    add(i, t, q, [x, x - step, x + step, x + (n % 2 ? 2 : -2) * step], why);
  }
  calc(
    1,
    "Sets",
    `Of 50 pupils, 28 offer Art, 20 offer Music and ${n} offer both. How many offer neither?`,
    2 + n,
    1,
    "Subtract the overlap from 48, then subtract the union from 50.",
  );
  calc(
    1,
    "Sequences",
    `An arithmetic progression begins with 7 and has common difference ${n}. Find the tenth term.`,
    7 + 9 * n,
    n,
    "Add nine common differences to the first term.",
  );
  calc(
    1,
    "Logarithms",
    `If log₂ x = ${n}, find x.`,
    2 ** n,
    2,
    "Raise 2 to the stated power.",
  );
  calc(
    1,
    "Coordinate geometry",
    `Find the gradient of the line joining (1, 3) and (4, ${3 + 3 * n}).`,
    n,
    1,
    "Divide the change in y by the change in x.",
  );
  calc(
    1,
    "Commercial arithmetic",
    `A trader invests ₦${n}000 at 5% simple interest per annum. Find the interest in naira after three years.`,
    150 * n,
    50,
    "Interest equals principal × rate × time.",
  );
  calc(
    1,
    "Calculus",
    `If y = x² + ${n}x, find dy/dx at x = 3.`,
    6 + n,
    1,
    "Differentiate to get 2x plus the coefficient of x.",
  );
  calc(
    1,
    "Statistics",
    `The mean of five observations is ${10 + n}. Four total 40. Find the fifth.`,
    10 + 5 * n,
    5,
    "Multiply the mean by five and subtract 40.",
  );
  calc(
    1,
    "Trigonometry",
    `A ladder ${2 * n} m long makes a 30° angle with level ground. How high up a vertical wall does it reach in metres?`,
    n,
    1,
    "The height is the length multiplied by sin 30°.",
  );
  calc(
    1,
    "Probability",
    `A bag contains ${n} red balls and ${10 - n} blue balls. What is the percentage probability of drawing a red ball at random?`,
    10 * n,
    5,
    "Divide the red count by ten and multiply by 100.",
  );
  calc(
    1,
    "Number bases",
    `Convert the binary numeral ${(n + 16).toString(2)} to base ten.`,
    n + 16,
    1,
    "Sum the powers of two at positions occupied by 1.",
  );
  calc(
    2,
    "Waves",
    `A wave has frequency 50 Hz and wavelength ${n} m. Calculate its speed in m/s.`,
    50 * n,
    10,
    "Wave speed equals frequency times wavelength.",
  );
  calc(
    2,
    "Electricity",
    `A current of ${n} A passes through a 12 Ω resistor. Find the potential difference in volts.`,
    12 * n,
    4,
    "Ohm’s law gives V = IR.",
  );
  calc(
    2,
    "Energy",
    `A 3 kg load is raised ${n} m. Take g = 10 m/s². Find the gain in potential energy in joules.`,
    30 * n,
    10,
    "Use mgh.",
  );
  calc(
    2,
    "Optics",
    `An object is ${n} cm in front of a plane mirror. Find its distance from its image in cm.`,
    2 * n,
    1,
    "The image is equally far behind the mirror.",
  );
  calc(
    2,
    "Pressure",
    `A force of ${n * 120} N acts normally on an area of 4 m². Calculate pressure in Pa.`,
    30 * n,
    5,
    "Divide force by area.",
  );
  calc(
    2,
    "Heat",
    `How much heat in joules raises 2 kg of metal through ${n} K if its specific heat capacity is 400 J kg⁻¹ K⁻¹?`,
    800 * n,
    200,
    "Use Q = mcΔT.",
  );
  calc(
    2,
    "Motion",
    `A vehicle slows uniformly from ${20 + n * 4} m/s to 20 m/s in 4 seconds. Find its deceleration in m/s².`,
    n,
    1,
    "Deceleration is speed lost divided by elapsed time.",
  );
  calc(
    2,
    "Machines",
    `A machine lifts a ${n * 80} N load using an effort of 40 N. Find its mechanical advantage.`,
    2 * n,
    1,
    "Divide load by effort.",
  );
  calc(
    2,
    "Radioactivity",
    `A specimen has a half-life of 3 days. What mass in grams remains from 128 g after ${n * 3} days?`,
    128 / 2 ** n,
    1,
    "Halve the initial mass once per three days.",
  );
  calc(
    2,
    "Momentum",
    `A ${n} kg trolley moves at 8 m/s. Find its momentum in kg m/s.`,
    8 * n,
    2,
    "Momentum equals mass times velocity.",
  );
  calc(
    3,
    "Acids and bases",
    `An aqueous solution has hydrogen ion concentration 10^−${n} mol/dm³. Find its pH.`,
    n,
    1,
    "pH is the negative common logarithm of hydrogen ion concentration.",
  );
  calc(
    3,
    "Gas laws",
    `A gas occupies ${n * 6} dm³. Its pressure triples at constant temperature. Find its new volume in dm³.`,
    2 * n,
    1,
    "Boyle’s law makes volume inversely proportional to pressure.",
  );
  calc(
    3,
    "Hydrocarbons",
    `How many hydrogen atoms are present in a molecule of an open-chain alkane containing ${n} carbon atoms?`,
    2 * n + 2,
    2,
    "The general formula is CₙH₂ₙ₊₂.",
  );
  calc(
    3,
    "Electrolysis",
    `A current of ${n} A flows for 2 minutes. Calculate the charge in coulombs.`,
    120 * n,
    40,
    "Multiply the current by 120 seconds.",
  );
  calc(
    3,
    "Solutions",
    `What amount in moles is present in ${n} dm³ of 2 mol/dm³ sodium chloride solution?`,
    2 * n,
    1,
    "Multiply molar concentration by volume in dm³.",
  );
  calc(
    3,
    "Relative molecular mass",
    `Find the relative molecular mass of C${n}H${2 * n}. Take C = 12 and H = 1.`,
    14 * n,
    2,
    "Sum the relative atomic masses for all atoms.",
  );
  calc(
    3,
    "Reaction rates",
    `A reaction releases ${n * 30} cm³ of gas in 10 seconds. Find the average rate in cm³/s.`,
    3 * n,
    1,
    "Divide volume by elapsed time.",
  );
  calc(
    3,
    "Solubility",
    `At a fixed temperature, ${5 * n} g of salt saturate 50 g of water. How many grams saturate 200 g of water?`,
    20 * n,
    5,
    "At fixed temperature the required mass scales with solvent mass.",
  );
  calc(
    3,
    "Oxidation numbers",
    `In the neutral oxide M₂O${n}, oxygen has oxidation number −2. Find the average oxidation number of M.`,
    n,
    1,
    "The two metal atoms balance the total negative oxidation number of oxygen.",
  );
  calc(
    3,
    "Stoichiometry",
    `For N₂ + 3H₂ → 2NH₃, how many moles of hydrogen react completely with ${n} moles of nitrogen?`,
    3 * n,
    1,
    "Each mole of nitrogen reacts with three moles of hydrogen.",
  );
  calc(
    4,
    "Microscopy",
    `An image is ${n * 10} mm long. The object measures 0.1 mm. Calculate the magnification factor.`,
    n * 100,
    50,
    "Divide image size by actual size in matching units.",
  );
  calc(
    4,
    "Inheritance",
    `In a cross Aa × Aa with complete dominance, how many of ${n * 40} offspring are expected to show the recessive trait?`,
    10 * n,
    5,
    "The chance of aa is one quarter.",
  );
  calc(
    4,
    "Energy flow",
    `Producers store ${n * 1000} kJ. At 10% transfer per level, how many kJ reach secondary consumers?`,
    10 * n,
    5,
    "Two transfers leave 1% of the original energy.",
  );
  calc(
    4,
    "Population",
    `An isolated herd has 80 animals, ${n * 4} births and 5 deaths during one year. Find its size at year end.`,
    75 + 4 * n,
    5,
    "Add births and subtract deaths.",
  );
  calc(
    4,
    "Field ecology",
    `A biologist tags 20 fish. Later, ${n * 10} fish are caught, including 5 tagged ones. Assuming random mixing, estimate the population.`,
    40 * n,
    10,
    "Multiply the first and second catches, then divide by tagged recaptures.",
  );
  calc(
    4,
    "Plant physiology",
    `A seedling grows from 5 cm to ${5 + n * 3} cm in three days. Find its mean daily growth in cm.`,
    n,
    1,
    "Divide the increase in height by three.",
  );
  calc(
    4,
    "Nutrition",
    `A food sample contains ${n} g of fat. At 38 kJ per gram, how much energy in kJ does the fat supply?`,
    38 * n,
    10,
    "Multiply the mass by the energy per gram.",
  );
  calc(
    4,
    "Circulation",
    `At 70 beats per minute, how many times does the heart beat in ${n} minutes?`,
    70 * n,
    20,
    "Multiply beats per minute by duration.",
  );
  calc(
    4,
    "Plant reproduction",
    `Of 200 seeds planted, ${100 + n * 10} germinate. Find the germination percentage.`,
    50 + 5 * n,
    5,
    "Divide germinated seeds by total seeds and multiply by 100.",
  );
  calc(
    4,
    "Water relations",
    `A potato strip gains ${n} g from an initial mass of 20 g after immersion in water. Find its percentage mass gain.`,
    5 * n,
    2,
    "Divide mass gain by initial mass and multiply by 100.",
  );
}
rows(
  0,
  "Reading text",
  `
What did the narrator expect to learn?|How to repair radios|How to repair a canoe|How to write a newspaper|How to sell grain|The narrator hoped to handle a soldering iron.
Why did the presenter avoid the word “safe”?|She had no confirmation about the bridge.|She could not pronounce it.|The microphone was faulty.|The bridge was already repaired.|The caller had reported the water level only.
What was the narrator’s first duty?|Recording incoming reports|Reading the news|Repairing a transmitter|Measuring the river|The notebook was for logging calls.
What did the chalk line show?|An earlier water level|A construction plan|The length of the bridge|The route to the market|The line allowed a comparison with the previous day.
Who established the condition of the bridge?|An engineer|A farmer|The presenter|A bus driver|The engineer examined the damaged support.
What would the original announcement have encouraged?|A dangerous crossing|A delay in repairs|A larger harvest|The closure of the station|The unverified wording suggested the bridge could be used.
What does the blue pencil represent?|Careful judgement|Commercial success|Political authority|Fear of writing|The presenter used it to remove an unsupported claim.
Which quality best describes the presenter?|Cautious|Indifferent|Impatient|Boastful|She checked what the evidence actually supported.
What is the central lesson?|Observation and inference must be distinguished.|All reports from farmers are false.|Only engineers can work in radio.|A falling river always means danger.|The water level alone did not establish structural safety.
Why does the narrator keep the pencil?|To remember a lesson about accuracy|To repair a receiver|To draw the bridge|To mark the riverbank|The pencil recalls the edit that prevented a misleading broadcast.
`,
  "Original reading exercise • The Blue Pencil\nI arrived at the radio station expecting a soldering iron. Instead, the presenter gave me a notebook and asked me to log calls. A farmer rang to say the river had dropped below the chalk line he had drawn the day before. I wrote, ‘The bridge is safe again.’ The presenter crossed out the sentence with a blue pencil. ‘Did he say that?’ she asked. We announced only that the water had fallen. At noon an engineer phoned. One of the bridge supports had shifted, and he had stopped a bus just short of the crossing. I have repaired many radios since then, but the first tool I show every new apprentice is that blue pencil.",
);
const extra = [
  [
    "Demand",
    "If price increases by 10% and quantity demanded falls by 20%, the absolute price elasticity is|2|0.5|1|0.2|Divide 20 by 10.",
    "A binding maximum price below equilibrium tends to create|excess demand|excess supply|a higher equilibrium price|a budget surplus|Consumers demand more than producers supply at that price.",
  ],
  [
    "Institutions",
    "A legislature questions a minister about public expenditure. This illustrates|oversight|delegated legislation|judicial review|franchise|Legislative scrutiny holds the executive accountable.",
    "A constitution assigns defence to the federation alone. Defence belongs on the|exclusive list|residual list|concurrent list|local schedule|Only the federal authority may legislate on exclusive matters.",
  ],
  [
    "Literary techniques",
    "An audience knows the guest is a spy while the host trusts him. This creates|dramatic irony|assonance|euphemism|metonymy|The audience knows more than the character.",
    "In ‘the tired road swallowed our footsteps’, the road displays|personification|litotes|apostrophe|pun|Human qualities are attributed to the road.",
  ],
  [
    "Map reading",
    "On a map drawn to 1:50,000, two towns are 6 cm apart. Their ground distance is|3 km|30 km|300 m|12 km|300,000 cm equals 3 km.",
    "Closely spaced contour lines generally indicate a|steep slope|broad plain|low latitude|deep ocean current|Elevation changes sharply over a short distance.",
  ],
  [
    "Trade",
    "A retailer receives goods now and pays in 30 days. This is|trade credit|hire purchase|a cash sale|barter|The supplier allows deferred payment.",
    "An exporter seeks cover against loss of cargo at sea. The appropriate policy is|marine insurance|life assurance|fidelity guarantee|motor insurance|Marine insurance covers shipping risks.",
  ],
  [
    "Bookkeeping",
    "Goods for resale are bought on credit. Which account is debited under periodic inventory?|Purchases|Cash|Sales|Trade payables|Purchases is debited and the supplier credited.",
    "Sales are ₦90,000 and cost of sales is ₦54,000. The gross profit margin is|40%|60%|36%|66.7%|Gross profit of ₦36,000 divided by sales gives 40%.",
  ],
  [
    "Soil management",
    "A farmer plants across a steep slope along lines of equal height. This is|contour farming|bush burning|transhumance|monocropping|Following contours slows surface runoff.",
    "Which rotation crop helps replenish soil nitrogen through root nodules?|Cowpea|Maize|Cassava|Yam|Cowpea is a legume associated with nitrogen-fixing bacteria.",
  ],
  [
    "Nigerian history",
    "The amalgamation of the Northern and Southern Protectorates took place in|1914|1900|1922|1960|The two protectorates were joined in 1914.",
    "The 1922 Clifford Constitution introduced which development in Nigeria?|Limited elective representation|Universal adult suffrage|Republican government|A presidential system|Some seats in Lagos and Calabar became elective.",
  ],
  [
    "Data representation",
    "How many distinct values can an unsigned 8-bit field represent?|256|255|128|64|Eight bits provide two to the eighth power possible patterns.",
    "A spreadsheet formula must retain the same reference when copied. Which reference is fully absolute?|$B$3|B3|B$3|$B3|The two dollar signs fix both row and column.",
  ],
  [
    "New Testament",
    "In the parable of the Good Samaritan, neighbourliness is shown chiefly through|practical compassion|tribal loyalty|ritual status|wealth|The Samaritan cares for the injured stranger in Luke 10.",
    "Who was chosen to replace Judas among the apostles in Acts 1?|Matthias|Barnabas|Stephen|Philip|Acts 1 records the selection of Matthias.",
  ],
  [
    "Islamic practice",
    "Which obligation involves giving a prescribed share of qualifying wealth?|Zakat|Sawm|Hajj|Salat|Zakat is obligatory almsgiving.",
    "The Hijrah commemorates the migration from Makkah to|Madinah|Jerusalem|Damascus|Cairo|The migration to Madinah marks the start of the Islamic calendar era.",
  ],
  [
    "Ìlò èdè",
    "Yan ọ̀rọ̀ tó ń fi ìṣe hàn nínú ‘Adé ra ìwé’.|ra|Adé|ìwé|Adé ra|The verb ra describes the act of buying.",
    "Kí ni òdìkejì ọ̀sán?|òru|ọmọ|ọjà|omi|Day is contrasted with night.",
  ],
  [
    "Asụsụ",
    "Kedu ngwaa dị na ‘Ada zụrụ akwụkwọ’?|zụrụ|Ada|akwụkwọ|Ada zụrụ|The verb indicates the act of buying.",
    "Kedu okwu megidere ‘ọcha’ n’ihe gbasara ụcha?|ojii|ụlọ|mmiri|aka|Black contrasts with white.",
  ],
  [
    "Nahawu",
    "Wace kalma ce aikatau a cikin ‘Musa ya sayi littafi’?|sayi|Musa|littafi|ya|Sayi expresses the action of buying.",
    "Mene ne kishiyar dare?|rana|gida|aiki|kofa|Rana is day while dare is night.",
  ],
  [
    "Grammaire",
    "Hier, elles ___ au marché.|sont allées|est allé|sont allé|a été|Aller takes être and the participle agrees with elles.",
    "Si j’avais le temps, je ___ davantage.|lirais|lirai|lis|lire|An imperfect condition takes the conditional here.",
  ],
  [
    "النحو",
    "اختر الفعل في الجملة «كتب الطالب الدرس».|كتب|الطالب|الدرس|طالب|The verb كتب expresses writing.",
    "ما جمع كلمة كتاب؟|كتب|كاتب|مكتبة|مكتب|The broken plural of كتاب is كتب.",
  ],
  [
    "Composition",
    "Parallel railway lines appear to meet in a drawing. The artist uses|linear perspective|impasto|collage|batik|Receding lines converge towards a vanishing point.",
    "Adding white to a hue produces a|tint|shade|complement|primary colour|A tint is a hue lightened with white.",
  ],
  [
    "Rudiments",
    "How many quaver beats make up one bar of 6/8?|Six|Two|Three|Eight|The bar contains six quavers, grouped into two dotted crotchet pulses.",
    "Which interval is formed by ascending from C to the next G?|Perfect fifth|Major third|Perfect fourth|Minor sixth|C to G spans five letter names and seven semitones.",
  ],
  [
    "Food and textiles",
    "Which method best limits the loss of water-soluble vitamins in vegetables?|Brief steaming|Prolonged boiling|Soaking overnight|Repeated rinsing after cutting|Brief steaming limits leaching and heating.",
    "Why is a seam allowance left when cutting fabric?|To provide material for stitching|To dye the cloth|To measure body temperature|To prevent all shrinkage|The fabric beyond the stitch line forms the seam allowance.",
  ],
  [
    "Training",
    "Which activity best develops sustained aerobic endurance?|Continuous distance jogging|A single shot put|One standing jump|A single maximal lift|Prolonged rhythmic activity trains aerobic endurance.",
    "A coach increases training demands gradually as fitness improves. This illustrates|progressive overload|reversibility|inactivity|detraining|Training demand rises in stages as the athlete adapts.",
  ],
];
extra.forEach(([topic, ...data], i) => rows(i + 5, topic, data.join("\n")));
// Select a different synonym subset for each position in a sitting.
// A common permutation per batch changes that mapping on repeat sittings.
function english(pool, shuffle, batch, uid) {
  const result = [];
  const by = (t) =>
    pool.filter((q) => q.topic.toLowerCase() === t.toLowerCase());
  for (const [topic, count] of [
    ["Comprehension", 5],
    ["Cloze", 10],
    ["Reading text", 10],
  ]) {
    const qs = by(topic);
    const text = qs.find(
      (q) =>
        q.passage && qs.filter((x) => x.passage === q.passage).length >= count,
    )?.passage;
    if (!text) throw Error("Review English passage coverage for " + topic);
    result.push(
      ...shuffle(qs.filter((q) => q.passage === text)).slice(0, count),
    );
  }
  function take(list, n) {
    if (list.length < n)
      throw Error("Insufficient published questions for the English syllabus");
    result.push(...list.slice(0, n));
  }
  take(by("Sentence interpretation"), 5);
  // A seat within a scheduled batch selects a distinct combination of
  // vocabulary items. Separate this from shuffling the order and answer choices.
  const antonyms = by("Antonyms").sort((a, b) => a.id - b.id);
  const synonyms = by("Synonyms").sort((a, b) => a.id - b.id);
  if (batch && synonyms.length >= 20 && antonyms.length >= 20) {
    const seat = batch.studentIds.indexOf(uid);
    const width = Math.min(
      6,
      Math.floor(Math.min(antonyms.length, synonyms.length) / 5),
    );
    const space = width ** 10;
    // 7919 is coprime to each supported width (4, 5, 6).
    let choice = (((batch.id * 1000 + seat) % space) * 7919) % space;
    for (const list of [antonyms, synonyms]) {
      for (let i = 0; i < 5; i++) {
        result.push(list[i * width + (choice % width)]);
        choice = Math.floor(choice / width);
      }
    }
  } else {
    take(shuffle(antonyms), 5);
    take(shuffle(synonyms), 5);
  }
  const grammar = pool.filter((q) =>
    [
      "Grammar",
      "Usage",
      "Concord",
      "Prepositions",
      "Punctuation",
      "Spelling",
    ].includes(q.topic),
  );
  let concord = false;
  take(
    grammar.filter((q) => {
      if (q.topic !== "Concord") return true;
      if (concord) return false;
      concord = true;
      return true;
    }),
    10,
  );
  for (const topic of [
    "Vowels",
    "Consonants",
    "Rhymes",
    "Word stress",
    "Emphatic stress",
  ])
    take(by(topic), 2);
  // Keep shared passages together, but vary the placement of each block and standalone item.
  if (batch) {
    const blocks = new Map();
    for (const q of result) {
      const key = q.passage || q.id;
      if (!blocks.has(key)) blocks.set(key, []);
      blocks.get(key).push(q);
    }
    return shuffle([...blocks.values()]).flat();
  }
  return result;
}
function elective(pool, n, shuffle) {
  const groups = new Map();
  for (const item of pool) {
    const key = item.q.replace(/[0-9]+/g, "#");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const result = [];
  while (result.length < n) {
    let round = [...groups.values()]
      .filter((g) => g.length)
      .map((g) => g.shift());
    if (!round.length) break;
    result.push(...shuffle(round));
  }
  return shuffle(result.slice(0, n));
}

rows(
  4,
  "Biology applications",
  `
Which organelle releases most ATP during aerobic respiration?|Mitochondrion|Ribosome|Golgi body|Nucleolus|Oxidative phosphorylation occurs on the inner mitochondrial membrane.
A red blood cell placed in distilled water swells because|water enters by osmosis|salts enter by diffusion|haemoglobin is synthesised|water leaves by osmosis|The surrounding water has higher water potential.
Which tissue transports sugars from leaves to storage organs?|Phloem|Xylem|Epidermis|Cork|Phloem translocates assimilates from sources to sinks.
Closing the stomata directly reduces|transpiration|root pressure|seed dormancy|pollination|Less water vapour escapes through closed pores.
Which substance turns blue-black with iodine?|Starch|Glucose|Protein|Fat|Iodine forms a coloured complex with amylose.
Which enzyme begins protein digestion in the stomach?|Pepsin|Amylase|Maltase|Lipase|Pepsin breaks peptide bonds in acidic conditions.
Bile aids digestion by|emulsifying fats|digesting proteins|converting starch to sugar|producing insulin|Smaller fat droplets increase the surface area for lipase.
What prevents backflow from the left ventricle into the left atrium?|Bicuspid valve|Tricuspid valve|Aortic valve|Pulmonary valve|The mitral valve closes as the left ventricle contracts.
The thin walls of alveoli facilitate|rapid gas diffusion|food absorption|blood clotting|urine formation|A short diffusion path speeds gas exchange.
Which part of the nephron receives filtrate directly from the glomerulus?|Bowman’s capsule|Collecting duct|Loop of Henle|Ureter|The capsule surrounds the capillary tuft.
A person produces little insulin. Which change is most likely after a meal?|Raised blood glucose|Reduced heart size|Increased red cell production|Reduced blood calcium|Insulin helps lower the concentration of glucose in blood.
Which part of the brain coordinates muscular movement and balance?|Cerebellum|Hypothalamus|Medulla oblongata|Pituitary gland|The cerebellum integrates sensory signals for coordinated movement.
The pupil becomes smaller in bright light when|circular iris muscles contract|radial iris muscles contract|the lens flattens|the retina contracts|Circular muscle contraction constricts the pupil.
Which pair forms a ball-and-socket joint?|Pelvis and femur|Humerus and ulna|Atlas and axis|Two skull bones|The head of the femur fits into the acetabulum.
Which structure nourishes a developing mammalian foetus by allowing exchange with maternal blood?|Placenta|Ovary|Cervix|Oviduct|Nutrients diffuse or are transported across the placental barrier.
In a flowering plant the ovule normally develops into a|seed|fruit wall|stigma|sepal|After fertilisation the ovule develops into a seed.
Which feature favours wind pollination?|Feathery stigma|Large scented petals|Sticky heavy pollen|Abundant nectar|A large exposed surface intercepts airborne pollen.
A shoot bends towards light because cells on its shaded side|elongate faster|stop respiring|lose their nuclei|produce less cellulose exclusively|Auxin promotes elongation on the shaded side of shoots.
Why are seeds soaked before germination?|Water activates metabolic processes.|Water removes all enzymes.|Water prevents respiration.|Water supplies stored starch.|Hydration enables enzyme activity and mobilisation of reserves.
Which organism is a primary consumer in a grassland?|Grasshopper feeding on grass|Hawk eating a snake|Fungus on a carcass|Green grass|Primary consumers feed directly on producers.
Lichens colonising bare rock are examples of|pioneer organisms|secondary consumers|parasites of grasses|climax trees|They help initiate primary succession.
Which interaction benefits both partners?|Alga and fungus in a typical lichen|Tapeworm and human|Tick and dog|Lion and antelope|The fungus supplies protection and the alga supplies carbohydrates.
Which process converts atmospheric nitrogen into ammonia in root nodules?|Nitrogen fixation|Nitrification|Denitrification|Evaporation|Symbiotic bacteria reduce atmospheric nitrogen.
A sudden algal bloom follows fertiliser runoff. What can kill fish as the algae decay?|Oxygen depletion|Increased transparency|Reduced bacterial activity|Loss of all mineral ions|Decomposers consume dissolved oxygen.
Which event during meiosis creates new combinations of linked alleles?|Crossing over|Cytokinesis|Binary fission|Fertilisation alone|Homologous chromosomes exchange segments in prophase I.
A population of insects becomes resistant after repeated insecticide use because|resistant individuals leave more offspring|every insect deliberately changes|the insects stop reproducing|all mutations are favourable|Selection increases the frequency of inherited resistance.
Which group has jointed appendages and an exoskeleton?|Arthropods|Annelids|Molluscs|Echinoderms|Jointed limbs and a chitinous exoskeleton characterise arthropods.
Which structure regulates water balance in freshwater Amoeba?|Contractile vacuole|Food vacuole|Pseudopodium|Chromosome|It periodically expels excess water.
Which feature distinguishes mammals from all other vertebrates?|Mammary glands|Internal fertilisation|A backbone|Lungs|Mammary glands produce milk for the young.
Which blood component initiates plugging of a damaged vessel?|Platelets|Plasma water|Red cells|Antibodies|Platelets adhere to the injury and aggregate.
`,
);
rows(
  3,
  "Chemical principles",
  `
Which method separates miscible liquids with close boiling points?|Fractional distillation|Filtration|Decantation|Sublimation|Repeated vaporisation and condensation improve separation.
Which method separates the coloured components of ink on paper?|Chromatography|Crystallisation|Evaporation alone|Sieving|Components migrate at different rates with a solvent.
Isotopes of an element differ in the number of|neutrons|protons|atomic numbers|nuclear positive charges|Atoms of the same element have the same proton number.
Which electron arrangement represents a halogen atom?|2,8,7|2,8,1|2,8,2|2,8,8|A neutral halogen atom has seven valence electrons.
Atomic radius generally decreases across Period 3 because|effective nuclear attraction increases|a new shell is added at each step|protons are lost|the number of occupied shells doubles|Electrons enter the same main shell as nuclear charge rises.
Which compound consists of a giant ionic lattice?|NaCl|CH₄|CO₂|NH₃|Oppositely charged ions form a regular lattice.
Why does graphite conduct electricity?|It has mobile delocalised electrons.|Its carbon atoms are free ions.|It contains water.|Its layers are magnetic.|Each carbon contributes an electron to a delocalised system.
Which molecule has a bent shape?|H₂O|CO₂|CH₄|BF₃|Two lone pairs on oxygen influence bond angles.
The unusually high boiling point of water is mainly due to|hydrogen bonding|ionic bonding between molecules|metallic bonding|nuclear attraction alone|Intermolecular hydrogen bonds require energy to overcome.
Which gas turns limewater milky by forming calcium carbonate?|Carbon dioxide|Hydrogen|Oxygen|Nitrogen|Carbon dioxide reacts with calcium hydroxide.
Which salt solution is alkaline?|Sodium carbonate|Ammonium chloride|Sodium chloride|Potassium nitrate|Carbonate ions react with water to produce hydroxide ions.
Which indicator is pink in a strongly alkaline solution and colourless in acid?|Phenolphthalein|Methyl orange|Blue litmus|Universal indicator|Phenolphthalein changes from colourless to pink in alkaline conditions.
A catalyst speeds up a reaction by|providing a route of lower activation energy|raising the equilibrium constant|increasing reaction enthalpy|increasing product mass at equilibrium|An alternative pathway lowers the activation barrier.
Increasing pressure favours which side of N₂(g) + 3H₂(g) ⇌ 2NH₃(g)?|The ammonia side|The reactant side|Both sides equally|Neither side at any temperature|There are fewer gas molecules on the product side.
For an exothermic reaction the enthalpy change is|negative|positive|always zero|equal to activation energy|Products have lower enthalpy than reactants.
During oxidation a species|loses electrons|gains electrons|always gains hydrogen|always loses oxygen|Electron loss raises oxidation number.
Which metal displaces copper from aqueous copper(II) sulphate?|Zinc|Silver|Gold|Platinum|Zinc lies above copper in the reactivity series.
Which particles carry current in molten sodium chloride?|Mobile ions|Free protons only|Neutrons|Neutral atoms only|Both cations and anions move through the melt.
What forms at the cathode during electrolysis of molten lead(II) bromide?|Lead|Bromine|Hydrogen|Oxygen|Lead ions gain electrons at the cathode.
Which pair of conditions is necessary for ordinary rusting of iron?|Water and oxygen|Nitrogen and oil|Dry oxygen and sunlight|Hydrogen and sand|Water and oxygen participate in corrosion.
Boiling removes temporary hardness mainly by decomposing|calcium hydrogencarbonate|sodium chloride|calcium sulphate|magnesium chloride|Insoluble calcium carbonate precipitates.
Which industrial process is used to manufacture sulphuric acid?|Contact process|Haber process|Solvay process|Cracking|The Contact process oxidises sulphur dioxide to sulphur trioxide.
Which gas is the largest component of dry air by volume?|Nitrogen|Oxygen|Carbon dioxide|Argon|Nitrogen constitutes about 78 percent.
Which hydrocarbon rapidly decolourises bromine water in the dark?|Ethene|Methane|Ethane|Propane|Bromine adds across the carbon double bond.
Which functional group characterises a carboxylic acid?|–COOH|–CHO|–NH₂|–COO– between carbon groups|A carboxyl group contains a carbonyl and hydroxyl on the same carbon.
Ethanol and ethanoic acid react to form water and|ethyl ethanoate|ethanal|ethene|methanoic acid|Esterification produces the ester ethyl ethanoate.
The monomer used to produce polyethene is|ethene|ethane|ethanol|ethyne|Ethene undergoes addition polymerisation.
Which pair consists of structural isomers?|Butane and 2-methylpropane|Methane and ethane|Ethene and ethane|Propanol and propane|Both compounds have formula C₄H₁₀ with different connectivity.
Which fraction of crude oil is commonly used as fuel for jet aircraft?|Kerosene|Bitumen|Lubricating oil|Paraffin wax|Jet fuel is generally kerosene based.
Soap forms scum in hard water because it forms|insoluble calcium salts|soluble sodium salts|free chlorine|hydrogen gas|Calcium ions precipitate fatty acid salts.
`,
);
rows(
  2,
  "Physical principles",
  `
Which quantity has magnitude and direction?|Displacement|Speed|Energy|Mass|Displacement is a vector.
What is the SI base unit of electric current?|Ampere|Coulomb|Volt|Watt|Current is measured in amperes.
Which instrument is best suited to measuring the diameter of a fine wire?|Micrometer screw gauge|Metre rule|Measuring cylinder|Beam balance|Its fine screw permits precise small length measurements.
The area under a velocity–time graph represents|displacement|acceleration|power|force|Integrating velocity over time gives displacement.
At the highest point of an oblique projectile in still air, which quantity is zero?|Vertical velocity|Horizontal velocity|Acceleration|Weight|Gravity reverses the vertical component at the peak.
A passenger lurches forward when a bus stops because of|inertia|upthrust|refraction|surface tension|The body tends to retain its state of motion.
What provides the centripetal force on a satellite in circular orbit?|Gravity|Magnetic repulsion|Air resistance|Solar radiation pressure alone|Gravitational attraction acts towards the orbital centre.
A door opens most easily when pushed normally at its outer edge because|the turning moment is greatest|its mass decreases|gravity vanishes|the hinges lose all friction|Torque equals force times perpendicular distance from the axis.
The equilibrium of a cone resting on its base is normally|stable|unstable|neutral|indeterminate|A small tilt raises the centre of gravity.
A floating vessel displaces water whose weight equals|the vessel’s weight|the vessel’s volume|the water’s density|the vessel’s mass in kilograms|At equilibrium upthrust balances weight.
Hydraulic brakes depend principally on|Pascal’s principle|Hooke’s law|Faraday’s law|Boyle’s law|Pressure applied to a confined liquid is transmitted throughout it.
Water rises in a narrow clean glass tube because of|capillarity|radioactivity|induction|sublimation|Adhesion and surface tension support the water column.
A stretched spring obeying Hooke’s law has an extension proportional to|applied force|its colour|the square of the force|time alone|Force equals spring constant times extension.
Heat from the Sun reaches Earth mainly by|radiation|convection|conduction|evaporation|Electromagnetic radiation travels through a vacuum.
Why does evaporation cool a liquid?|Higher-energy molecules escape preferentially.|Every molecule gains energy.|Pressure must rise.|The remaining molecules stop moving.|The remaining average kinetic energy falls.
During melting of pure ice at constant pressure, supplied heat primarily|changes the state|raises the temperature continuously|lowers the mass to zero|increases the melting point|Latent heat changes the arrangement of particles.
Sound cannot propagate through a vacuum because|it needs a material medium|it is transverse in air|its speed is infinite|it has no frequency|Sound transfers energy through particle oscillations.
An echo is caused by|reflection|polarisation|dispersion|evaporation|Sound returns after reflection at a surface.
What changes when light enters glass obliquely from air?|Its speed|Its frequency|Its source|Its photon emission rate at the source|Light travels more slowly in glass while frequency remains constant.
Which lens corrects short-sightedness?|Diverging lens|Converging lens|Plane glass plate|Converging cylindrical lens only|A diverging lens moves the focus back onto the retina.
An object between the pole and focus of a concave mirror forms an image that is|virtual and enlarged|real and diminished|real and inverted|virtual and diminished|Reflected rays diverge and appear to come from behind the mirror.
Which observation demonstrates the transverse nature of light?|Polarisation|Reflection|Refraction|Diffraction|Polarisation restricts the direction of transverse oscillations.
Why is an ammeter designed with very low resistance?|To minimise changes in circuit current|To store charge|To double the voltage|To provide a large voltage drop|A series meter should add little resistance.
Two identical resistors of resistance R connected in parallel have equivalent resistance|R/2|2R|R|4R|The two conductances add.
A fuse protects a circuit when excess current|melts its wire|raises its resistance to zero|reverses the supply|magnetises the insulation|Heating breaks the conducting path.
A transformer steps up voltage when|the secondary has more turns|the primary has more turns|both coils have equal turns|the core is removed|The voltage ratio equals the turns ratio for an ideal transformer.
Induced emf in a coil increases with the|rate of change of magnetic flux linkage|resistance of insulation alone|mass of the support|length of time at constant flux|Faraday’s law relates emf to changing flux linkage.
The photoelectric effect supports the idea that light|transfers energy in quanta|requires air|has no momentum|consists of charged atoms|Each photon carries energy hf.
Which radiation is deflected towards a negatively charged plate?|Alpha particles|Beta-minus particles|Gamma rays|X-rays|An alpha particle has a positive charge.
A semiconductor diode is used in rectification because it|conducts mainly in one direction|stores mechanical energy|always blocks both directions|amplifies every input|Asymmetric conduction converts alternating current to pulsating direct current.
`,
);
rows(
  1,
  "Mathematical reasoning",
  `
Simplify (x² − 9)/(x − 3) for x ≠ 3.|x + 3|x − 3|x² + 3|3 − x|Factor the numerator as (x − 3)(x + 3).
Find the larger root of x² − 5x + 6 = 0.|3|2|−2|−3|The factors are x − 2 and x − 3.
If 2x + y = 11 and x − y = 1, find y.|3|4|5|2|Adding gives 3x = 12, hence y = 3.
Solve 5 − 2x > 11.|x < −3|x > −3|x < 3|x > 3|Division by negative two reverses the inequality.
If y varies inversely as x and y = 6 when x = 4, find y when x = 8.|3|12|2|16|The constant product is 24.
Express 0.00072 in standard form.|7.2 × 10⁻⁴|7.2 × 10⁻³|7.2 × 10⁴|7.2 × 10⁻⁵|Move the decimal point four places right.
Evaluate 27 raised to the power 2/3.|9|6|18|3|Square the cube root of 27.
Rationalise 6/√3.|2√3|3√2|6√3|√3|Multiply numerator and denominator by √3.
A sum of ₦720 is shared in the ratio 2:3:4. Find the largest share.|₦320|₦240|₦360|₦160|The largest share is four ninths of the total.
Find the least common multiple of 12, 15 and 18.|180|90|60|360|Use 2² × 3² × 5.
What is the remainder when 7³ is divided by 5?|3|1|2|4|343 is 3 more than 340.
What is the fifth term of 3, 6, 12, 24, …?|48|36|42|96|The common ratio is two.
Find the determinant of the matrix with rows (3, 2) and (4, 5).|7|23|−7|15|Compute 3 × 5 − 2 × 4.
Given f(x) = 2x − 7, find the inverse function.|(x + 7)/2|(x − 7)/2|2x + 7|7 − 2x|Make x the subject of y = 2x − 7.
Find the coefficient of x² in (1 + x)⁴.|6|4|8|12|Choose two of the four factors to contribute x.
How many different arrangements are possible using all letters of MAMA?|6|24|12|4|Divide 4! by 2! twice for repeated letters.
Find the sum of the interior angles of a hexagon.|720°|540°|900°|360°|Use (6 − 2) × 180°.
An arc subtends 100° at the centre. What angle does the same arc subtend at a point on the remaining circumference?|50°|100°|200°|25°|The central angle is twice the angle at the circumference.
Find the circumference of a circle of diameter 14 cm. Take π = 22/7.|44 cm|88 cm|154 cm|22 cm|Multiply diameter by π.
A right cylinder has radius 3 cm and height 5 cm. Find its volume.|45π cm³|15π cm³|30π cm³|75π cm³|Multiply base area 9π by 5.
Find the distance between (−1, 2) and (2, 6).|5|7|4|25|Use the hypotenuse of a triangle with sides 3 and 4.
The bearing of B from A is 065°. Find the bearing of A from B.|245°|115°|295°|155°|Add 180° to obtain the reverse bearing.
If tan θ = 3/4 and θ is acute, find cos θ.|4/5|3/5|5/4|4/3|The adjacent side is 4 and the hypotenuse is 5.
Evaluate sin² 38° + cos² 38°.|1|0|2|0.5|Use the Pythagorean trigonometric identity.
Find the median of 8, 1, 5, 3, 9 and 7.|6|5|7|5.5|The two central values in order are 5 and 7.
A fair coin is tossed twice. Find the probability of exactly one head.|1/2|1/4|3/4|1|Two of four equally likely outcomes have one head.
A sector in a pie chart represents 15% of the total. Find its angle.|54°|45°|60°|72°|Multiply 360° by 0.15.
Evaluate the definite integral of 2x from 1 to 3.|8|9|4|6|Evaluate x² at the limits and subtract.
Find the minimum value of x² − 6x + 11.|2|3|−2|11|Complete the square to obtain (x − 3)² + 2.
A rectangle measures 12 cm by 5 cm. Find its diagonal.|13 cm|17 cm|7 cm|15 cm|By Pythagoras the diagonal is √169 cm.
`,
);

module.exports = { items, english, elective };
