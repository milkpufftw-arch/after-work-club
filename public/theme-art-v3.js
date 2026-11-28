import { drawTrialCard } from './artwork-cycle.js';
import { cardArt as baseCardArt, cardDesigns } from './theme-art-v2.js';

export { cardDesigns };

const featuredIllustrations = {
  'survival-21': 'survival-black-cat',
  'office-1': 'office-squirrel',
  'dispatch-14': 'dispatch-gift-cat',
  'eve-24': 'eve-white-cat',
  'christmas-5': 'christmas-snowman',
  'milestone-13': 'milestone-snack-squirrel',
  'finale-23': 'finale-countdown-squirrel',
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
