import { themeFor } from './calendar.js';

const art = new URL('./assets/winter-fox.webp', import.meta.url);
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

function linesFor(context, text, maxWidth) {
  const parts = [];
  let line = '';
  for (const character of text) {
    if (line && context.measureText(line + character).width > maxWidth) {
      parts.push(line);
      line = '';
    }
    line += character;
  }
  if (line) parts.push(line);
  return parts;
}

export async function downloadCard(box) {
  const image = new Image();
  image.src = art.href;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1200;
  const context = canvas.getContext('2d');
  context.fillStyle = '#193d32';
  context.fillRect(0, 0, 1080, 1200);
  context.fillStyle = '#fff5e4';
  context.fillRect(42, 42, 996, 1116);
  context.strokeStyle = '#af905e';
  context.lineWidth = 2;
  context.strokeRect(61, 61, 958, 1078);
  const cropHeight = Math.floor(image.naturalWidth / 2.3);
  const cropTop = Math.round((image.naturalHeight - cropHeight) * .76);
  context.drawImage(image, 0, cropTop, image.naturalWidth, cropHeight, 82, 82, 916, 398);

  const { card, day } = box;
  context.textAlign = 'center';
  context.fillStyle = '#853b36';
  context.font = '700 23px Georgia';
  context.fillText('✦  AFTER WORK CLUB  /  DECEMBER 2026', 540, 535);
  context.font = `700 24px ${sans}`;
  context.fillText(`${boxLabel(box)}  /  ${themeFor(day).name}  /  ${card.label}`, 540, 592, 840);
  context.fillStyle = '#193d32';
  context.font = `800 59px ${serif}`;
  context.fillText(card.title, 540, 701, 840);
  context.fillStyle = '#554939';
  context.font = `400 33px ${sans}`;
  linesFor(context, card.body, 770).forEach((line, index) => context.fillText(line, 540, 786 + index * 51));
  context.strokeStyle = '#ba9f6b';
  context.beginPath();
  context.moveTo(435, 977);
  context.lineTo(645, 977);
  context.stroke();
  context.fillStyle = '#193d32';
  context.font = `700 27px ${serif}`;
  context.fillText('今天不當超人｜聖誕 × 跨年倒數盲盒', 540, 1057, 840);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Unable to export PNG');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `after-work-club-${box.trial ? 'trial' : `2026-12-${String(day).padStart(2, '0')}`}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
