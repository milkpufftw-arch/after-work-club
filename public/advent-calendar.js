import { themes } from './card-content.js';

export const STORAGE_PREFIX = 'after-work-club/2026-12/';
export const startDate = '2026-12-01';
export const endDate = '2026-12-31';
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function taipeiDate(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export const dateKey = (day) => `2026-12-${String(day).padStart(2, '0')}`;
export const themeFor = (day) => themes.find(({ first, last }) => day >= first && day <= last);
export const phaseFor = (date) => date < startDate ? 'before' : date > endDate ? 'after' : 'active';

export function daysUntilStart(date) {
  return Math.max(0, (Date.parse(startDate) - Date.parse(date)) / 86_400_000);
}

export function statusFor(day, date, card) {
  const key = dateKey(day);
  if (key > date) return 'locked';
  if (card) return 'opened';
  return key === date ? 'today' : 'available';
}

export function storedCard(day, storage) {
  const id = storage.getItem(STORAGE_PREFIX + dateKey(day));
  return themeFor(day)?.cards.find((card) => card.id === id);
}

export function randomCard(day, random = Math.random) {
  const cards = themeFor(day).cards;
  return cards[Math.floor(random() * cards.length)];
}

export function openCard(day, date, storage, random = Math.random) {
  if (!Number.isInteger(day) || !themeFor(day) || dateKey(day) > date) return null;
  const previous = storedCard(day, storage);
  if (previous) return previous;
  const card = randomCard(day, random);
  storage.setItem(STORAGE_PREFIX + dateKey(day), card.id);
  return card;
}
