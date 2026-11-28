import { drawTrialCard } from './artwork-cycle.js';
import { cardArt as baseCardArt, cardDesigns } from './theme-art-v2.js';

export { cardDesigns };

const featuredIllustrations = {
  'survival-19': 'survival-record-cat',
  'survival-21': 'survival-black-cat',
  'survival-23': 'survival-blanket-hamster',
  'office-1': 'office-squirrel',
  'office-9': 'office-envelope-cat',
  'office-22': 'office-paperclip-octopus',
  'dispatch-9': 'dispatch-lights-cat',
  'dispatch-14': 'dispatch-gift-cat',
  'dispatch-26': 'dispatch-chipmunk',
  'eve-17': 'eve-pajama-cat',
  'eve-23': 'eve-lantern-deer',
  'eve-24': 'eve-white-cat',
  'christmas-5': 'christmas-snowman',
  'christmas-22': 'christmas-cookie-bear',
  'christmas-25': 'christmas-gingerbread-cat',
  'milestone-13': 'milestone-snack-squirrel',
  'milestone-17': 'milestone-album-cat',
  'milestone-26': 'milestone-calendar-rabbit',
  'finale-23': 'finale-countdown-squirrel',
  'finale-25': 'finale-red-scarf-bear',
  'finale-26': 'finale-sleepy-cat',
};

export function cardArt(themeId, cardType, cardId) {
  const scene = featuredIllustrations[cardId];
  if (!scene) return baseCardArt(themeId, cardType);
  return new URL(`./assets/card-illustrations/${scene}.webp`, import.meta.url).href;
}

export function trialDraw(theme, history = [], random = Math.random) {
  const artworkFor = (card) => cardArt(theme.id, card.type, card.id);
  return drawTrialCard(theme.cards, artworkFor, history, random);
}
