export function drawTrialCard(cards, artworkFor, history, random) {
  const unseen = cards.filter((card) => !history.includes(artworkFor(card)));
  const last = history.at(-1);
  const afterReset = unseen.length ? history : [];
  const eligible = unseen.length ? unseen : cards.filter((card) => artworkFor(card) !== last);
  const pool = eligible.length ? eligible : cards;
  const card = pool[Math.floor(random() * pool.length)];
  return { card, history: [...afterReset, artworkFor(card)] };
}
