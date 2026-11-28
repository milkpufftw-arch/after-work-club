import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const date = (day) => new Date(`2026-12-${String(day).padStart(2, '0')}T04:00:00Z`);
const dayButton = (page, day) => page.locator(`[data-day="${day}"]`);
const shownCard = (page) => page.locator('#box-title');
const actions = (page) => page.locator('#box-actions');

async function visit(page, time) {
  await page.clock.setFixedTime(time);
  await page.goto('/');
}

async function closeBox(page) {
  await page.getByRole('button', { name: '關閉盲盒' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('prelaunch locks all dates and trial remains isolated', async ({ page }) => {
  await visit(page, new Date('2026-11-30T15:59:00Z'));
  await expect(page.locator('.day:disabled')).toHaveCount(31);
  await expect(page.getByRole('status').first()).toHaveText(/還有 1 天/);
  const button = page.getByRole('button', { name: '試拆一個盲盒' });
  const openingCopy = await button.evaluate((element) => {
    element.click();
    return [
      document.querySelector('#box-title').textContent,
      document.querySelector('#box-body').textContent,
      getComputedStyle(document.querySelector('#box-art')).visibility,
    ];
  });
  expect(openingCopy).toEqual(['今天的下班小驚喜', '辛苦啦！來看看今天抽到什麼。', 'hidden']);
  await expect(actions(page)).toBeVisible();
  await expect(page.locator('#box-art')).toHaveCSS('visibility', 'visible');
  await page.getByLabel('試玩主題').selectOption('finale');
  await expect(page.locator('#box-extra')).toHaveText('✷ 恭喜你完成 2026 年度生存挑戰！');
  await page.getByRole('button', { name: '再試拆一次' }).click();
  await expect(actions(page)).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await closeBox(page);
  await expect(button).toBeFocused();
});

test('Taipei midnight automatically unlocks the next box in an open tab', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T15:59:55Z') });
  await page.goto('/');
  await expect(dayButton(page, 1)).toBeDisabled();
  await page.clock.fastForward(6000);
  await expect(dayButton(page, 1)).toBeEnabled();
  await expect(dayButton(page, 1)).toHaveAttribute('aria-current', 'date');
  await expect(dayButton(page, 2)).toBeDisabled();
});

test('formal opening survives reload and past dates can be filled in', async ({ page }) => {
  await visit(page, date(15));
  await expect(page.locator('.day:not(:disabled)')).toHaveCount(15);
  await expect(dayButton(page, 16)).toBeDisabled();
  const today = page.getByRole('button', { name: '拆開今日盲盒' });
  await today.click();
  await expect(actions(page)).toBeVisible();
  await expect(page.locator('#box-note')).toHaveText('這是今天專屬於你的小禮物。');
  const first = await shownCard(page).innerText();
  const firstArt = await page.locator('#box-art').getAttribute('src');
  await page.reload();
  await expect(page.locator('#hero-status')).toHaveText('今天的快樂已領取，明天再來玩！');
  await page.getByRole('button', { name: '查看今日卡片' }).click();
  await expect(shownCard(page)).toHaveText(first);
  await expect(page.locator('#box-art')).toHaveAttribute('src', firstArt);
  await closeBox(page);
  await dayButton(page, 3).click();
  await expect(actions(page)).toBeVisible();
  await expect(dayButton(page, 3)).toHaveAccessibleName(/已拆封/);
  expect(await page.evaluate(() => localStorage.length)).toBe(2);
});

test('finished event retains all days and three special holiday effects', async ({ page }) => {
  await visit(page, new Date('2027-01-01T01:00:00Z'));
  await expect(page.locator('.day:not(:disabled)')).toHaveCount(31);
  await expect(page.getByText('活動已結束，31 格都可補開')).toBeVisible();
  for (const [day, theme, effect, message] of [
    [24, 'eve', 'sparkle', '✧ 平安夜快樂，今晚好好休息吧！'],
    [25, 'christmas', 'snowfall', '❅ 聖誕快樂！今天也有一份小禮物給你。'],
    [31, 'finale', 'firework', '✷ 恭喜你完成 2026 年度生存挑戰！'],
  ]) {
    await dayButton(page, day).click();
    await expect(actions(page)).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('#box-extra')).toHaveText(message);
    await expect(page.locator('.particle').first()).toHaveCSS('animation-name', effect);
    await closeBox(page);
  }
});

test('PNG download has valid dimensions and native share receives the card', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => .76;
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...bounds) {
      window.cardArtDraw = { source: [image.naturalWidth, image.naturalHeight], url: image.src, bounds };
      return drawImage.call(this, image, ...bounds);
    };
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async (data) => { window.sharedCard = data; } });
  });
  await visit(page, date(25));
  await dayButton(page, 25).click();
  await expect(actions(page)).toBeVisible();
  const pendingDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載卡片圖片' }).click();
  const download = await pendingDownload;
  const png = await fs.readFile(await download.path());
  await expect(shownCard(page)).toHaveText('薑餅貓咪');
  expect(download.suggestedFilename()).toBe('after-work-club-2026-12-25.png');
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1600]);
  expect(png.length).toBeGreaterThan(45_000);
  const { source, url, bounds } = await page.evaluate(() => window.cardArtDraw);
  expect(url).toContain('/assets/card-illustrations/christmas-gingerbread-cat.webp');
  await expect(page.locator('#box-art')).toHaveAttribute('src', url);
  expect(source[0]).toBe(source[1]);
  expect(bounds).toEqual([68, 68, 944, 944]);
  await page.getByRole('button', { name: '分享文字' }).click();
  const title = await shownCard(page).innerText();
  await expect.poll(() => page.evaluate(() => window.sharedCard?.text)).toContain(title);
  const text = await page.evaluate(() => window.sharedCard.text);
  expect(text).toMatch(/聖誕節限定/);
  expect(text).toMatch(/2026 年 12 月 25 日/);
});

test('trial uses matching character art and keeps the trial label off shared cards', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => window.artworkRoll ?? .69;
    window.pngText = [];
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.pngText.push(text);
      return fillText.call(this, text, ...args);
    };
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async ({ text }) => { window.sharedTrial = text; } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, date(1));
  await page.getByRole('button', { name: '試玩盲盒' }).click();
  await page.getByLabel('試玩主題').selectOption('finale');
  await expect(shownCard(page)).toHaveText('倒數松鼠');
  await expect(page.locator('#box-meta')).toHaveText('年度通關限定 / 可愛守護獸');
  await expect(page.locator('#box-art')).toHaveAttribute('src', /finale-countdown-squirrel\.webp$/);

  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載卡片圖片' }).click();
  expect((await pending).suggestedFilename()).toBe('after-work-club-trial.png');
  const text = await page.evaluate(() => window.pngText);
  expect(text).toContain('年度通關限定  /  可愛守護獸');
  expect(text.join(' ')).not.toContain('試玩模式');

  await page.getByRole('button', { name: '分享文字' }).click();
  const shared = await page.evaluate(() => window.sharedTrial);
  expect(shared).toContain('倒數松鼠');
  expect(shared).not.toContain('試玩模式');

  await page.evaluate(() => { window.artworkRoll = .67; });
  await page.getByLabel('試玩主題').selectOption('christmas');
  await expect(shownCard(page)).toHaveText('餅乾國王北極熊');
  await expect(page.locator('#box-art')).toHaveAttribute('src', /christmas-cookie-bear\.webp$/);
});

test('clipboard fallback and manual copy both expose the full share text', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(text) {
          if (window.denyClipboard) throw new Error('Write denied');
          window.clipboardText = text;
        },
      },
    });
  });
  await visit(page, date(1));
  await dayButton(page, 1).click();
  await page.getByRole('button', { name: '分享文字' }).click();
  await expect(page.getByText('分享文字已複製。')).toBeVisible();
  const copied = await page.evaluate(() => window.clipboardText);
  expect(copied).toContain(await shownCard(page).innerText());
  await page.evaluate(() => { window.denyClipboard = true; });
  await page.getByRole('button', { name: '分享文字' }).click();
  const textArea = page.getByLabel('選取並複製分享文字');
  await expect(textArea).toHaveValue(copied);
  await expect(textArea).toBeFocused();
});

test('responsive layout, keyboard close, reduced motion and WCAG checks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await visit(page, date(24));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  const accessibility = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect((await accessibility()).violations).toEqual([]);
  await page.getByRole('button', { name: '拆開今日盲盒' }).focus();
  await page.keyboard.press('Enter');
  await expect(actions(page)).toBeVisible();
  await expect(page.locator('.particle')).toHaveCount(0);
  await expect(page.locator('#box-extra')).toBeVisible();
  expect((await accessibility()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: '查看今日卡片' })).toBeFocused();
  expect(errors).toEqual([]);
});

test('concurrent same-date openings in two tabs retain the same first card', async ({ page, context }) => {
  const other = await context.newPage();
  await page.addInitScript(() => { Math.random = () => 0; });
  await other.addInitScript(() => { Math.random = () => .99; });
  await Promise.all([visit(page, date(12)), visit(other, date(12))]);
  await Promise.all([dayButton(page, 12).click(), dayButton(other, 12).click()]);
  await Promise.all([expect(actions(page)).toBeVisible(), expect(actions(other)).toBeVisible()]);
  await expect(shownCard(other)).toHaveText(await shownCard(page).innerText());
});

test('site assets and share link work below a GitHub Pages-style path', async ({ page }) => {
  await page.route('**/after-work-club/**', async (route) => {
    const original = new URL(route.request().url());
    original.pathname = original.pathname.replace('/after-work-club/', '/');
    await route.fulfill({ response: await route.fetch({ url: original.href }) });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async ({ text }) => { window.sharedText = text; } });
  });
  await page.clock.setFixedTime(date(2));
  await page.goto('/after-work-club/');
  expect(await page.locator('.hero-image').evaluate((image) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(0);
  await dayButton(page, 2).click();
  await page.getByRole('button', { name: '分享文字' }).click();
  await expect.poll(() => page.evaluate(() => window.sharedText)).toContain('/after-work-club/');
});

test('each trial theme reveals eight full-width square illustrations before repeating', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, date(1));
  await page.getByRole('button', { name: '試玩盲盒' }).click();
  const image = page.locator('#box-art');
  const colors = new Set();
  const reroll = page.getByRole('button', { name: '再試拆一次' });
  for (const theme of ['survival', 'office', 'dispatch', 'eve', 'christmas', 'milestone', 'finale']) {
    if (theme !== 'survival') await page.getByLabel('試玩主題').selectOption(theme);
    const seen = [];
    for (let pull = 0; pull < 8; pull++) {
      if (pull) await reroll.click();
      const art = await image.evaluate(async (element) => {
        await element.decode();
        const { width, height } = element.getBoundingClientRect();
        return {
          path: new URL(element.currentSrc).pathname,
          naturalWidth: element.naturalWidth,
          naturalHeight: element.naturalHeight,
          difference: Math.abs(width - height),
          horizontalSpace: Math.abs(element.parentElement.getBoundingClientRect().width - width),
          fit: getComputedStyle(element).objectFit,
        };
      });
      expect(art.path).toMatch(new RegExp(`/assets/card-illustrations/${theme}(?:-[a-z]+)*\\.webp$`));
      expect(art.naturalWidth).toBeGreaterThan(400);
      expect(art.naturalWidth).toBe(art.naturalHeight);
      expect(art.difference).toBeLessThan(1);
      expect(art.horizontalSpace).toBeLessThan(1);
      expect(art.fit).toBe('contain');
      seen.push(art.path);
    }
    expect(new Set(seen).size).toBe(8);
    await reroll.click();
    expect(await image.getAttribute('src')).not.toContain(seen.at(-1));
    colors.add(await page.locator('.box-card').evaluate((element) => getComputedStyle(element).backgroundColor));
  }
  expect(colors.size).toBe(7);
});

test('all card copy wraps at 320px without stranded punctuation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 625 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, date(1));
  await page.getByRole('button', { name: '試玩盲盒' }).click();
  const result = await page.evaluate(async () => {
    const { themes } = await import('/card-content.js');
    const { renderCardText } = await import('/card-type.js');
    const title = document.querySelector('#box-title');
    const body = document.querySelector('#box-body');

    function linesOf(element) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const lines = new Map();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        let offset = 0;
        for (const char of node.data) {
          range.setStart(node, offset);
          offset += char.length;
          range.setEnd(node, offset);
          const rect = range.getBoundingClientRect();
          if (rect.width > 0) lines.set(rect.top, (lines.get(rect.top) ?? '') + char);
        }
      }
      return [...lines.values()].map((line) => line.trim()).filter(Boolean);
    }

    const failures = [];
    for (const { cards } of themes) {
      for (const card of cards) {
        renderCardText(title, card.title);
        renderCardText(body, card.body);
        for (const element of [title, body]) {
          if (element.scrollWidth > element.clientWidth) failures.push([card.id, 'overflow']);
          const awkward = linesOf(element).filter((line) =>
            /^[、。，．！？：；）」』】》”’.,!?]/u.test(line) || /[（「『【《“‘]$/u.test(line));
          if (awkward.length) failures.push([card.id, ...awkward]);
        }
      }
    }
    return failures;
  });
  expect(result).toEqual([]);
  const artGap = await page.locator('#box-art').evaluate((image) => {
    return image.parentElement.clientWidth - image.clientWidth;
  });
  expect(artGap).toBe(0);
  const download = page.getByRole('button', { name: '下載卡片圖片' });
  await download.scrollIntoViewIfNeeded();
  await expect(download).toBeInViewport();
});

test('trial bypasses old cached script, stylesheet, and card image paths', async ({ page }) => {
  const oldFiles = new Set([
    '/app.js', '/styles.css', '/export.js', '/card-design.js', '/calendar.js', '/content.js',
    '/site.js', '/site.css', '/theme-art.js', '/card-export.js',
    '/site-v2.js', '/site-v2.css', '/card-export-v2.js', '/site-v3.js', '/card-export-v3.js',
  ]);
  const obsoleteRequests = [];
  await page.route((url) => oldFiles.has(url.pathname) || url.pathname.startsWith('/assets/cards/'), async (route) => {
    const { pathname } = new URL(route.request().url());
    obsoleteRequests.push(pathname);
    if (pathname.endsWith('.css')) {
      await route.fulfill({ contentType: 'text/css', body: '.box-art { background: url(/assets/winter-fox.webp); }' });
    } else if (pathname.endsWith('.js')) {
      await route.fulfill({ contentType: 'application/javascript', body: '// Previously cached script' });
    } else {
      await route.fulfill({ path: 'public/assets/winter-fox.webp' });
    }
  });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, date(1));
  await page.getByRole('button', { name: '試玩盲盒' }).click();
  const image = page.locator('#box-art');
  const pictures = [];
  for (const theme of ['milestone', 'office']) {
    await page.getByLabel('試玩主題').selectOption(theme);
    pictures.push(await image.evaluate(async (art) => {
      await art.decode();
      return new URL(art.currentSrc).pathname;
    }));
  }
  expect(pictures[0]).toMatch(/\/card-illustrations\/milestone(?:-[a-z]+)*\.webp$/);
  expect(pictures[1]).toMatch(/\/card-illustrations\/office(?:-[a-z]+)*\.webp$/);
  await expect(page.locator('.box-art')).toHaveCSS('background-image', 'none');
  expect(obsoleteRequests).toEqual([]);
});

test('a cached page still opens trial cards and its old illustration URLs load', async ({ page }) => {
  await page.route('http://127.0.0.1:*/', async (route) => {
    const latest = await route.fetch();
    const cachedHtml = (await latest.text())
      .replace('href="./site-v3.css"', 'href="./styles.css?v=full-card"')
      .replace('src="./site-v4.js"', 'src="./app.js?v=full-card"')
      .replace(/<p id="box-note"[^>]*>.*?<\/p>/, '');
    await route.fulfill({ response: latest, body: cachedHtml });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page, date(1));
  await expect(page.locator('script[src="./app.js?v=full-card"]')).toHaveCount(1);
  await expect(page.locator('#box-note')).toHaveCount(0);
  await page.getByRole('button', { name: '試玩盲盒' }).click();
  const image = page.locator('#box-art');
  for (const theme of ['milestone', 'office', 'christmas', 'finale']) {
    await page.getByLabel('試玩主題').selectOption(theme);
    const artwork = await image.evaluate(async (art, id) => {
      await art.decode();
      const legacy = new Image();
      legacy.src = `./assets/cards/${id}.webp?v=full-card`;
      await legacy.decode();
      return { source: art.currentSrc, original: [legacy.naturalWidth, legacy.naturalHeight] };
    }, theme);
    expect(artwork.source).toMatch(new RegExp(`/assets/card-illustrations/${theme}(?:-[a-z]+)*\\.webp$`));
    expect(artwork.original[0]).toBeGreaterThan(400);
    expect(artwork.original[0]).toBe(artwork.original[1]);
  }
});
