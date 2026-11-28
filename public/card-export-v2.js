import { themeFor } from './advent-calendar.js';
import { cardArt, cardDesigns } from './theme-art-v2.js';
import { wrapCardText } from './card-type.js';

const serif = '"Noto Serif TC", "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';
const sans = '"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

function boxLabel({ day, trial }) {
  return trial ? '試玩模式' : `2026 年 12 月 ${day} 日`;
}

export function shareText(box) {
  const { card, day } = box;
  const page = new URL('.', window.location.href);
  return [
    `今天不當超人｜${boxLabel(box)}`,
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
  context.fillRect(0, 0, 1080, 1200);
  context.fillStyle = paper;
  context.fillRect(38, 38, 1004, 1124);
  context.strokeStyle = trim;
  context.lineWidth = 2;
  context.strokeRect(53, 53, 974, 1094);
  const artSize = 531;
  const artLeft = (1080 - artSize) / 2;
  context.fillStyle = ink;
  context.fillRect(68, 68, 944, artSize);
  context.drawImage(image, artLeft, 68, artSize, artSize);

  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `700 26px ${sans}`;
  context.fillText(`${boxLabel(box)}  /  ${theme.name}  /  ${card.label}`, 540, 646, 820);

  context.font = `32px ${serif}`;
  context.fillText(motif, 540, 689);
  strokeLine(context, 458, 509, 689);
  strokeLine(context, 571, 622, 689);

  const measure = (text) => context.measureText(text).width;
  const titleFont = `800 57px ${serif}`;
  const bodyFont = `400 36px ${sans}`;
  context.font = titleFont;
  const titleLines = wrapCardText(card.title, 828, measure);
  context.font = bodyFont;
  const bodyLines = wrapCardText(card.body, 800, measure);
  const titleHeight = titleLines.length * 68;
  const textHeight = titleHeight + (bodyLines.length - 1) * 49;
  const titleTop = 749 + Math.max(0, (235 - textHeight) * .32);

  context.font = titleFont;
  titleLines.forEach((line, index) => context.fillText(line, 540, titleTop + index * 68));
  context.font = bodyFont;
  bodyLines.forEach((line, index) => context.fillText(line, 540, titleTop + titleHeight + index * 49));

  strokeLine(context, 184, 896, 1031);
  context.font = `700 28px ${serif}`;
  context.fillText('今天不當超人｜聖誕 × 跨年倒數盲盒', 540, 1084, 820);
}

export async function downloadCard(box) {
  const theme = themeFor(box.day);
  const image = new Image();
  image.src = cardArt(theme.id, box.card.type);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1200;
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
