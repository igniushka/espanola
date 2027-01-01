import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../core.js');

const first = () => 0;
const item = (type, tense, person, rng = first) => C.buildItem({ type, tense, person }, rng);

test('conjugates the simple tenses', () => {
  assert.equal(C.conjugate('hablar', 'present', 0), 'hablo');
  assert.equal(C.conjugate('hablar', 'present', 1), 'hablas');
  assert.equal(C.conjugate('comer', 'present', 3), 'comemos');
  assert.equal(C.conjugate('vivir', 'present', 3), 'vivimos');
  assert.equal(C.conjugate('trabajar', 'imperfect', 4), 'trabajaban');
  assert.equal(C.conjugate('hablar', 'imperfect', 3), 'hablábamos');
  assert.equal(C.conjugate('beber', 'imperfect', 0), 'bebía');
  assert.equal(C.conjugate('comprar', 'preterite', 1), 'compraste');
  assert.equal(C.conjugate('hablar', 'preterite', 2), 'habló');
  assert.equal(C.conjugate('escribir', 'preterite', 4), 'escribieron');
  assert.equal(C.conjugate('comer', 'preterite', 0), 'comí');
  assert.equal(C.conjugate('hablar', 'future', 3), 'hablaremos');
  assert.equal(C.conjugate('vivir', 'future', 0), 'viviré');
  assert.equal(C.conjugate('comer', 'conditional', 4), 'comerían');
});

test('conjugates the two-word tenses', () => {
  assert.equal(C.conjugate('hablar', 'progressive', 0), 'estoy hablando');
  assert.equal(C.conjugate('comer', 'progressive', 4), 'están comiendo');
  assert.equal(C.conjugate('vivir', 'progressive', 2), 'está viviendo');
  assert.equal(C.conjugate('hablar', 'perfect', 0), 'he hablado');
  assert.equal(C.conjugate('comer', 'perfect', 3), 'hemos comido');
  assert.equal(C.conjugate('vivir', 'pluperfect', 1), 'habías vivido');
  assert.equal(C.conjugate('hablar', 'pluperfect', 3), 'habíamos hablado');
  assert.equal(C.conjugate('comer', 'futurePerfect', 0), 'habré comido');
  assert.equal(C.conjugate('vivir', 'futurePerfect', 4), 'habrán vivido');
  assert.equal(C.conjugate('hablar', 'conditionalPerfect', 2), 'habría hablado');
});

test('conjugates the subjunctive', () => {
  assert.equal(C.conjugate('hablar', 'subjunctive', 0), 'hable');
  assert.equal(C.conjugate('comer', 'subjunctive', 1), 'comas');
  assert.equal(C.conjugate('vivir', 'subjunctive', 3), 'vivamos');
  assert.equal(C.conjugate('hablar', 'subjImperfect', 0), 'hablara');
  assert.equal(C.conjugate('hablar', 'subjImperfect', 3), 'habláramos');
  assert.equal(C.conjugate('comer', 'subjImperfect', 4), 'comieran');
  assert.equal(C.conjugate('vivir', 'subjImperfect', 3), 'viviéramos');
  assert.deepEqual(C.alternatives('hablar', 'subjImperfect', 3), ['hablásemos']);
  assert.deepEqual(C.alternatives('comer', 'subjImperfect', 1), ['comieses']);
  assert.equal(C.conjugate('comer', 'subjPerfect', 4), 'hayan comido');
  assert.equal(C.conjugate('hablar', 'subjPluperfect', 3), 'hubiéramos hablado');
  assert.deepEqual(C.alternatives('vivir', 'subjPluperfect', 0), ['hubiese vivido']);
  assert.deepEqual(C.alternatives('hablar', 'present', 0), []);
});

test('conjugates commands, with no yo form', () => {
  assert.deepEqual(C.personsOf('imperative'), [1, 2, 3, 4]);
  assert.deepEqual(C.personsOf('imperativeNeg'), [1, 2, 3, 4]);
  assert.deepEqual([1, 2, 3, 4].map((p) => C.conjugate('hablar', 'imperative', p)), ['habla', 'hable', 'hablemos', 'hablen']);
  assert.deepEqual([1, 2, 3, 4].map((p) => C.conjugate('comer', 'imperative', p)), ['come', 'coma', 'comamos', 'coman']);
  assert.deepEqual([1, 2, 3, 4].map((p) => C.conjugate('vivir', 'imperative', p)), ['vive', 'viva', 'vivamos', 'vivan']);
  assert.deepEqual([1, 2, 3, 4].map((p) => C.conjugate('hablar', 'imperativeNeg', p)),
    ['no hables', 'no hable', 'no hablemos', 'no hablen']);
  assert.equal(C.conjugate('abrir', 'imperativeNeg', 4), 'no abran');
  assert.equal(C.personLabel('imperative', 2), 'usted');
  assert.equal(C.personLabel('present', 2), 'él / ella');
});

test('splits a form into helper, stem and ending', () => {
  assert.deepEqual(C.parts('hablar', 'preterite', 0), { pre: '', stem: 'habl', ending: 'é' });
  assert.deepEqual(C.parts('comer', 'future', 1), { pre: '', stem: 'comer', ending: 'ás' });
  assert.deepEqual(C.parts('vivir', 'perfect', 0), { pre: 'he ', stem: 'viv', ending: 'ido' });
  assert.deepEqual(C.cellOf('ar', 'perfect', 3), { pre: 'hemos', ending: 'ado', whole: false });
  assert.deepEqual(C.cellOf('er', 'future', 0), { pre: '', ending: 'é', whole: true });
  assert.equal(C.cellOf('ar', 'imperative', 0), null);
});

test('english helper forms', () => {
  assert.equal(C.thirdPerson('study'), 'studies');
  assert.equal(C.thirdPerson('watch'), 'watches');
  assert.equal(C.thirdPerson('wash'), 'washes');
  assert.equal(C.thirdPerson('teach'), 'teaches');
  assert.equal(C.thirdPerson('buy'), 'buys');
  assert.equal(C.thirdPerson('speak'), 'speaks');
  assert.equal(C.ingForm('swim'), 'swimming');
  assert.equal(C.ingForm('run'), 'running');
  assert.equal(C.ingForm('dance'), 'dancing');
  assert.equal(C.ingForm('argue'), 'arguing');
  assert.equal(C.ingForm('study'), 'studying');
  assert.equal(C.ingForm('travel'), 'traveling');
});

test('every verb is regular and has what a phrase needs', () => {
  assert.ok(C.VERBS.length >= 30);
  for (const type of C.TYPES) {
    assert.ok(C.VERBS.filter((v) => v.inf.endsWith(type)).length >= 8, type);
    assert.ok(C.verbsFor(type, 'perfect').length >= 8, type + ' participles');
  }
  for (const v of C.VERBS) {
    assert.match(v.inf, /(ar|er|ir)$/);
    assert.doesNotMatch(v.inf, /(car|gar|zar|ger|gir|cer|cir|guir|uir)$/, v.inf + ' would change spelling');
    assert.ok(v.base && v.past && v.pp && v.objects.length >= 2, v.inf);
  }
});

test('haber tenses never use a verb with an irregular participle', () => {
  const irregular = ['escribir', 'abrir', 'romper', 'descubrir', 'describir', 'imprimir'];
  for (const tense of ['perfect', 'pluperfect', 'futurePerfect', 'conditionalPerfect', 'subjPerfect', 'subjPluperfect']) {
    for (const type of C.TYPES) {
      for (const v of C.verbsFor(type, tense)) assert.ok(!irregular.includes(v.inf), v.inf);
    }
  }
  assert.ok(C.verbsFor('ir', 'present').some((v) => v.inf === 'escribir'));
  assert.ok(C.verbsFor('ir', 'progressive').some((v) => v.inf === 'escribir'));
});

test('builds a phrase whose answer matches the cell, for every tense', () => {
  assert.equal(C.TENSES.length, 16);
  for (const tense of C.TENSES) {
    for (const type of C.TYPES) {
      for (const person of C.personsOf(tense)) {
        for (let n = 0; n < 12; n++) {
          const it = item(type, tense, person, Math.random);
          assert.equal(it.type, type);
          assert.ok(it.inf.endsWith(type));
          assert.equal(it.answer, C.conjugate(it.inf, tense, person));
          assert.equal(it.pre + it.stem + it.ending, it.answer);
          assert.ok(it.verb.length > 0);
          const phrase = it.before + it.verb + it.after;
          assert.match(phrase, /^[A-Z].*[.!]$/, phrase);
          assert.doesNotMatch(phrase, /\s{2,}|undefined|\s[,.!]/, phrase);
          assert.equal(C.check(it.answer, it, false), 'correct');
          for (const alt of it.alternatives) assert.equal(C.check(alt, it, false), 'correct');
        }
      }
    }
  }
});

test('english verb form follows tense and subject', () => {
  const he = item('ar', 'present', 2);
  assert.equal(he.verb, C.thirdPerson(C.VERBS.find((v) => v.inf === he.inf).base));
  assert.match(item('er', 'imperfect', 0).verb, /^used to /);
  assert.match(item('ir', 'future', 3).verb, /^will /);
  assert.match(item('ir', 'conditional', 3).verb, /^would /);
  assert.equal(item('ar', 'progressive', 0).verb, 'am speaking');
  assert.equal(item('ar', 'progressive', 2).verb, 'is speaking');
  assert.equal(item('ar', 'perfect', 2).verb, 'has spoken');
  assert.equal(item('ar', 'perfect', 4).verb, 'have spoken');
  assert.equal(item('ar', 'pluperfect', 0).verb, 'had spoken');
  assert.equal(item('ar', 'futurePerfect', 0).verb, 'will have spoken');
  assert.equal(item('ar', 'conditionalPerfect', 0).verb, 'would have spoken');
});

test('subjunctive phrases carry the Spanish cue', () => {
  const wish = item('ar', 'subjunctive', 2);
  assert.equal(wish.before + wish.verb + wish.after, "It's important that he speaks with Ana.");
  assert.equal(wish.cue, 'Es importante que');
  const unreal = item('ar', 'subjImperfect', 0);
  assert.equal(unreal.before + unreal.verb + unreal.after, 'If I spoke with Ana, things would be different.');
  assert.equal(unreal.cue, 'Si');
  const past = item('er', 'subjPluperfect', 3);
  assert.equal(past.before + past.verb + past.after, 'If we had eaten fish, things would have been different.');
  assert.equal(item('ar', 'present', 0).cue, '');
});

test('command phrases say who is being told', () => {
  const tu = item('ar', 'imperative', 1);
  assert.equal(tu.before + tu.verb + tu.after, 'Speak with Ana!');
  assert.equal(tu.note, 'tú');
  assert.equal(tu.answer, 'habla');
  assert.equal(item('ar', 'imperative', 2).note, 'usted');
  const us = item('ar', 'imperative', 3);
  assert.equal(us.verb, "Let's speak");
  assert.equal(us.answer, 'hablemos');
  const dont = item('ar', 'imperativeNeg', 4);
  assert.equal(dont.before + dont.verb + dont.after, "Don't speak with Ana!");
  assert.equal(dont.note, 'ustedes');
  assert.equal(dont.answer, 'no hablen');
  assert.equal(item('ar', 'imperativeNeg', 3).verb, "Let's not speak");
});

test('"you" phrases say which you', () => {
  assert.equal(item('ar', 'present', 1).note, 'tú');
  const notes = new Set();
  for (let i = 0; i < 60; i++) notes.add(item('ar', 'present', 4, Math.random).note);
  assert.ok(notes.has('ustedes'));
});

test('checks answers', () => {
  const it = item('ar', 'preterite', 0);
  assert.equal(it.answer, 'hablé');
  assert.equal(C.check('hablé', it, false), 'correct');
  assert.equal(C.check('  Yo HABLÉ ', it, false), 'correct');
  assert.equal(C.check('hable', it, false), 'accent');
  assert.equal(C.check('hable\u0301', it, false), 'correct');
  assert.equal(C.check('hablaste', it, false), 'wrong');
  assert.equal(C.check('zzzé', it, false), 'otherVerb');
  assert.equal(C.check('zzzé', it, true), 'wrong');
  assert.equal(C.check('', it, false), 'empty');
});

test('checks two-word answers and the words around them', () => {
  const perfect = item('ar', 'perfect', 0);
  assert.equal(C.check('he hablado', perfect, false), 'correct');
  assert.equal(C.check('Yo  he   hablado.', perfect, false), 'correct');
  assert.equal(C.check('ha hablado', perfect, false), 'wrong');
  assert.equal(C.check('hablado', perfect, false), 'wrong');
  assert.equal(C.check('he dicho', perfect, false), 'otherVerb');
  const progressive = item('ar', 'progressive', 2);
  assert.equal(C.check('esta hablando', progressive, false), 'accent');
  const wish = item('ar', 'subjunctive', 1);
  assert.equal(C.check('que tú hables', wish, false), 'correct');
  const unreal = item('ar', 'subjImperfect', 3);
  assert.equal(C.check('si habláramos', unreal, false), 'correct');
  assert.equal(C.check('hablásemos', unreal, false), 'correct');
  assert.equal(C.check('hablaramos', unreal, false), 'accent');
  const dont = item('ar', 'imperativeNeg', 1);
  assert.equal(C.check('no hables', dont, false), 'correct');
  assert.equal(C.check('hables', dont, false), 'correct');
  assert.equal(C.check('no hablas', dont, false), 'wrong');
});

test('picks only enabled tenses and avoids repeating the last cell', () => {
  const cells = {};
  for (let i = 0; i < 200; i++) {
    const cell = C.pickCell(cells, ['present'], 'ar|present|0', Math.random);
    assert.equal(cell.tense, 'present');
    assert.notEqual(C.keyOf(cell), 'ar|present|0');
  }
  for (let i = 0; i < 200; i++) {
    const cell = C.pickCell(cells, ['imperative', 'imperativeNeg'], null, Math.random);
    assert.notEqual(cell.person, 0);
  }
});

test('missed cells get heavier, known cells lighter', () => {
  const cells = {};
  const key = 'er|preterite|2';
  const start = C.weightOf(cells, key);
  C.grade(cells, key, false, false);
  assert.ok(C.weightOf(cells, key) > start);
  assert.deepEqual([cells[key].seen, cells[key].right], [1, 0]);
  for (let i = 0; i < 30; i++) C.grade(cells, key, true, false);
  assert.equal(C.weightOf(cells, key), 1);
  const hinted = 'ir|future|0';
  C.grade(cells, hinted, true, true);
  assert.equal(C.weightOf(cells, hinted), start);
});

test('heavier cells are picked more often', () => {
  const cells = {};
  for (let i = 0; i < 4; i++) C.grade(cells, 'ir|present|3', false, false);
  let hits = 0;
  for (let i = 0; i < 3000; i++) {
    if (C.keyOf(C.pickCell(cells, ['present'], null, Math.random)) === 'ir|present|3') hits++;
  }
  assert.ok(hits > 3000 / 15 * 2, String(hits));
});

test('every tense has a group, a recipe and a guide whose examples it can explain', () => {
  assert.deepEqual(C.GROUPS, ['Simple tenses', 'Two-word tenses', 'Subjunctive', 'Commands']);
  for (const tense of C.BASIC_TENSES) assert.ok(C.TENSES.includes(tense));
  for (const tense of C.TENSES) {
    assert.ok(C.GROUPS.includes(C.groupOf(tense)), tense);
    assert.ok(C.howOf(tense) && C.TENSE_LABELS[tense], tense);
    const guide = C.TENSE_GUIDE[tense];
    assert.ok(guide.why && guide.use && guide.clues, tense);
    assert.ok(guide.examples.length >= 2, tense);
    for (const [spanish, english] of guide.examples) assert.ok(spanish && english, tense);
  }
});

test('Latin America never asks vosotros, Spain does', () => {
  assert.deepEqual(C.REGIONS, ['latam', 'spain']);
  assert.deepEqual(C.personsOf('present'), [0, 1, 2, 3, 4]);
  assert.deepEqual(C.personsOf('present', 'latam'), [0, 1, 2, 3, 4]);
  assert.deepEqual(C.personsOf('present', 'spain'), [0, 1, 2, 3, 5, 4]);
  assert.deepEqual(C.personsOf('imperative', 'spain'), [1, 2, 3, 5, 4]);
  const cells = {};
  const seen = { latam: new Set(), spain: new Set() };
  for (const region of C.REGIONS) {
    for (let i = 0; i < 600; i++) seen[region].add(C.pickCell(cells, C.TENSES, null, Math.random, region).person);
  }
  assert.ok(!seen.latam.has(5));
  assert.ok(seen.spain.has(5));
  for (let i = 0; i < 300; i++) assert.notEqual(C.pickCell(cells, C.TENSES, null, Math.random).person, 5);
});

test('conjugates vosotros in every tense', () => {
  const forms = (inf) => Object.fromEntries(C.TENSES.map((t) => [t, C.conjugate(inf, t, 5)]));
  assert.deepEqual(forms('hablar'), {
    present: 'habláis', preterite: 'hablasteis', imperfect: 'hablabais', future: 'hablaréis', conditional: 'hablaríais',
    progressive: 'estáis hablando', perfect: 'habéis hablado', pluperfect: 'habíais hablado',
    futurePerfect: 'habréis hablado', conditionalPerfect: 'habríais hablado',
    subjunctive: 'habléis', subjImperfect: 'hablarais', subjPerfect: 'hayáis hablado', subjPluperfect: 'hubierais hablado',
    imperative: 'hablad', imperativeNeg: 'no habléis',
  });
  assert.deepEqual(forms('comer'), {
    present: 'coméis', preterite: 'comisteis', imperfect: 'comíais', future: 'comeréis', conditional: 'comeríais',
    progressive: 'estáis comiendo', perfect: 'habéis comido', pluperfect: 'habíais comido',
    futurePerfect: 'habréis comido', conditionalPerfect: 'habríais comido',
    subjunctive: 'comáis', subjImperfect: 'comierais', subjPerfect: 'hayáis comido', subjPluperfect: 'hubierais comido',
    imperative: 'comed', imperativeNeg: 'no comáis',
  });
  assert.equal(C.conjugate('vivir', 'present', 5), 'vivís');
  assert.equal(C.conjugate('vivir', 'preterite', 5), 'vivisteis');
  assert.equal(C.conjugate('vivir', 'subjunctive', 5), 'viváis');
  assert.equal(C.conjugate('vivir', 'imperative', 5), 'vivid');
  assert.deepEqual(C.alternatives('hablar', 'subjImperfect', 5), ['hablaseis']);
  assert.deepEqual(C.alternatives('comer', 'subjPluperfect', 5), ['hubieseis comido']);
  assert.equal(C.personLabel('present', 5), 'vosotros');
  assert.equal(C.personLabel('imperative', 5), 'vosotros');
  assert.deepEqual(C.cellOf('ar', 'imperative', 5), { pre: '', ending: 'ad', whole: false });
});

test('Spain phrases say which "you all" is meant', () => {
  for (const tense of C.TENSES) {
    for (const type of C.TYPES) {
      for (const person of C.personsOf(tense, 'spain')) {
        for (let n = 0; n < 8; n++) {
          const it = C.buildItem({ type, tense, person }, Math.random, 'spain');
          assert.equal(it.answer, C.conjugate(it.inf, tense, person));
          const phrase = it.before + it.verb + it.after;
          assert.match(phrase, /^[A-Z].*[.!]$/, phrase);
          assert.doesNotMatch(phrase, /\s{2,}|undefined|\s[,.!]/, phrase);
          assert.equal(C.check(it.answer, it, false), 'correct');
          if (person === 5) assert.equal(it.note, 'vosotros');
          if (person === 4) assert.ok(['', 'ustedes (formal)'].includes(it.note), it.note);
        }
      }
    }
  }
  const friends = C.buildItem({ type: 'ar', tense: 'present', person: 5 }, () => 0, 'spain');
  assert.equal(friends.before + friends.verb + friends.after, 'You all speak with Ana every day.');
  assert.equal(friends.answer, 'habláis');
  const go = C.buildItem({ type: 'ar', tense: 'imperative', person: 5 }, () => 0, 'spain');
  assert.equal(go.before + go.verb + go.after, 'Speak with Ana!');
  assert.equal(go.answer, 'hablad');
  const latam = new Set();
  for (let i = 0; i < 80; i++) latam.add(C.buildItem({ type: 'ar', tense: 'present', person: 4 }, Math.random, 'latam').note);
  assert.deepEqual([...latam].sort(), ['', 'ustedes']);
});

test('regions have labels, notes and guide remarks', () => {
  for (const region of C.REGIONS) assert.ok(C.REGION_LABELS[region] && C.REGION_NOTES[region], region);
  assert.ok(C.TENSE_GUIDE.perfect.regional.latam && C.TENSE_GUIDE.perfect.regional.spain);
  assert.ok(C.TENSE_GUIDE.preterite.regional.latam && C.TENSE_GUIDE.preterite.regional.spain);
  assert.match(C.TENSE_GUIDE.imperative.regional.spain, /hablad/);
});

test('the verb list is large, unique and its English forms are spelled right', () => {
  assert.ok(C.VERBS.length >= 95, String(C.VERBS.length));
  assert.equal(new Set(C.VERBS.map((v) => v.inf)).size, C.VERBS.length);
  assert.equal(new Set(C.VERBS.map((v) => v.base)).size, C.VERBS.length);
  for (const v of C.VERBS) {
    assert.doesNotMatch(v.inf, /[aeiou](er|ir)$/, v.inf + ' has a vowel stem');
    assert.doesNotMatch(v.inf, /(ll|ñ)(er|ir)$/, v.inf);
  }
  const ing = Object.fromEntries(['win', 'forget', 'knit', 'admit', 'use', 'owe', 'carry', 'fix', 'sew', 'enter', 'drive']
    .map((b) => [b, C.ingForm(b)]));
  assert.deepEqual(ing, {
    win: 'winning', forget: 'forgetting', knit: 'knitting', admit: 'admitting', use: 'using', owe: 'owing',
    carry: 'carrying', fix: 'fixing', sew: 'sewing', enter: 'entering', drive: 'driving',
  });
  const s3 = ['carry', 'cry', 'fix', 'finish', 'polish', 'use', 'owe'].map(C.thirdPerson);
  assert.deepEqual(s3, ['carries', 'cries', 'fixes', 'finishes', 'polishes', 'uses', 'owes']);
  assert.equal(C.conjugate('cambiar', 'present', 0), 'cambio');
  assert.equal(C.conjugate('tejer', 'preterite', 2), 'tejió');
  assert.equal(C.conjugate('pulir', 'progressive', 0), 'estoy puliendo');
  assert.equal(C.conjugate('manejar', 'subjunctive', 1), 'manejes');
});
