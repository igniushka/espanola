// Everything the game knows that does not need a screen:
// the verbs, how to conjugate them, how to build a phrase, how to mark an answer,
// and which combination to ask next.
(function (root) {
  'use strict';

  const TYPES = ['ar', 'er', 'ir'];
  // Person index: 0 yo, 1 tú, 2 él/ella (usted in commands), 3 nosotros, 4 ellos/ustedes, 5 vosotros.
  // Vosotros is only asked when the region is Spain; Latin America says ustedes to every "you all".
  const PERSON_LABELS = ['yo', 'tú', 'él / ella', 'nosotros', 'ellos / uds.', 'vosotros'];
  const COMMAND_PERSON_LABELS = ['', 'tú', 'usted', 'nosotros', 'ustedes', 'vosotros'];
  const REGIONS = ['latam', 'spain'];
  const REGION_LABELS = { latam: 'Latin America', spain: 'Spain' };
  const REGION_NOTES = {
    latam: '"You all" is always ustedes. Vosotros is not used, so it is not asked.',
    spain: '"You all" among friends is vosotros, which gets its own row in every table. Ustedes is the formal "you all".',
  };

  function typeOf(inf) {
    return inf.slice(-2);
  }

  // ---- Spanish forms -------------------------------------------------------

  const same = (ar, erIr) => ({ ar, er: erIr, ir: erIr });
  const ENDINGS = {
    present: {
      ar: ['o', 'as', 'a', 'amos', 'an', 'áis'],
      er: ['o', 'es', 'e', 'emos', 'en', 'éis'],
      ir: ['o', 'es', 'e', 'imos', 'en', 'ís'],
    },
    preterite: same(['é', 'aste', 'ó', 'amos', 'aron', 'asteis'], ['í', 'iste', 'ió', 'imos', 'ieron', 'isteis']),
    imperfect: same(['aba', 'abas', 'aba', 'ábamos', 'aban', 'abais'], ['ía', 'ías', 'ía', 'íamos', 'ían', 'íais']),
    subjunctive: same(['e', 'es', 'e', 'emos', 'en', 'éis'], ['a', 'as', 'a', 'amos', 'an', 'áis']),
    subjImperfect: same(
      ['ara', 'aras', 'ara', 'áramos', 'aran', 'arais'], ['iera', 'ieras', 'iera', 'iéramos', 'ieran', 'ierais']),
    subjImperfectSe: same(
      ['ase', 'ases', 'ase', 'ásemos', 'asen', 'aseis'], ['iese', 'ieses', 'iese', 'iésemos', 'iesen', 'ieseis']),
    // Future and conditional keep the whole infinitive, same endings for all three types.
    future: ['é', 'ás', 'á', 'emos', 'án', 'éis'],
    conditional: ['ía', 'ías', 'ía', 'íamos', 'ían', 'íais'],
    // The one command with an ending of its own: vosotros swaps the infinitive's -r for -d.
    vosotrosCommand: { ar: 'ad', er: 'ed', ir: 'id' },
  };
  const HELPERS = {
    progressive: ['estoy', 'estás', 'está', 'estamos', 'están', 'estáis'],
    perfect: ['he', 'has', 'ha', 'hemos', 'han', 'habéis'],
    pluperfect: ['había', 'habías', 'había', 'habíamos', 'habían', 'habíais'],
    futurePerfect: ['habré', 'habrás', 'habrá', 'habremos', 'habrán', 'habréis'],
    conditionalPerfect: ['habría', 'habrías', 'habría', 'habríamos', 'habrían', 'habríais'],
    subjPerfect: ['haya', 'hayas', 'haya', 'hayamos', 'hayan', 'hayáis'],
    subjPluperfect: ['hubiera', 'hubieras', 'hubiera', 'hubiéramos', 'hubieran', 'hubierais'],
    subjPluperfectSe: ['hubiese', 'hubieses', 'hubiese', 'hubiésemos', 'hubiesen', 'hubieseis'],
  };

  const dropAdd = (table) => (inf, p) => ({ pre: '', stem: inf.slice(0, -2), ending: table[typeOf(inf)][p] });
  const wholeAdd = (list) => (inf, p) => ({ pre: '', stem: inf, ending: list[p] });
  const withParticiple = (helper) => (inf, p) => ({
    pre: helper[p] + ' ', stem: inf.slice(0, -2), ending: typeOf(inf) === 'ar' ? 'ado' : 'ido',
  });
  const command = (negative) => (inf, p) => {
    // Affirmative tú borrows the él form of the present, affirmative vosotros has its own -d ending;
    // everything else is the present subjunctive.
    if (!negative && p === 5) {
      return { pre: '', stem: inf.slice(0, -2), ending: ENDINGS.vosotrosCommand[typeOf(inf)] };
    }
    const table = !negative && p === 1 ? ENDINGS.present : ENDINGS.subjunctive;
    const person = !negative && p === 1 ? 2 : p;
    return { pre: negative ? 'no ' : '', stem: inf.slice(0, -2), ending: table[typeOf(inf)][person] };
  };

  const ALL = [0, 1, 2, 3, 4];
  // group: how the Guide screen sorts them. how: the recipe line above the endings table.
  const DEFS = {
    present: { label: 'Present', group: 'Simple tenses', form: dropAdd(ENDINGS.present) },
    preterite: { label: 'Preterite', group: 'Simple tenses', form: dropAdd(ENDINGS.preterite) },
    imperfect: { label: 'Imperfect', group: 'Simple tenses', form: dropAdd(ENDINGS.imperfect) },
    future: { label: 'Future', group: 'Simple tenses', whole: true, form: wholeAdd(ENDINGS.future) },
    conditional: { label: 'Conditional', group: 'Simple tenses', whole: true, form: wholeAdd(ENDINGS.conditional) },

    progressive: {
      label: 'Present progressive', group: 'Two-word tenses', how: 'estar + stem + -ando / -iendo',
      form: (inf, p) => ({
        pre: HELPERS.progressive[p] + ' ', stem: inf.slice(0, -2), ending: typeOf(inf) === 'ar' ? 'ando' : 'iendo',
      }),
    },
    perfect: { label: 'Present perfect', group: 'Two-word tenses', participle: true, form: withParticiple(HELPERS.perfect) },
    pluperfect: { label: 'Past perfect', group: 'Two-word tenses', participle: true, form: withParticiple(HELPERS.pluperfect) },
    futurePerfect: { label: 'Future perfect', group: 'Two-word tenses', participle: true, form: withParticiple(HELPERS.futurePerfect) },
    conditionalPerfect: { label: 'Conditional perfect', group: 'Two-word tenses', participle: true, form: withParticiple(HELPERS.conditionalPerfect) },

    subjunctive: { label: 'Present subjunctive', group: 'Subjunctive', form: dropAdd(ENDINGS.subjunctive) },
    subjImperfect: {
      label: 'Imperfect subjunctive', group: 'Subjunctive',
      form: dropAdd(ENDINGS.subjImperfect), alt: dropAdd(ENDINGS.subjImperfectSe),
    },
    subjPerfect: { label: 'Perfect subjunctive', group: 'Subjunctive', participle: true, form: withParticiple(HELPERS.subjPerfect) },
    subjPluperfect: {
      label: 'Pluperfect subjunctive', group: 'Subjunctive', participle: true,
      form: withParticiple(HELPERS.subjPluperfect), alt: withParticiple(HELPERS.subjPluperfectSe),
    },

    imperative: { label: 'Command', group: 'Commands', persons: [1, 2, 3, 4], form: command(false) },
    imperativeNeg: { label: 'Negative command', group: 'Commands', persons: [1, 2, 3, 4], form: command(true) },
  };
  const TENSES = Object.keys(DEFS);
  const TENSE_LABELS = Object.fromEntries(TENSES.map((t) => [t, DEFS[t].label]));
  const GROUPS = [...new Set(TENSES.map((t) => DEFS[t].group))];
  const BASIC_TENSES = ['present', 'preterite', 'imperfect', 'future'];

  const groupOf = (tense) => DEFS[tense].group;
  // In table order: vosotros sits between nosotros and ellos.
  function personsOf(tense, region) {
    const persons = DEFS[tense].persons || ALL;
    return region === 'spain' ? [...persons.filter((p) => p !== 4), 5, 4] : persons;
  }
  const isCommand = (tense) => DEFS[tense].group === 'Commands';
  const personLabel = (tense, person) => (isCommand(tense) ? COMMAND_PERSON_LABELS : PERSON_LABELS)[person];

  function howOf(tense) {
    const def = DEFS[tense];
    if (def.how) return def.how;
    if (def.participle) return 'haber + stem + -ado / -ido';
    if (def.whole) return 'Whole verb + ending';
    if (tense === 'imperativeNeg') return 'no + stem + ending';
    return 'Drop -ar / -er / -ir, add ending';
  }

  function parts(inf, tense, person) {
    if (IRREGULAR[inf]) return irregularParts(IRREGULAR[inf], tense, person, false);
    return DEFS[tense].form(inf, person);
  }

  function conjugate(inf, tense, person) {
    const p = parts(inf, tense, person);
    return p.pre + p.stem + p.ending;
  }

  // Other spellings that are just as right (the -se subjunctive).
  function alternatives(inf, tense, person) {
    if (IRREGULAR[inf]) return irregularAlternatives(IRREGULAR[inf], tense, person);
    if (!DEFS[tense].alt) return [];
    const p = DEFS[tense].alt(inf, person);
    return [p.pre + p.stem + p.ending];
  }

  // What a chart cell shows: the helper word, if any, and the ending.
  function cellOf(type, tense, person) {
    if (!personsOf(tense, 'spain').includes(person)) return null;
    const p = parts('xx' + type, tense, person);
    return { pre: p.pre.trim(), ending: p.ending, whole: !!DEFS[tense].whole };
  }

  // ---- Verbs ---------------------------------------------------------------

  // [infinitive, English base, past, past participle, two things to do it with]
  const VERBS = [
    ['hablar', 'speak', 'spoke', 'spoken', 'with Ana', 'Spanish at work'],
    ['trabajar', 'work', 'worked', 'worked', 'in a bank', 'from home'],
    ['comprar', 'buy', 'bought', 'bought', 'bread', 'fruit at the market'],
    ['estudiar', 'study', 'studied', 'studied', 'Spanish', 'at the library'],
    ['cocinar', 'cook', 'cooked', 'cooked', 'dinner', 'for the family'],
    ['caminar', 'walk', 'walked', 'walked', 'to work', 'in the park'],
    ['bailar', 'dance', 'danced', 'danced', 'salsa', 'at the party'],
    ['cantar', 'sing', 'sang', 'sung', 'in the shower', 'that song'],
    ['escuchar', 'listen', 'listened', 'listened', 'to music', 'to the radio'],
    ['mirar', 'watch', 'watched', 'watched', 'TV', 'the game'],
    ['viajar', 'travel', 'traveled', 'traveled', 'to Mexico', 'by train'],
    ['ayudar', 'help', 'helped', 'helped', 'the neighbors', 'at home'],
    ['llamar', 'call', 'called', 'called', 'Mom', 'the doctor'],
    ['limpiar', 'clean', 'cleaned', 'cleaned', 'the kitchen', 'the house'],
    ['visitar', 'visit', 'visited', 'visited', 'Grandma', 'the museum'],
    ['nadar', 'swim', 'swam', 'swum', 'in the sea', 'in the pool'],
    ['tomar', 'take', 'took', 'taken', 'the bus', 'the train to work'],
    ['lavar', 'wash', 'washed', 'washed', 'the dishes', 'the car'],
    ['esperar', 'wait', 'waited', 'waited', 'for the bus', 'for Ana'],
    ['enseñar', 'teach', 'taught', 'taught', 'math', 'English to kids'],
    ['ganar', 'win', 'won', 'won', 'the game', 'the prize'],
    ['usar', 'use', 'used', 'used', 'the computer', 'the phone'],
    ['llevar', 'carry', 'carried', 'carried', 'the bags', 'the boxes'],
    ['dejar', 'leave', 'left', 'left', 'the keys at home', 'a message'],
    ['terminar', 'finish', 'finished', 'finished', 'the homework', 'the book'],
    ['olvidar', 'forget', 'forgot', 'forgotten', 'the keys', 'the password'],
    ['cambiar', 'change', 'changed', 'changed', 'the plan', 'the password'],
    ['gastar', 'spend', 'spent', 'spent', 'too much money', 'the savings'],
    ['regresar', 'return', 'returned', 'returned', 'home', 'to the office'],
    ['entrar', 'enter', 'entered', 'entered', 'the building', 'the room'],
    ['preparar', 'prepare', 'prepared', 'prepared', 'breakfast', 'the report'],
    ['pintar', 'paint', 'painted', 'painted', 'the house', 'a picture'],
    ['descansar', 'rest', 'rested', 'rested', 'at home', 'after lunch'],
    ['firmar', 'sign', 'signed', 'signed', 'the contract', 'the letter'],
    ['invitar', 'invite', 'invited', 'invited', 'the neighbors', 'Ana to dinner'],
    ['mandar', 'send', 'sent', 'sent', 'a message', 'the photos'],
    ['guardar', 'keep', 'kept', 'kept', 'the receipts', 'a secret'],
    ['arreglar', 'fix', 'fixed', 'fixed', 'the car', 'the bike'],
    ['alquilar', 'rent', 'rented', 'rented', 'a car', 'an apartment'],
    ['ahorrar', 'save', 'saved', 'saved', 'money', 'energy'],
    ['preguntar', 'ask', 'asked', 'asked', 'a question', 'the teacher'],
    ['llorar', 'cry', 'cried', 'cried', 'at the movies', 'at weddings'],
    ['tirar', 'throw', 'threw', 'thrown', 'the ball', 'the trash'],
    ['manejar', 'drive', 'drove', 'driven', 'the car', 'to work'],
    ['grabar', 'record', 'recorded', 'recorded', 'a video', 'the song'],
    ['celebrar', 'celebrate', 'celebrated', 'celebrated', 'the birthday', 'the victory'],
    ['reparar', 'repair', 'repaired', 'repaired', 'the roof', 'the washing machine'],
    ['aceptar', 'accept', 'accepted', 'accepted', 'the offer', 'the invitation'],
    ['evitar', 'avoid', 'avoided', 'avoided', 'the traffic', 'sugar'],
    ['robar', 'steal', 'stole', 'stolen', 'a car', 'the money'],

    ['comer', 'eat', 'ate', 'eaten', 'fish', 'at home'],
    ['beber', 'drink', 'drank', 'drunk', 'water', 'coffee with milk'],
    ['aprender', 'learn', 'learned', 'learned', 'new words', 'to cook'],
    ['vender', 'sell', 'sold', 'sold', 'cars', 'fruit at the market'],
    ['correr', 'run', 'ran', 'run', 'in the park', 'five kilometers'],
    ['comprender', 'understand', 'understood', 'understood', 'the lesson', 'the teacher'],
    ['responder', 'answer', 'answered', 'answered', 'the questions', 'the emails'],
    ['prometer', 'promise', 'promised', 'promised', 'to help', 'a quick answer'],
    ['romper', 'break', 'broke', 'broken', 'a glass', 'the rules'],
    ['esconder', 'hide', 'hid', 'hidden', 'the presents', 'the keys'],
    ['barrer', 'sweep', 'swept', 'swept', 'the floor', 'the kitchen'],
    ['deber', 'owe', 'owed', 'owed', 'money', 'a favor'],
    ['coser', 'sew', 'sewed', 'sewn', 'a button', 'the dress'],
    ['toser', 'cough', 'coughed', 'coughed', 'at night', 'in class'],
    ['sorprender', 'surprise', 'surprised', 'surprised', 'the family', 'everyone'],
    ['ofender', 'offend', 'offended', 'offended', 'the neighbors', 'the guests'],
    ['lamer', 'lick', 'licked', 'licked', 'the spoon', 'an ice cream'],
    ['tejer', 'knit', 'knitted', 'knitted', 'a sweater', 'a scarf'],
    ['depender', 'depend', 'depended', 'depended', 'on the weather', 'on the team'],
    ['cometer', 'commit', 'committed', 'committed', 'a mistake', 'a crime'],
    ['ceder', 'yield', 'yielded', 'yielded', 'the seat', 'the right of way'],
    ['conceder', 'grant', 'granted', 'granted', 'an interview', 'a wish'],
    ['acceder', 'agree', 'agreed', 'agreed', 'to the plan', 'to the terms'],
    ['proceder', 'proceed', 'proceeded', 'proceeded', 'with the plan', 'with caution'],
    ['exceder', 'exceed', 'exceeded', 'exceeded', 'the speed limit', 'the budget'],
    ['retroceder', 'retreat', 'retreated', 'retreated', 'from the edge', 'to the camp'],
    ['emprender', 'undertake', 'undertook', 'undertaken', 'a long trip', 'a new project'],
    ['suspender', 'suspend', 'suspended', 'suspended', 'the class', 'the game'],
    ['comprometer', 'compromise', 'compromised', 'compromised', 'the project', 'the mission'],
    ['absorber', 'absorb', 'absorbed', 'absorbed', 'the water', 'the impact'],
    ['sorber', 'sip', 'sipped', 'sipped', 'the soup', 'the tea'],
    ['recorrer', 'tour', 'toured', 'toured', 'the city', 'the country'],
    ['socorrer', 'aid', 'aided', 'aided', 'the victims', 'the injured'],
    ['revender', 'resell', 'resold', 'resold', 'the tickets', 'the car'],
    ['reprender', 'scold', 'scolded', 'scolded', 'the children', 'the students'],
    ['desprender', 'detach', 'detached', 'detached', 'the label', 'the sticker'],
    ['prender', 'turn on', 'turned on', 'turned on', 'the light', 'the TV'],
    ['meter', 'insert', 'inserted', 'inserted', 'the key in the lock', 'a coin in the machine'],
    ['temer', 'fear', 'feared', 'feared', 'the dark', 'the worst'],

    ['vivir', 'live', 'lived', 'lived', 'in Madrid', 'near the beach'],
    ['escribir', 'write', 'wrote', 'written', 'letters', 'in a notebook'],
    ['abrir', 'open', 'opened', 'opened', 'the windows', 'the shop'],
    ['recibir', 'receive', 'received', 'received', 'many emails', 'a package'],
    ['subir', 'climb', 'climbed', 'climbed', 'the stairs', 'the mountain'],
    ['decidir', 'decide', 'decided', 'decided', 'the menu', 'everything'],
    ['compartir', 'share', 'shared', 'shared', 'the food', 'a room'],
    ['descubrir', 'discover', 'discovered', 'discovered', 'new places', 'new music'],
    ['asistir', 'attend', 'attended', 'attended', 'class', 'the meeting'],
    ['permitir', 'allow', 'allowed', 'allowed', 'pets', 'questions'],
    ['describir', 'describe', 'described', 'described', 'the photo', 'the city'],
    ['discutir', 'argue', 'argued', 'argued', 'about money', 'with the neighbors'],
    ['añadir', 'add', 'added', 'added', 'salt', 'more sugar'],
    ['imprimir', 'print', 'printed', 'printed', 'the tickets', 'the documents'],
    ['cumplir', 'fulfill', 'fulfilled', 'fulfilled', 'the promise', 'the dream'],
    ['sufrir', 'suffer', 'suffered', 'suffered', 'in silence', 'from the heat'],
    ['unir', 'unite', 'united', 'united', 'the two teams', 'the family'],
    ['insistir', 'insist', 'insisted', 'insisted', 'on the plan', 'on paying'],
    ['resistir', 'resist', 'resisted', 'resisted', 'the temptation', 'the cold'],
    ['consumir', 'consume', 'consumed', 'consumed', 'too much sugar', 'less energy'],
    ['interrumpir', 'interrupt', 'interrupted', 'interrupted', 'the meeting', 'the teacher'],
    ['aplaudir', 'applaud', 'applauded', 'applauded', 'the singer', 'the team'],
    ['confundir', 'confuse', 'confused', 'confused', 'the names', 'the dates'],
    ['dividir', 'divide', 'divided', 'divided', 'the bill', 'the cake'],
    ['sacudir', 'shake', 'shook', 'shaken', 'the rug', 'the blanket'],
    ['exhibir', 'exhibit', 'exhibited', 'exhibited', 'the paintings', 'the photos'],
    ['admitir', 'admit', 'admitted', 'admitted', 'the mistake', 'the truth'],
    ['definir', 'define', 'defined', 'defined', 'the rules', 'the plan'],
    ['resumir', 'summarize', 'summarized', 'summarized', 'the story', 'the book'],
    ['pulir', 'polish', 'polished', 'polished', 'the shoes', 'the floor'],
    ['partir', 'split', 'split', 'split', 'the bread', 'the watermelon'],
    ['batir', 'beat', 'beat', 'beaten', 'the eggs', 'the record'],
    ['percibir', 'perceive', 'perceived', 'perceived', 'the danger', 'the difference'],
    ['omitir', 'omit', 'omitted', 'omitted', 'the details', 'the last step'],
    ['emitir', 'broadcast', 'broadcast', 'broadcast', 'the game', 'the news'],
    ['transmitir', 'transmit', 'transmitted', 'transmitted', 'the message', 'the signal'],
    ['invadir', 'invade', 'invaded', 'invaded', 'the island', 'the stage'],
    ['persuadir', 'persuade', 'persuaded', 'persuaded', 'the jury', 'the boss'],
    ['difundir', 'spread', 'spread', 'spread', 'the news', 'the rumor'],
    ['fundir', 'melt', 'melted', 'melted', 'the cheese', 'the chocolate'],
    ['hundir', 'sink', 'sank', 'sunk', 'the ship', 'the boat'],
    ['esculpir', 'sculpt', 'sculpted', 'sculpted', 'a statue', 'the marble'],
    ['nutrir', 'nourish', 'nourished', 'nourished', 'the plants', 'the body'],
    ['asumir', 'assume', 'assumed', 'assumed', 'the risk', 'the cost'],
    ['presidir', 'chair', 'chaired', 'chaired', 'the meeting', 'the committee'],
    ['repartir', 'hand out', 'handed out', 'handed out', 'the flyers', 'the food'],
    ['combatir', 'fight', 'fought', 'fought', 'the fire', 'crime'],
    ['debatir', 'debate', 'debated', 'debated', 'the idea', 'the proposal'],
    ['suprimir', 'delete', 'deleted', 'deleted', 'the file', 'the message'],
    ['exprimir', 'squeeze', 'squeezed', 'squeezed', 'the oranges', 'a lemon'],
    ['eludir', 'dodge', 'dodged', 'dodged', 'the question', 'the taxes'],
    ['aburrir', 'bore', 'bored', 'bored', 'the audience', 'the students'],
  ].map(([inf, base, past, pp, ...objects]) => ({ inf, base, past, pp, objects }));

  // Regular everywhere except the participle (escrito, abierto, roto…), so the haber tenses skip them.
  const IRREGULAR_PARTICIPLE = new Set(['escribir', 'abrir', 'romper', 'descubrir', 'describir', 'imprimir']);

  // ---- Irregular verbs -----------------------------------------------------

  // Each one names only what is irregular about it; everything else follows the regular tables.
  //   change      stem vowel change in the present "boot" (yo, tú, él, ellos): ie, ue, i, or uue (jugar)
  //   yo          the yo form of the present, when it is odd (tengo); the present subjunctive grows from it
  //   present, preterite, imperfect, subj   all six forms, in person-index order
  //   pretStem    strong preterite stem (tuv-): takes -e, -iste, -o, -imos, -ieron, -isteis
  //   futStem     stem of the future and conditional (tendr-)
  //   subjStem    stem of the present subjunctive when it does not come from yo (sep-)
  //   gerund, participle, tu (the tú command)
  //   skip        tenses where the English phrase would not make sense
  //   be          the English verb is "to be"; s is an odd English he/she form
  // Spelling changes that only keep the sound (busqué, llegué, empecé, sigo) are worked out by fuse().
  const STATIVE = ['progressive', 'imperative', 'imperativeNeg'];
  const SER_PRETERITE = ['fui', 'fuiste', 'fue', 'fuimos', 'fueron', 'fuisteis'];
  const IRREGULAR_VERBS = [
    ['ser', 'be', 'was', 'been', 'the first to arrive', 'the last to leave', {
      be: true, skip: ['progressive'], tu: 'sé', subjStem: 'se',
      present: ['soy', 'eres', 'es', 'somos', 'son', 'sois'], preterite: SER_PRETERITE,
      imperfect: ['era', 'eras', 'era', 'éramos', 'eran', 'erais'],
    }],
    ['estar', 'be', 'was', 'been', 'at home', 'in the office', {
      be: true, skip: STATIVE, pretStem: 'estuv',
      present: ['estoy', 'estás', 'está', 'estamos', 'están', 'estáis'],
      subj: ['esté', 'estés', 'esté', 'estemos', 'estén', 'estéis'],
    }],
    ['ir', 'go', 'went', 'gone', 'to the beach', 'to the market', {
      tu: 've', subjStem: 'vay', gerund: 'yendo', letsGo: 'vamos',
      present: ['voy', 'vas', 'va', 'vamos', 'van', 'vais'], preterite: SER_PRETERITE,
      imperfect: ['iba', 'ibas', 'iba', 'íbamos', 'iban', 'ibais'],
    }],
    ['tener', 'have', 'had', 'had', 'patience', 'faith in the team', {
      s: 'has', skip: ['progressive'], yo: 'tengo', change: 'ie', pretStem: 'tuv', futStem: 'tendr', tu: 'ten',
    }],
    ['hacer', 'make', 'made', 'made', 'the bed', 'dinner', {
      yo: 'hago', futStem: 'har', participle: 'hecho', tu: 'haz',
      preterite: ['hice', 'hiciste', 'hizo', 'hicimos', 'hicieron', 'hicisteis'],
    }],
    ['decir', 'tell', 'told', 'told', 'the truth', 'the whole story', {
      yo: 'digo', change: 'i', pretStem: 'dij', futStem: 'dir', participle: 'dicho', tu: 'di',
    }],
    ['venir', 'come', 'came', 'come', 'to the party', 'to class', {
      yo: 'vengo', change: 'ie', pretStem: 'vin', futStem: 'vendr', tu: 'ven',
    }],
    ['poner', 'put', 'put', 'put', 'the keys on the table', 'the books on the shelf', {
      yo: 'pongo', pretStem: 'pus', futStem: 'pondr', participle: 'puesto', tu: 'pon',
    }],
    ['salir', 'go out', 'went out', 'gone out', 'with friends', 'to dinner', {
      yo: 'salgo', futStem: 'saldr', tu: 'sal',
    }],
    ['dar', 'give', 'gave', 'given', 'a gift to Ana', 'good advice', {
      present: ['doy', 'das', 'da', 'damos', 'dan', 'dais'],
      preterite: ['di', 'diste', 'dio', 'dimos', 'dieron', 'disteis'],
      subj: ['dé', 'des', 'dé', 'demos', 'den', 'deis'],
    }],
    ['ver', 'see', 'saw', 'seen', 'a movie', 'the sunset', {
      participle: 'visto',
      present: ['veo', 'ves', 've', 'vemos', 'ven', 'veis'],
      preterite: ['vi', 'viste', 'vio', 'vimos', 'vieron', 'visteis'],
      imperfect: ['veía', 'veías', 'veía', 'veíamos', 'veían', 'veíais'],
    }],
    ['saber', 'know', 'knew', 'known', 'the answer', 'the way home', {
      skip: STATIVE, yo: 'sé', pretStem: 'sup', futStem: 'sabr', subjStem: 'sep',
    }],
    ['querer', 'want', 'wanted', 'wanted', 'a coffee', 'more time', {
      skip: STATIVE, change: 'ie', pretStem: 'quis', futStem: 'querr',
    }],
    ['traer', 'bring', 'brought', 'brought', 'the drinks', 'dessert', {
      yo: 'traigo', pretStem: 'traj', gerund: 'trayendo', participle: 'traído',
    }],
    ['conocer', 'meet', 'met', 'met', 'new people', "Ana's parents", { yo: 'conozco' }],
    ['traducir', 'translate', 'translated', 'translated', 'the letter', 'the document', {
      yo: 'traduzco', pretStem: 'traduj',
    }],
    ['leer', 'read', 'read', 'read', 'the newspaper', 'a novel', {
      gerund: 'leyendo', participle: 'leído', preterite: ['leí', 'leíste', 'leyó', 'leímos', 'leyeron', 'leísteis'],
    }],
    ['creer', 'believe', 'believed', 'believed', 'the story', 'the news', {
      skip: ['progressive'], gerund: 'creyendo', participle: 'creído',
      preterite: ['creí', 'creíste', 'creyó', 'creímos', 'creyeron', 'creísteis'],
    }],
    ['pensar', 'think', 'thought', 'thought', 'about the future', 'about the trip', { change: 'ie' }],
    ['cerrar', 'close', 'closed', 'closed', 'the door', 'the store', { change: 'ie' }],
    ['empezar', 'start', 'started', 'started', 'the class', 'the project', { change: 'ie' }],
    ['entender', 'understand', 'understood', 'understood', 'the lesson', 'the question', {
      change: 'ie', skip: ['progressive'],
    }],
    ['perder', 'lose', 'lost', 'lost', 'the keys', 'the game', { change: 'ie' }],
    ['preferir', 'prefer', 'preferred', 'preferred', 'tea', 'the window seat', { change: 'ie', skip: STATIVE }],
    ['volver', 'come back', 'came back', 'come back', 'home early', 'to the office', {
      change: 'ue', participle: 'vuelto',
    }],
    ['encontrar', 'find', 'found', 'found', 'the keys', 'a solution', { change: 'ue' }],
    ['recordar', 'remember', 'remembered', 'remembered', 'the address', 'the story', { change: 'ue' }],
    ['contar', 'count', 'counted', 'counted', 'the money', 'the votes', { change: 'ue' }],
    ['mostrar', 'show', 'showed', 'shown', 'the photos', 'the house', { change: 'ue' }],
    ['dormir', 'sleep', 'slept', 'slept', 'eight hours', 'on the sofa', { change: 'ue' }],
    ['jugar', 'play', 'played', 'played', 'soccer', 'cards', { change: 'uue' }],
    ['pedir', 'order', 'ordered', 'ordered', 'a pizza', 'the fish', { change: 'i' }],
    ['servir', 'serve', 'served', 'served', 'dinner', 'the coffee', { change: 'i' }],
    ['repetir', 'repeat', 'repeated', 'repeated', 'the question', 'the exercise', { change: 'i' }],
    ['seguir', 'follow', 'followed', 'followed', 'the instructions', 'the recipe', { change: 'i' }],
    ['buscar', 'look for', 'looked for', 'looked for', 'the keys', 'a new job', {}],
    ['llegar', 'arrive', 'arrived', 'arrived', 'on time', 'at the airport', {}],
    ['pagar', 'pay', 'paid', 'paid', 'the bill', 'the rent', {}],
    ['tocar', 'touch', 'touched', 'touched', 'the screen', 'the painting', {}],
    ['sacar', 'take out', 'took out', 'taken out', 'the trash', 'the dog', {}],
  ].map(([inf, base, past, pp, first, second, x]) => ({
    inf, base, past, pp, objects: [first, second], irregular: true,
    type: typeOf(inf), stem: inf.slice(0, -2), skip: [], ...x,
  }));
  const IRREGULAR = Object.fromEntries(IRREGULAR_VERBS.map((v) => [v.inf, v]));

  const CHANGES = { ie: ['e', 'ie'], ue: ['o', 'ue'], i: ['e', 'i'], uue: ['u', 'ue'] };
  // The weaker change -ir verbs make outside the boot (pidió, durmiendo, sintamos).
  const SECOND = { e: 'i', o: 'u' };
  const BOOT = [0, 1, 2, 4];
  const STRONG = ['e', 'iste', 'o', 'imos', 'ieron', 'isteis'];

  function swapLast(stem, from, to) {
    const at = stem.lastIndexOf(from);
    return at < 0 ? stem : stem.slice(0, at) + to + stem.slice(at + from.length);
  }

  // Joins stem and ending, respelling the last consonant so it keeps its sound.
  function fuse(type, stem, ending) {
    const first = bare(ending)[0];
    if (type === 'ar' && first === 'e') {
      if (stem.endsWith('c')) return stem.slice(0, -1) + 'qu' + ending;
      if (stem.endsWith('g')) return stem + 'u' + ending;
      if (stem.endsWith('z')) return stem.slice(0, -1) + 'c' + ending;
    }
    if (type !== 'ar' && (first === 'a' || first === 'o') && stem.endsWith('gu')) return stem.slice(0, -1) + ending;
    return stem + ending;
  }

  const weakStem = (v) => (v.change && v.type === 'ir' ? swapLast(v.stem, CHANGES[v.change][0], SECOND[CHANGES[v.change][0]]) : v.stem);

  function irrPresent(v, p) {
    if (v.present) return v.present[p];
    if (p === 0 && v.yo) return v.yo;
    const stem = v.change && BOOT.includes(p) ? swapLast(v.stem, ...CHANGES[v.change]) : v.stem;
    return fuse(v.type, stem, ENDINGS.present[v.type][p]);
  }

  function irrPreterite(v, p) {
    if (v.preterite) return v.preterite[p];
    if (v.pretStem) return v.pretStem + (p === 4 && v.pretStem.endsWith('j') ? 'eron' : STRONG[p]);
    return fuse(v.type, p === 2 || p === 4 ? weakStem(v) : v.stem, ENDINGS.preterite[v.type][p]);
  }

  function irrSubjunctive(v, p) {
    if (v.subj) return v.subj[p];
    const endings = ENDINGS.subjunctive[v.type];
    if (v.subjStem) return v.subjStem + endings[p];
    const yo = v.yo || (v.present && v.present[0]);
    if (yo) return yo.slice(0, -1) + endings[p];
    const stem = !v.change ? v.stem : BOOT.includes(p) ? swapLast(v.stem, ...CHANGES[v.change]) : weakStem(v);
    return fuse(v.type, stem, endings[p]);
  }

  // The imperfect subjunctive grows from the ellos preterite: tuvieron → tuviera, tuviéramos.
  function irrSubjImperfect(v, p, se) {
    let base = irrPreterite(v, 4).slice(0, -3);
    if (p === 3) base = base.slice(0, -1) + { a: 'á', e: 'é' }[base.slice(-1)];
    return base + (se ? ['se', 'ses', 'se', 'semos', 'sen', 'seis'] : ['ra', 'ras', 'ra', 'ramos', 'ran', 'rais'])[p];
  }

  const irrGerund = (v) => v.gerund || weakStem(v) + (v.type === 'ar' ? 'ando' : 'iendo');
  const irrParticiple = (v) => v.participle || v.stem + (v.type === 'ar' ? 'ado' : 'ido');

  function irrCommand(v, p, negative) {
    if (negative) return irrSubjunctive(v, p);
    if (p === 1) return v.tu || irrPresent(v, 2);
    if (p === 5) return v.inf.slice(0, -1) + 'd';
    if (p === 3 && v.letsGo) return v.letsGo;
    return irrSubjunctive(v, p);
  }

  function irregularWord(v, tense, p, alt) {
    switch (tense) {
      case 'present': return irrPresent(v, p);
      case 'preterite': return irrPreterite(v, p);
      case 'imperfect': return v.imperfect ? v.imperfect[p] : v.stem + ENDINGS.imperfect[v.type][p];
      case 'future': return (v.futStem || v.inf) + ENDINGS.future[p];
      case 'conditional': return (v.futStem || v.inf) + ENDINGS.conditional[p];
      case 'progressive': return irrGerund(v);
      case 'subjunctive': return irrSubjunctive(v, p);
      case 'subjImperfect': return irrSubjImperfect(v, p, alt);
      case 'imperative': return alt ? irrSubjunctive(v, p) : irrCommand(v, p, false);
      case 'imperativeNeg': return irrCommand(v, p, true);
      default: return irrParticiple(v);
    }
  }

  // Irregular forms are shown whole: there is no stem + ending to point at.
  function irregularParts(v, tense, p, alt) {
    const helpers = HELPERS[(alt && tense === 'subjPluperfect') ? 'subjPluperfectSe' : tense];
    const pre = helpers ? helpers[p] + ' ' : tense === 'imperativeNeg' ? 'no ' : '';
    return { pre, stem: '', ending: irregularWord(v, tense, p, alt) };
  }

  function irregularAlternatives(v, tense, p) {
    const hasAlt = tense === 'subjImperfect' || tense === 'subjPluperfect' || (tense === 'imperative' && p === 3 && v.letsGo);
    if (!hasAlt) return [];
    const part = irregularParts(v, tense, p, true);
    return [part.pre + part.ending];
  }

  // Every single word an irregular verb can turn into, without accents: fui is ser even though it starts with f.
  const families = {};
  function familyOf(v) {
    if (!families[v.inf]) {
      const words = new Set();
      for (const tense of TENSES) {
        for (let p = 0; p < 6; p++) {
          words.add(bare(irregularWord(v, tense, p, false)));
          words.add(bare(irregularWord(v, tense, p, true)));
        }
      }
      families[v.inf] = words;
    }
    return families[v.inf];
  }

  const KINDS = ['regular', 'irregular'];
  const KIND_LABELS = { regular: 'Regular', irregular: 'Irregular' };
  const IRREGULAR_TYPE = 'irr';

  function verbsFor(type, tense) {
    if (type === IRREGULAR_TYPE) return IRREGULAR_VERBS.filter((v) => !v.skip.includes(tense));
    return VERBS.filter((v) => typeOf(v.inf) === type && !(DEFS[tense].participle && IRREGULAR_PARTICIPLE.has(v.inf)));
  }

  // ---- English phrases -----------------------------------------------------

  const SUBJECTS = [
    [{ en: 'I' }],
    [{ en: 'You', note: 'tú' }],
    [{ en: 'He' }, { en: 'She' }, { en: 'Ana' }, { en: 'My brother' }],
    [{ en: 'We' }, { en: 'Ana and I' }],
    [{ en: 'They' }, { en: 'You all', note: 'ustedes' }, { en: 'My friends' }],
    [{ en: 'You all', note: 'vosotros' }],
  ];
  const COMMAND_NOTES = ['', 'tú', 'usted', '', 'ustedes', 'vosotros'];
  // In Spain ustedes is the formal "you all", so the phrase has to say which one is meant.
  const youNote = (note, region) => (region === 'spain' && note === 'ustedes' ? 'ustedes (formal)' : note);

  // What surrounds the verb in English so the tense can be read from the phrase.
  // cue: the Spanish words that come before the verb, shown when English alone cannot signal the mood.
  const tails = (...list) => list.map((tail) => ({ tail: ' ' + tail }));
  const leads = (...list) => list.map((lead) => ({ lead: lead + ' ' }));
  const FRAMES = {
    present: tails('every day', 'on weekends', 'every morning', 'a lot'),
    preterite: tails('yesterday', 'last night', 'last week', 'two days ago'),
    imperfect: [{}, ...leads('Back then,', 'Years ago,')],
    future: tails('tomorrow', 'next week', 'tonight', 'soon'),
    conditional: leads('With more time,', 'If possible,', 'In that case,'),
    progressive: tails('right now', 'at the moment', 'now'),
    perfect: tails('today', 'this week', 'already', 'many times'),
    pluperfect: [...leads('By then,', 'Before that,'), { tail: ' already' }],
    futurePerfect: tails('by tomorrow', 'by Friday', 'by then'),
    conditionalPerfect: leads('With more time,', 'In that case,', 'With more money,'),
    subjunctive: [
      { lead: "It's important that ", cue: 'Es importante que' },
      { lead: "It's possible that ", cue: 'Es posible que' },
      { lead: "It's good that ", cue: 'Es bueno que' },
    ],
    subjImperfect: [
      { lead: 'If ', tail: ', things would be different', cue: 'Si' },
      { lead: 'If ', tail: ', everything would change', cue: 'Si' },
    ],
    subjPerfect: [
      { lead: "It's possible that ", cue: 'Es posible que' },
      { lead: "It's good that ", cue: 'Es bueno que' },
      { lead: "It's strange that ", cue: 'Es raro que' },
    ],
    subjPluperfect: [
      { lead: 'If ', tail: ', things would have been different', cue: 'Si' },
      { lead: 'If ', tail: ', it would have been better', cue: 'Si' },
    ],
    imperative: [{}, { tail: ' now' }, { tail: ' today' }],
    imperativeNeg: [{}, { tail: ' now' }, { tail: ' today' }],
  };

  function thirdPerson(base) {
    if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + 'ies';
    if (/(s|sh|ch|x|z|o)$/.test(base)) return base + 'es';
    return base + 's';
  }

  // English verbs that double their last letter before -ing.
  const DOUBLED = new Set(['swim', 'run', 'win', 'forget', 'knit', 'admit', 'put', 'commit', 'omit', 'transmit', 'sip', 'split']);

  function ingForm(base) {
    if (DOUBLED.has(base)) return base + base.slice(-1) + 'ing';
    if (/[^e]e$/.test(base)) return base.slice(0, -1) + 'ing';
    return base + 'ing';
  }

  const BE = ['am', 'are', 'is', 'are', 'are', 'are'];
  const WAS = ['was', 'were', 'was', 'were', 'were', 'were'];
  const capital = (text) => text[0].toUpperCase() + text.slice(1);

  function englishVerb(verb, tense, person) {
    // Only the first word bends: "go out" gives "goes out", "going out".
    const [head, ...more] = verb.base.split(' ');
    const rest = more.length ? ' ' + more.join(' ') : '';
    const have = person === 2 ? 'has' : 'have';
    const presentForm = verb.be ? BE[person] : (person === 2 ? verb.s || thirdPerson(head) : head) + rest;
    switch (tense) {
      case 'present': case 'subjunctive': return presentForm;
      case 'preterite': return verb.be ? WAS[person] : verb.past;
      case 'subjImperfect': return verb.be ? 'were' : verb.past;
      case 'imperfect': return 'used to ' + verb.base;
      case 'future': return 'will ' + verb.base;
      case 'conditional': return 'would ' + verb.base;
      case 'progressive': return BE[person] + ' ' + ingForm(head) + rest;
      case 'perfect': case 'subjPerfect': return have + ' ' + verb.pp;
      case 'pluperfect': case 'subjPluperfect': return 'had ' + verb.pp;
      case 'futurePerfect': return 'will have ' + verb.pp;
      case 'conditionalPerfect': return 'would have ' + verb.pp;
      case 'imperative': return person === 3 ? "Let's " + verb.base : capital(verb.base);
      default: return person === 3 ? "Let's not " + verb.base : "Don't " + verb.base;
    }
  }

  function choose(list, rng) {
    return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  }

  function buildItem(cell, rng, region) {
    const { type, tense, person } = cell;
    const verb = choose(verbsFor(type, tense), rng);
    const frame = choose(FRAMES[tense], rng);
    const object = choose(verb.objects, rng);
    const lead = frame.lead || '';
    const split = parts(verb.inf, tense, person);
    const irregular = type === IRREGULAR_TYPE;

    let before = '';
    let note = youNote(COMMAND_NOTES[person], region);
    if (!isCommand(tense)) {
      const subject = choose(SUBJECTS[person], rng);
      // "I" and names keep their capital after a lead-in; "He", "We", "My…" do not.
      const keepsCapital = subject.en === 'I' || subject.en.startsWith('Ana');
      const who = lead && !keepsCapital ? subject.en[0].toLowerCase() + subject.en.slice(1) : subject.en;
      before = lead + who + ' ';
      note = youNote(subject.note || '', region);
    }
    return {
      inf: verb.inf, type, tense, person, irregular,
      answer: split.pre + split.stem + split.ending,
      alternatives: alternatives(verb.inf, tense, person),
      pre: split.pre, stem: split.stem, ending: split.ending,
      before,
      verb: englishVerb(verb, tense, person),
      after: ' ' + object + (frame.tail || '') + (isCommand(tense) ? '!' : '.'),
      note,
      cue: frame.cue || '',
    };
  }

  // ---- Marking -------------------------------------------------------------

  // Words people naturally type in front of the verb. They are not what is being tested.
  const LEAD_WORDS = /^(que|si|no|yo|tú|tu|él|el|ella|usted|ustedes|nosotros|nosotras|ellos|ellas)\s+/;

  function clean(text) {
    let out = String(text).normalize('NFC').toLowerCase().replace(/[.,!¡?¿]/g, ' ').replace(/\s+/g, ' ').trim();
    while (LEAD_WORDS.test(out)) out = out.replace(LEAD_WORDS, '');
    return out;
  }

  function bare(text) {
    return text.normalize('NFD').replace(/[\u0300-\u0301]/g, '').normalize('NFC');
  }

  // 'correct'   exactly right
  // 'accent'    right letters, wrong or missing accent
  // 'otherVerb' a different verb than the one intended, and the hint was not showing
  // 'wrong'     the intended verb in the wrong form (or any miss once the hint is showing)
  function check(input, item, hintShown) {
    const typed = clean(input);
    if (!typed) return 'empty';
    const accepted = [item.answer, ...(item.alternatives || [])].map(clean);
    if (accepted.includes(typed)) return 'correct';
    if (accepted.some((answer) => bare(answer) === bare(typed))) return 'accent';
    const verbStem = bare(item.inf.slice(0, -2));
    const family = IRREGULAR[item.inf] ? familyOf(IRREGULAR[item.inf]) : null;
    const usesVerb = bare(typed).split(' ').some((word) => (family
      ? family.has(word) || (verbStem.length > 1 && word.startsWith(verbStem))
      : word.startsWith(verbStem)));
    if (!hintShown && !usesVerb) return 'otherVerb';
    return 'wrong';
  }

  // ---- What to ask next ----------------------------------------------------

  const START_WEIGHT = 3;
  const MAX_WEIGHT = 12;

  function keyOf(cell) {
    return cell.type + '|' + cell.tense + '|' + cell.person;
  }

  function weightOf(cells, key) {
    return cells[key] ? cells[key].w : START_WEIGHT;
  }

  function grade(cells, key, right, hintUsed) {
    const cell = cells[key] || (cells[key] = { seen: 0, right: 0, w: START_WEIGHT });
    cell.seen += 1;
    if (right) {
      cell.right += 1;
      if (!hintUsed) cell.w = Math.max(1, cell.w - 1);
    } else {
      cell.w = Math.min(MAX_WEIGHT, cell.w + 3);
    }
    return cell;
  }

  // kinds: which verbs are in play, 'regular' and/or 'irregular'. Irregular verbs share one cell per
  // tense and person (type 'irr'), weighted to come up as often as the three regular types together.
  function pickCell(cells, tenses, lastKey, rng, region, kinds) {
    const enabled = TENSES.filter((t) => tenses.includes(t));
    const wanted = KINDS.filter((k) => (kinds || ['regular']).includes(k));
    const types = [];
    if (wanted.includes('regular') || !wanted.length) types.push(...TYPES);
    if (wanted.includes('irregular')) types.push(IRREGULAR_TYPE);
    const pool = [];
    let total = 0;
    for (const tense of enabled.length ? enabled : ['present']) {
      for (const type of types) {
        for (const person of personsOf(tense, region)) {
          const cell = { type, tense, person };
          const key = keyOf(cell);
          if (key === lastKey) continue;
          const w = weightOf(cells, key) * (type === IRREGULAR_TYPE ? TYPES.length : 1);
          pool.push([cell, w]);
          total += w;
        }
      }
    }
    let roll = rng() * total;
    for (const [cell, w] of pool) {
      roll -= w;
      if (roll < 0) return cell;
    }
    return pool[pool.length - 1][0];
  }

  // ---- What each tense is for ----------------------------------------------
  // why: the one-line reason shown after an answer.

  const TENSE_GUIDE = {
    present: {
      why: 'now, or a habit',
      use: 'What happens now, and habits.',
      clues: 'every day, on weekends, always, now',
      examples: [
        ['Hablo español.', 'I speak Spanish.'],
        ['Comemos a las dos.', 'We eat at two.'],
      ],
    },
    preterite: {
      why: 'done and finished at a known time',
      use: 'A finished action in the past. It happened, at a time you can point to, and it is over.',
      clues: 'yesterday, last night, last week, two days ago, in 2020',
      examples: [
        ['Ayer compré pan.', 'Yesterday I bought bread.'],
        ['Vivieron dos años en Madrid.', 'They lived in Madrid for two years. (They no longer do.)'],
      ],
      regional: {
        latam: 'The preterite is also the usual choice for things that happened today: "Hoy comí pescado."',
        spain: 'Things that happened today or this week usually take the present perfect instead: "Hoy he comido pescado."',
      },
    },
    imperfect: {
      why: 'used to, or background in the past',
      use: 'Past habits and background: "used to" and "was doing". No clear start or end.',
      clues: 'used to, back then, always, every summer, as a kid',
      examples: [
        ['De niño, nadaba cada día.', 'As a kid, I used to swim every day.'],
        ['Ana cocinaba cuando llamaste.', 'Ana was cooking when you called. (cocinaba is the background, llamaste is the preterite event.)'],
      ],
    },
    future: {
      why: 'will happen',
      use: 'What will happen. In everyday talk "voy a hablar" (I am going to speak) is just as common.',
      clues: 'will, tomorrow, next week, soon',
      examples: [
        ['Mañana hablaré con Ana.', 'Tomorrow I will speak with Ana.'],
        ['Viviremos cerca de la playa.', 'We will live near the beach.'],
      ],
    },
    conditional: {
      why: 'would happen',
      use: 'What would happen, if something else were true.',
      clues: 'would, with more time, in that case',
      examples: [
        ['Con más tiempo, viajaría a México.', 'With more time, I would travel to Mexico.'],
        ['Comerían en casa.', 'They would eat at home.'],
      ],
    },
    progressive: {
      why: 'in progress right now',
      use: 'An action in progress at this moment. The right form of estar, then the verb with -ando (-ar) or -iendo (-er, -ir).',
      clues: 'am / is / are doing, right now, at the moment',
      examples: [
        ['Estoy cocinando.', 'I am cooking.'],
        ['Están comiendo en casa.', 'They are eating at home.'],
      ],
    },
    perfect: {
      why: 'has happened, and it still matters now',
      use: 'Something that has happened in a stretch of time that is not over (today, this week, in your life). The present of haber, then the verb with -ado (-ar) or -ido (-er, -ir).',
      clues: 'have / has done, today, this week, already, ever, never',
      examples: [
        ['Hoy he comido pescado.', 'Today I have eaten fish.'],
        ['¿Has visitado el museo?', 'Have you visited the museum?'],
      ],
      regional: {
        latam: 'People often say this with the preterite instead: "Hoy comí pescado." Both are understood everywhere.',
        spain: 'This is the everyday tense for anything in a stretch of time that is not over: today, this week, this year.',
      },
    },
    pluperfect: {
      why: 'had happened before another past moment',
      use: 'Something that had already happened before another moment in the past. The imperfect of haber (había), then -ado / -ido.',
      clues: 'had done, by then, before that, already',
      examples: [
        ['Ya habíamos comido cuando llamaste.', 'We had already eaten when you called.'],
        ['Ana había vivido en Madrid.', 'Ana had lived in Madrid.'],
      ],
    },
    futurePerfect: {
      why: 'will have happened by some point',
      use: 'Something that will be finished by a point in the future. The future of haber (habré), then -ado / -ido.',
      clues: 'will have done, by tomorrow, by Friday, by then',
      examples: [
        ['Para el viernes, habré limpiado la casa.', 'By Friday, I will have cleaned the house.'],
        ['Habrán comido antes de las dos.', 'They will have eaten before two.'],
      ],
    },
    conditionalPerfect: {
      why: 'would have happened',
      use: 'What would have happened, but did not. The conditional of haber (habría), then -ado / -ido.',
      clues: 'would have done',
      examples: [
        ['Con más tiempo, habría viajado a México.', 'With more time, I would have traveled to Mexico.'],
        ['Habríamos ayudado.', 'We would have helped.'],
      ],
    },
    subjunctive: {
      why: 'after a wish, doubt, feeling or opinion + que',
      use: 'Not a time but a mood. After a wish, doubt, feeling or opinion followed by "que", the next verb swaps its vowel: -ar verbs take e, -er and -ir verbs take a.',
      clues: 'quiero que, espero que, es importante que, es posible que, ojalá',
      examples: [
        ['Quiero que hables con Ana.', 'I want you to speak with Ana.'],
        ['Es importante que comamos bien.', "It's important that we eat well."],
      ],
    },
    subjImperfect: {
      why: 'an unreal "if", or a past wish',
      use: 'The past of the subjunctive. Used after "si" for things that are not real, and after wishes or doubts in the past. Take the ellos preterite (hablaron), drop -ron, add -ra. The -se form (hablase) means the same and is accepted too.',
      clues: 'si ... (if ... would), quería que, era importante que',
      examples: [
        ['Si hablara español, viajaría a México.', 'If I spoke Spanish, I would travel to Mexico.'],
        ['Ana quería que compráramos pan.', 'Ana wanted us to buy bread.'],
      ],
    },
    subjPerfect: {
      why: 'a doubt or feeling about something that has happened',
      use: 'The same triggers as the present subjunctive, about something that has already happened. The subjunctive of haber (haya), then -ado / -ido.',
      clues: 'es posible que, espero que, es bueno que + have / has done',
      examples: [
        ['Es posible que hayan llamado.', "It's possible that they have called."],
        ['Espero que hayas comido.', 'I hope you have eaten.'],
      ],
    },
    subjPluperfect: {
      why: 'an unreal "if" about the past',
      use: 'What had not happened, imagined otherwise. Hubiera, then -ado / -ido. Often paired with the conditional perfect. Hubiese means the same and is accepted too.',
      clues: 'si ... (if ... had done), ojalá',
      examples: [
        ['Si hubiera estudiado, habría comprendido la lección.', 'If I had studied, I would have understood the lesson.'],
        ['Ojalá hubieras llamado.', 'I wish you had called.'],
      ],
    },
    imperative: {
      why: 'telling someone to do it',
      use: 'Commands. For tú, use the él form of the present (habla, come). For usted, ustedes and nosotros ("let\'s"), use the present subjunctive (hable, hablen, hablemos).',
      clues: "an order or request, let's",
      examples: [
        ['¡Habla con Ana!', 'Speak with Ana! (to one friend)'],
        ['¡Comamos!', "Let's eat!"],
      ],
      regional: {
        latam: 'To several people, always use the ustedes form: "¡Hablen!"',
        spain: 'To several friends, use vosotros: swap the -r of the infinitive for -d (hablad, comed, vivid). Ustedes (hablen) is formal.',
      },
    },
    imperativeNeg: {
      why: 'telling someone not to do it',
      use: 'Negative commands are "no" plus the present subjunctive, for everyone, tú included (no hables, no comas).',
      clues: "don't, let's not",
      examples: [
        ['¡No hables!', "Don't speak! (to one friend)"],
        ['No abran las ventanas.', "Don't open the windows. (to several people)"],
      ],
      regional: {
        spain: 'To several friends, use vosotros here too: no habléis, no comáis, no abráis.',
      },
    },
  };

  const api = {
    TENSES, TENSE_LABELS, TENSE_GUIDE, GROUPS, BASIC_TENSES, TYPES, PERSON_LABELS, VERBS,
    REGIONS, REGION_LABELS, REGION_NOTES, IRREGULAR_VERBS, KINDS, KIND_LABELS, IRREGULAR_TYPE,
    groupOf, personsOf, personLabel, howOf, isCommand, cellOf, verbsFor,
    conjugate, parts, alternatives, thirdPerson, ingForm, buildItem, check,
    keyOf, weightOf, grade, pickCell,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VerbCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
