import { themeFor } from './advent-calendar.js';
import { cardArt, cardDesigns } from './theme-art-v4.js';
import { wrapCardText } from './card-type.js';

const serif = '"Noto Serif TC", "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';
const sans = '"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const cardWidth = 1080;
const cardHeight = 1600;
const artworkInset = 68;
const artworkSize = cardWidth - artworkInset * 2;
const artworkBottom = artworkInset + artworkSize;

function boxLabel({ day, trial }) {
  return trial ? '' : `2026 年 12 月 ${day} 日`;
}

export function shareText(box) {
  const { card, day } = box;
  const page = new URL('.', window.location.href);
  return [
    ['今天不當超人', boxLabel(box)].filter(Boolean).join('｜'),
    `${themeFor(day).name} · ${card.label}`,
    `「${card.title}」`,
    card.body,
    page.href,
  ].join('\n');
}

function strokeLine(context, left, right, y) {
  context.beginPath();
  context.moveTo(left, y);
  context.lineTo(right, y);
  context.stroke();
}

function paintCard(context, image, box, theme) {
  const { ink, paper, trim, motif } = cardDesigns[theme.id];
  const { card } = box;
  context.fillStyle = ink;
  context.fillRect(0, 0, cardWidth, cardHeight);
  context.fillStyle = paper;
  context.fillRect(38, 38, cardWidth - 76, cardHeight - 76);
  context.strokeStyle = trim;
  context.lineWidth = 2;
  context.strokeRect(53, 53, cardWidth - 106, cardHeight - 106);
  context.drawImage(image, artworkInset, artworkInset, artworkSize, artworkSize);

  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `700 26px ${sans}`;
  const caption = [boxLabel(box), theme.name, card.label].filter(Boolean).join('  /  ');
  context.fillText(caption, 540, artworkBottom + 47, 820);

  context.font = `32px ${serif}`;
  const ornamentY = artworkBottom + 90;
  context.fillText(motif, 540, ornamentY);
  strokeLine(context, 458, 509, ornamentY);
  strokeLine(context, 571, 622, ornamentY);

  const measure = (text) => context.measureText(text).width;
  const titleFont = `800 57px ${serif}`;
  const bodyFont = `400 36px ${sans}`;
  context.font = titleFont;
  const titleLines = wrapCardText(card.title, 828, measure);
  context.font = bodyFont;
  const bodyLines = wrapCardText(card.body, 800, measure);
  const titleHeight = titleLines.length * 68;
  const textHeight = titleHeight + (bodyLines.length - 1) * 49;
  const titleTop = artworkBottom + 150 + Math.max(0, (235 - textHeight) * .32);

  context.font = titleFont;
  titleLines.forEach((line, index) => context.fillText(line, 540, titleTop + index * 68));
  context.font = bodyFont;
  bodyLines.forEach((line, index) => context.fillText(line, 540, titleTop + titleHeight + index * 49));

  strokeLine(context, 184, 896, artworkBottom + 432);
  context.font = `700 28px ${serif}`;
  context.fillText('今天不當超人｜聖誕 × 跨年倒數盲盒', 540, artworkBottom + 485, 820);
}

export async function downloadCard(box) {
  const theme = themeFor(box.day);
  const image = new Image();
  image.src = cardArt(theme.id, box.card.type, box.card.id);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  paintCard(canvas.getContext('2d'), image, box, theme);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Unable to export PNG');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `after-work-club-${box.trial ? 'trial' : `2026-12-${String(box.day).padStart(2, '0')}`}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
