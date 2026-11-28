export const cardDesigns = {
  survival: { ink: '#24483b', paper: '#f8f1db', trim: '#ab8a52', motif: '✧' },
  office: { ink: '#682e3b', paper: '#f5e5df', trim: '#b57878', motif: '✥' },
  dispatch: { ink: '#214c52', paper: '#e7f0ea', trim: '#709b96', motif: '❖' },
  eve: { ink: '#67432c', paper: '#fbedd2', trim: '#b39454', motif: '✦' },
  christmas: { ink: '#76383a', paper: '#fff0e2', trim: '#b7795e', motif: '❅' },
  milestone: { ink: '#50502f', paper: '#f4ead5', trim: '#9a8853', motif: '✺' },
  finale: { ink: '#293753', paper: '#eeebeb', trim: '#9a829a', motif: '✷' },
};

export function cardArt(themeId) {
  return new URL(`./assets/card-illustrations/${themeId}.webp`, import.meta.url).href;
}
