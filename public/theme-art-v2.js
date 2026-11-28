export const cardDesigns = {
  survival: { ink: '#24483b', paper: '#f8f1db', trim: '#ab8a52', motif: '✧' },
  office: { ink: '#682e3b', paper: '#f5e5df', trim: '#b57878', motif: '✥' },
  dispatch: { ink: '#214c52', paper: '#e7f0ea', trim: '#709b96', motif: '❖' },
  eve: { ink: '#67432c', paper: '#fbedd2', trim: '#b39454', motif: '✦' },
  christmas: { ink: '#76383a', paper: '#fff0e2', trim: '#b7795e', motif: '❅' },
  milestone: { ink: '#50502f', paper: '#f4ead5', trim: '#9a8853', motif: '✺' },
  finale: { ink: '#293753', paper: '#eeebeb', trim: '#9a829a', motif: '✷' },
};

const artGroups = {
  humor: 'humor',
  achievement: 'humor',
  coupon: 'life',
  idea: 'life',
  guardian: 'cozy',
  oracle: 'cozy',
  blessing: 'cozy',
  warm: 'cozy',
};

const themedIllustrations = {
  survival: { humor: 'survival-humor', life: 'survival-life' },
  office: { life: 'office-life', cozy: 'office-cozy' },
  dispatch: { life: 'dispatch-life', cozy: 'dispatch-cozy' },
  eve: { humor: 'eve-humor', life: 'eve-life' },
  christmas: { humor: 'christmas-humor', life: 'christmas-life' },
  milestone: { life: 'milestone-life', cozy: 'milestone-cozy' },
  finale: { humor: 'finale-humor', life: 'finale-life' },
};

export function cardArt(themeId, cardType) {
  const filename = themedIllustrations[themeId]?.[artGroups[cardType]] ?? themeId;
  return new URL(`./assets/card-illustrations/${filename}.webp`, import.meta.url).href;
}

export function trialDraw(theme, history = [], random = Math.random) {
  const { id, cards } = theme;
  const unseen = cards.filter((card) => !history.includes(cardArt(id, card.type)));
  const last = history.at(-1);
  const afterReset = unseen.length ? history : [];
  const eligible = unseen.length ? unseen : cards.filter((card) => cardArt(id, card.type) !== last);
  const pool = eligible.length ? eligible : cards;
  const card = pool[Math.floor(random() * pool.length)];
  return { card, history: [...afterReset, cardArt(id, card.type)] };
}
