import { readFileSync } from 'node:fs';
import { wrapCardText } from '../public/card-type.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, daysUntilStart, openCard, phaseFor, randomCard, statusFor, taipeiDate, themeFor } from '../public/advent-calendar.js';
import { themes } from '../public/card-content.js';
import { cardArt, trialDraw } from '../public/theme-art-v3.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: values.get.bind(values), setItem: values.set.bind(values) };
}

test('Taipei boundaries and countdown use local dates', () => {
  assert.equal(taipeiDate(new Date('2026-11-30T15:59:59Z')), '2026-11-30');
  assert.equal(taipeiDate(new Date('2026-11-30T16:00:00Z')), '2026-12-01');
  assert.equal(taipeiDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.equal(daysUntilStart('2026-11-28'), 3);
  assert.equal(daysUntilStart('2026-12-01'), 0);
  assert.equal(phaseFor('2026-11-30'), 'before');
  assert.equal(phaseFor('2026-12-01'), 'active');
  assert.equal(phaseFor('2026-12-31'), 'active');
  assert.equal(phaseFor('2027-01-01'), 'after');
});

test('all 31 dates unlock only at or after their scheduled midnight', () => {
  for (let day = 1; day <= 31; day++) {
    const today = dateKey(day);
    const yesterday = day === 1 ? '2026-11-30' : dateKey(day - 1);
    assert.equal(statusFor(day, yesterday), 'locked');
    assert.equal(statusFor(day, today), 'today');
    assert.equal(statusFor(day, '2027-01-01'), 'available');
  }
});

test('formal draw is random on first opening, stable by date, and rejects locked dates', () => {
  const storage = memoryStorage();
  assert.equal(openCard(2, dateKey(1), storage), null);
  assert.equal(openCard(0, dateKey(1), storage), null);
  const first = openCard(1, dateKey(4), storage, () => 0);
  assert.equal(first, themeFor(1).cards[0]);
  assert.equal(openCard(1, dateKey(4), storage, () => .999), first);
  assert.equal(statusFor(1, dateKey(4), first), 'opened');
  assert.equal(openCard(2, '2027-01-01', storage, () => .999), themeFor(2).cards.at(-1));
  assert.equal(openCard(1, dateKey(4), memoryStorage(), () => .999), themeFor(1).cards.at(-1));
  assert.equal(randomCard(31, () => .999), themeFor(31).cards.at(-1));
});

test('seven complete pools cover 31 dates with unique content and editorial mix', () => {
  assert.deepEqual(themes.map(({ first, last }) => [first, last]), [[1, 7], [8, 14], [15, 23], [24, 24], [25, 25], [26, 30], [31, 31]]);
  const all = themes.flatMap(({ cards }) => cards);
  for (const { cards } of themes) {
    assert.equal(cards.length, 32);
    assert.ok(cards.every(({ title, body }) => title && body));
    const count = (types) => cards.filter(({ type }) => types.includes(type)).length;
    assert.equal(count(['humor', 'achievement']), 13);
    assert.equal(count(['coupon', 'idea']), 8);
    assert.equal(count(['guardian']), 6);
    assert.equal(count(['oracle', 'blessing', 'warm']), 5);
  }
  assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
  assert.equal(new Set(all.map(({ title }) => title)).size, all.length);
  assert.equal(new Set(all.map(({ body }) => body)).size, all.length);
});

test('card text keeps terminal punctuation, paired quotes and Latin words on the correct line', () => {
  const measure = (text) => [...text].length;
  assert.deepEqual(wrapCardText('甲乙丙丁。', 4, measure), ['甲乙丙', '丁。']);
  assert.deepEqual(wrapCardText('甲乙丙丁？！」', 5, measure), ['甲乙丙', '丁？！」']);
  assert.deepEqual(wrapCardText('甲乙丙「丁戊」', 4, measure), ['甲乙丙', '「丁戊」']);
  assert.deepEqual(wrapCardText('甲乙 Merry', 5, measure), ['甲乙', 'Merry']);
  assert.deepEqual(wrapCardText('甲乙丙丁戊己庚辛壬。', 8, measure), ['甲乙丙丁戊己庚', '辛壬。']);
});

test('each published legacy artwork URL keeps the complete illustration', () => {
  for (const { id } of themes) {
    const legacy = new URL(`../public/assets/cards/${id}.webp`, import.meta.url);
    const canonical = new URL(`../public/assets/card-illustrations/${id}.webp`, import.meta.url);
    assert.deepEqual(readFileSync(legacy), readFileSync(canonical), id);
  }
});

test('card illustrations match the card category and trial cycles through all seven', () => {
  for (const theme of themes) {
    const paths = new Set(theme.cards.map((card) => cardArt(theme.id, card.type, card.id)));
    assert.equal(paths.size, 7, theme.id);
    assert.ok(paths.has(cardArt(theme.id)));
    for (const path of paths) assert.ok(readFileSync(new URL(path)).length > 0, path);

    let history;
    const drawn = [];
    for (let pull = 0; pull < 14; pull++) {
      const next = trialDraw(theme, history, () => 0);
      history = next.history;
      drawn.push(cardArt(theme.id, next.card.type, next.card.id));
    }
    assert.equal(new Set(drawn.slice(0, 7)).size, 7);
    assert.equal(new Set(drawn.slice(7)).size, 7);
    assert.notEqual(drawn[6], drawn[7]);
  }
});
