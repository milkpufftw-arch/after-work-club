import {
  daysUntilStart, openCard, phaseFor, statusFor, storedCard, taipeiDate, themeFor,
} from './advent-calendar.js';
import { themes } from './card-content.js';
import { cardArt, cardDesigns, trialDraw } from './theme-art-v4.js';
import { renderCardText } from './card-type.js';
import { downloadCard, shareText } from './card-export-v4.js';

const find = (id) => document.getElementById(id);
const grid = find('calendar-days');
const heroButton = find('hero-button');
const dialog = find('box-dialog');
const boxTitle = find('box-title');
const boxBody = find('box-body');
const boxEffect = find('box-effect');
const boxActions = find('box-actions');
const boxMessage = find('box-message');
const trialControls = find('trial-controls');
const trialTheme = find('trial-theme');
const shareFallback = find('share-fallback');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ornaments = { 24: '✧', 25: '❅', 31: '✷' };
const openingTitle = '今天的下班小驚喜';
const openingPrompt = '辛苦啦！來看看今天抽到什麼。';
const specialMessages = {
  eve: '✧ 平安夜快樂，今晚好好休息吧！',
  christmas: '❅ 聖誕快樂！今天也有一份小禮物給你。',
  finale: '✷ 恭喜你完成 2026 年度生存挑戰！',
};
const statusLabels = { today: '今日可開', available: '可補開', opened: '已拆封', locked: '未解鎖' };

const sessionCards = new Map();
const storage = {
  getItem(key) {
    try {
      return localStorage.getItem(key) ?? sessionCards.get(key);
    } catch {
      find('storage-warning').hidden = false;
      return sessionCards.get(key);
    }
  },
  setItem(key, value) {
    sessionCards.set(key, value);
    try {
      localStorage.setItem(key, value);
    } catch {
      find('storage-warning').hidden = false;
    }
  },
};

const dayButtons = Array.from({ length: 31 }, (_, index) => {
  const day = index + 1;
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.day = day;
  button.innerHTML = `
    <span class="day-number" aria-hidden="true">${String(day).padStart(2, '0')}</span>
    <span class="day-icon" aria-hidden="true"></span>
    <span class="day-ornament" aria-hidden="true">${ornaments[day] ?? '✧'}</span>
    <span class="day-status" aria-hidden="true"></span>`;
  button.addEventListener('click', () => openOfficial(day, button));
  item.append(button);
  grid.append(item);
  return button;
});

for (const theme of themes) {
  trialTheme.add(new Option(theme.name, theme.id));
}
trialTheme.value = 'survival';
const trialArtHistory = new Map();

let currentDate;
let currentBox;
let opener;
let revealTimer;
let opening = false;

function render(date = taipeiDate()) {
  currentDate = date;
  const phase = phaseFor(date);
  const day = Number(date.slice(-2));
  const opened = phase === 'active' && storedCard(day, storage);
  find('hero-button-label').textContent = {
    before: '試拆一個盲盒',
    active: opened ? '查看今日卡片' : '拆開今日盲盒',
    after: '回到倒數日曆',
  }[phase];
  find('hero-status').textContent = {
    before: `距第一格解鎖還有 ${daysUntilStart(date)} 天`,
    active: opened ? '今天的快樂已領取，明天再來玩！' : '台灣時間，每日午夜解鎖',
    after: '活動已結束，31 格都可補開',
  }[phase];

  dayButtons.forEach((button, index) => {
    const boxDay = index + 1;
    const status = statusFor(boxDay, date, storedCard(boxDay, storage));
    button.className = `day ${status}`;
    button.disabled = status === 'locked';
    button.setAttribute('aria-label', `12 月 ${boxDay} 日，${themeFor(boxDay).name}，${statusLabels[status]}`);
    if (phase === 'active' && day === boxDay) button.setAttribute('aria-current', 'date');
    else button.removeAttribute('aria-current');
    const icon = button.querySelector('.day-icon');
    icon.className = `day-icon ${status === 'locked' ? 'lock-icon' : status === 'opened' ? '' : 'gift-icon'}`;
    icon.textContent = status === 'opened' ? '✓' : '';
    button.querySelector('.day-status').textContent = statusLabels[status];
  });
}

heroButton.addEventListener('click', () => {
  const date = taipeiDate();
  const phase = phaseFor(date);
  if (phase === 'before') openTrial(heroButton);
  else if (phase === 'active') openOfficial(Number(date.slice(-2)), heroButton);
  else {
    const first = dayButtons.find((button) => button.classList.contains('available')) ?? dayButtons[0];
    first.focus({ preventScroll: true });
    grid.scrollIntoView({ block: 'start' });
  }
});

document.querySelectorAll('[data-trial]').forEach((button) => {
  button.addEventListener('click', () => openTrial(button));
});
find('trial-again').addEventListener('click', () => openTrial());
trialTheme.addEventListener('change', () => openTrial());

function openTrial(trigger) {
  const theme = themes.find(({ id }) => id === trialTheme.value);
  const { card, history } = trialDraw(theme, trialArtHistory.get(theme.id));
  trialArtHistory.set(theme.id, history);
  showBox({ day: theme.first, card, trial: true }, trigger, true);
}

async function openOfficial(day, trigger) {
  if (opening) return;
  opening = true;
  try {
    const draw = () => {
      const date = taipeiDate();
      const previous = storedCard(day, storage);
      const card = openCard(day, date, storage);
      render(date);
      if (card) showBox({ day, card, trial: false }, trigger, !previous);
    };
    if (navigator.locks) await navigator.locks.request(`after-work-club-2026-12-${day}`, draw);
    else draw();
  } finally {
    opening = false;
  }
}

function showBox(box, trigger, animate) {
  clearTimeout(revealTimer);
  currentBox = box;
  const theme = themeFor(box.day);
  dialog.dataset.theme = theme.id;
  const { ink, paper, trim, motif } = cardDesigns[theme.id];
  dialog.style.setProperty('--card-ink', ink);
  dialog.style.setProperty('--card-paper', paper);
  dialog.style.setProperty('--card-trim', trim);
  find('box-art').src = cardArt(theme.id, box.card.type, box.card.id);
  find('box-motif').textContent = motif;
  boxMessage.textContent = '';
  shareFallback.hidden = true;
  boxActions.hidden = true;
  trialControls.hidden = !box.trial;
  const note = find('box-note');
  const extra = find('box-extra');
  if (note) note.hidden = true;
  extra.hidden = true;
  boxEffect.replaceChildren();
  find('box-meta').textContent = box.trial
    ? theme.name
    : `12 月 ${box.day} 日 / ${theme.name}`;
  renderCardText(boxTitle, openingTitle);
  renderCardText(boxBody, openingPrompt);
  if (!dialog.open) {
    opener = trigger;
    dialog.showModal();
  }

  const reveal = () => {
    dialog.classList.remove('unwrapping');
    renderCardText(boxTitle, box.card.title);
    renderCardText(boxBody, box.card.body);
    find('box-meta').textContent += ` / ${box.card.label}`;
    if (note) note.hidden = false;
    renderCardText(extra, specialMessages[theme.id] ?? '');
    extra.hidden = !extra.textContent;
    boxActions.hidden = false;
    boxMessage.textContent = `拆到「${box.card.title}」，${box.card.body}`;
    boxMessage.classList.add('announce-only');
    if (animate && !reducedMotion.matches) sprinkle(theme.id);
  };

  if (animate && !reducedMotion.matches) {
    dialog.classList.remove('unwrapping');
    void dialog.offsetWidth;
    dialog.classList.add('unwrapping');
    revealTimer = setTimeout(reveal, 540);
  } else reveal();
}

function sprinkle(theme) {
  const symbols = { eve: ['✦', '✧'], christmas: ['❅', '❄', '·'], finale: ['✷', '✦', '·'] };
  const glyphs = symbols[theme] ?? ['✧', '·'];
  const count = symbols[theme] ? 34 : 13;
  for (let index = 0; index < count; index++) {
    const dot = document.createElement('span');
    dot.className = 'particle';
    dot.textContent = glyphs[index % glyphs.length];
    dot.style.setProperty('--x', `${theme === 'finale' ? 22 + (index % 3) * 28 : 3 + Math.random() * 92}%`);
    dot.style.setProperty('--y', `${theme === 'finale' ? 25 + (index % 2) * 23 : 5 + Math.random() * 74}%`);
    dot.style.setProperty('--size', `${10 + Math.random() * 15}px`);
    dot.style.setProperty('--delay', `${Math.random() * .48}s`);
    dot.style.setProperty('--dx', `${Math.cos(index) * 86}px`);
    dot.style.setProperty('--dy', `${Math.sin(index) * 76}px`);
    boxEffect.append(dot);
  }
}

dialog.addEventListener('close', () => {
  clearTimeout(revealTimer);
  dialog.classList.remove('unwrapping');
  currentBox = undefined;
  opener?.focus({ preventScroll: true });
  opener = undefined;
});

function announce(message) {
  boxMessage.classList.remove('announce-only');
  boxMessage.textContent = message;
}

find('download-card').addEventListener('click', async () => {
  const box = currentBox;
  try {
    await downloadCard(box);
    if (currentBox === box) announce('已送出卡片圖片下載。');
  } catch {
    if (currentBox === box) announce('目前無法產生圖片，可以先用文字分享。');
  }
});

find('share-card').addEventListener('click', async () => {
  const box = currentBox;
  const text = shareText(box);
  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare({ text }))) {
      await navigator.share({ title: '今天不當超人', text });
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (currentBox === box) announce('分享文字已複製。');
  } catch {
    if (currentBox !== box) return;
    shareFallback.hidden = false;
    const input = find('share-text');
    input.value = text;
    input.focus();
    input.select();
    announce('已選取分享文字，可以直接複製。');
  }
});

function refreshDate() {
  const date = taipeiDate();
  if (date !== currentDate) render(date);
}

window.addEventListener('storage', () => render());
window.addEventListener('pageshow', refreshDate);
document.addEventListener('visibilitychange', refreshDate);
setInterval(refreshDate, 1000);
render();
