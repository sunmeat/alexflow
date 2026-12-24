import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const u = { name: 'Test Artist', id: 'test-artist', handle: 'test-artist' };
const item = { id: 'test-track', title: 'Fixture Jazz', user: u, permalink: '/test-artist/fixture-jazz', duration: 8, genre: 'Jazz', is_available: true, is_streamable: true };
const second = { ...item, id: 'test-second', title: 'Fixture Jazz Two', permalink: '/test-artist/fixture-jazz-two' };

// An actual PCM fixture exercises HTMLMediaElement events and seeking.
function pcm() {
  const rate = 8000, samples = rate * 8;
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples * 2, 40);
  for (let index = 0; index < samples; index += 1) data.writeInt16LE(Math.round(Math.sin(index * 440 * Math.PI * 2 / rate) * 1000), 44 + index * 2);
  return data;
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/open-music?*', route => route.fulfill({json:{tracks:[],more:false,total:0}}));
  await page.route('**/api/suno-catalog?*', route => route.fulfill({json:{tracks:[],more:false,total:0}}));
  await page.route('https://upload.wikimedia.org/**', route => route.fulfill({
    body: pcm(), contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' },
  }));
  await page.route('https://api.audius.co/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/stream')) {
      const buffer = pcm();
      const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '');
      const start = Number(range?.[1] ?? 0);
      const end = Math.min(Number(range?.[2] || buffer.length - 1), buffer.length - 1);
      await route.fulfill({ status: range ? 206 : 200, body: buffer.subarray(start, end + 1), contentType: 'audio/wav', headers: {
        'accept-ranges': 'bytes', 'access-control-allow-origin': '*', ...(range ? { 'content-range': 'bytes ' + start + '-' + end + '/' + buffer.length } : {}),
      } });
    } else {
      await route.fulfill({ json: { data: path.includes('/tracks/') ? [item, second] : [] }, headers: { 'access-control-allow-origin': '*' } });
    }
  });
  await page.route(/(?:archive\.org|commons\.wikimedia\.org|api\.openverse\.org|open\.audio|\/api\/ccmixter)/, async (route) => route.fulfill({
    json: route.request().url().includes('ccmixter') ? [] : {}, headers: { 'access-control-allow-origin': '*' },
  }));
});

test('search, playback, navigation, queue, favorites, playlist and preferences', async ({ page }) => {
  const issues: Error[] = [];
  page.on('pageerror', (error) => issues.push(error));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('.side-bottom')).toHaveCount(0);
  await expect(page.locator('.library-heading')).toHaveCount(0);
  await expect(page.locator('.sidebar').getByText('Твоя библиотека', { exact: true })).toHaveCount(0);
  await expect(page.locator('.sidebar').getByRole('button', { name: 'Создать плейлист', exact: true })).toHaveCount(0);
  await expect(page.locator('.sidebar').getByRole('link', { name: 'Главная', exact: true })).toHaveCount(0);
  await expect(page.locator('.sidebar').getByRole('link', { name: 'Поиск', exact: true })).toHaveCount(0);
  await expect(page.locator('.sidebar').getByRole('link', { name: 'Настройки', exact: true })).toHaveCount(0);
  await expect(page.locator('.top-settings')).toHaveAttribute('href', '/settings');
  await expect(page.locator('.sidebar > .brand')).toHaveAttribute('href', '/');
  await page.goto('/explore');
  await page.locator('.sidebar > .brand').click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('textbox', { name: 'Треки, исполнители, альбомы' }).fill('jazz');
  await expect(page).toHaveURL(/search\?q=jazz/);
  await page.locator('.track-rows').getByRole('button', { name: 'Воспроизвести · Fixture Jazz', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Пауза', exact: true })).toBeEnabled();
  await expect(page.getByRole('slider', { name: 'Позиция воспроизведения' })).toBeEnabled();
  await page.getByRole('slider', { name: 'Позиция воспроизведения' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Добавить в избранное', exact: true }).click();
  await page.getByRole('link', { name: 'Избранное', exact: true }).click();
  await expect(page.locator('main').getByRole('button', { name: 'Fixture Jazz', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Пауза', exact: true })).toBeEnabled();
  const favoriteRow = page.locator('.track-row').filter({ has: page.getByRole('button', { name: 'Воспроизвести · Fixture Jazz', exact: true }) });
  await expect(favoriteRow).toBeVisible();
  await favoriteRow.getByRole('button', { name: 'Удалить из избранного', exact: true }).click();
  await expect(favoriteRow).toHaveCount(0);
  await expect(page.locator('main').getByRole('button', { name: 'Fixture Jazz', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Очередь', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Очередь' }).getByText('Fixture Jazz Two')).toBeVisible();
  await page.getByRole('complementary', { name: 'Очередь' }).getByRole('button', { name: 'Закрыть' }).click();
  await page.goto('/playlists');
  await page.getByRole('button', { name: 'Создать плейлист', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название плейлиста' }).fill('Road trip');
  await page.getByRole('button', { name: 'Создать', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Road trip' })).toBeVisible();
  await page.goto('/settings');
  await page.getByLabel('Тема', { exact: true }).selectOption('light');
  await page.getByLabel('Язык', { exact: true }).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  expect(issues).toEqual([]);
});

for (const [width, height] of [[390, 844], [820, 1180], [1440, 960]]) {
  test('responsive and accessible home at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Музыка в твоём ритме' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Популярное сейчас' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
    const lightAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(lightAxe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('uses an equivalent alternate source when the first stream fails', async ({ page }) => {
  await page.route('https://api.audius.co/v1/tracks/test-track/stream**', (route) => route.abort());
  await page.route('**/api/ccmixter?**', (route) => route.fulfill({ json: [{
    upload_id: 42, upload_name: 'Fixture Jazz', user_real_name: 'Test Artist', file_page_url: 'https://ccmixter.org/files/test/42',
    license_url: 'https://creativecommons.org/licenses/by/4.0/', files: [{
      download_url: 'https://ccmixter.org/content/test/fixture.wav', file_format_info: { mime_type: 'audio/mpeg', ps: '0:08' },
    }],
  }] }));
  await page.route('https://ccmixter.org/content/test/fixture.wav', (route) => route.fulfill({ body: pcm(), contentType: 'audio/wav' }));
  await page.goto('/search?q=jazz');
  const fixture = page.locator('.track-rows').getByRole('button', { name: 'Воспроизвести · Fixture Jazz', exact: true });
  await expect(fixture).toHaveCount(1);
  const details = page.locator('.track-row').filter({ has: page.getByRole('button', { name: 'Воспроизвести · Fixture Jazz', exact: true }) }).getByRole('button', { name: 'Действия с треком' });
  await details.click();
  await expect(page.getByRole('link', { name: 'ccMixter' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Audius' })).toBeVisible();
  await page.keyboard.press('Escape');
  await fixture.click();
  await expect.poll(async () => Number(await page.getByRole('slider', { name: 'Позиция воспроизведения' }).inputValue())).toBeGreaterThan(0.25);
  await page.getByRole('button', { name: 'Очередь', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Очередь' }).locator('.source-list li').filter({ hasText: 'ccMixter' })).toContainText('Сейчас играет');
});

test('quizzes are native and radio plays natively without an iframe', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quizzes');
  await expect(page.locator('main').getByRole('heading',{name:'Музыкальные викторины'})).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.entertainment-tile')).toHaveCount(7);
  await expect(page.getByRole('link',{name:'Открыть оригинал'})).toHaveCount(0);
  await page.getByRole('link',{name:/Композитор за 30 секунд/}).click();
  await expect(page).toHaveURL(/\/quizzes\/composer$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.quiz-game')).toBeVisible();
  await page.getByRole('button',{name:'Начать игру'}).click();
  await expect(page.locator('.quiz-prompt')).toContainText('Кто композитор?');
  await expect.poll(() => page.locator('.quiz-option').count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.quiz-option').first()).toBeEnabled();
  await expect.poll(() => page.locator('.quiz-wave i').first().evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  const playToggle = page.locator('.quiz-play');
  const initialToggleLabel = await playToggle.getAttribute('aria-label');
  await page.keyboard.press('Space');
  await expect(playToggle).toHaveAttribute('aria-label', initialToggleLabel === 'Пауза фрагмента' ? 'Прослушать фрагмент' : 'Пауза фрагмента');
  await page.keyboard.press('Space');
  await expect(playToggle).toHaveAttribute('aria-label', initialToggleLabel!);
  await page.keyboard.press('1');
  await expect(page.locator('.quiz-feedback')).toBeVisible();
  await expect(page.locator('#sourceLink')).toBeVisible();
  await page.getByRole('link',{name:'Все викторины'}).click();
  await expect(page.locator('.entertainment-tile')).toHaveCount(7);
  await page.locator('.sidebar').getByRole('link',{name:'Alex FM'}).click();
  await expect(page).toHaveURL(/\/radio$/);
  await expect(page.locator('main').getByRole('heading', { name: 'Радио AlexFlow' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.radio-console')).toBeVisible();
  await expect(page.locator('.radio-station')).toHaveCount(5);
  await expect(page.getByRole('link', { name: 'Открыть оригинал' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Открыть эфир/ })).toHaveCount(0);
  await expect(page.locator('.radio-now h2')).toHaveText('Fixture Jazz');
  await expect.poll(() => page.locator('audio.radio-audio').evaluate((node) => !(node as HTMLAudioElement).paused)).toBe(true);
  await expect.poll(() => page.locator('.radio-visualizer i').first().evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
  await page.getByRole('button', { name: 'Пропустить', exact: true }).click();
  await expect(page.locator('.radio-now h2')).toHaveText('Fixture Jazz Two');
  await expect.poll(() => page.locator('audio.radio-audio').evaluate((node) => !(node as HTMLAudioElement).paused)).toBe(true);
  await page.evaluate(() => {
    const audio = document.querySelector<HTMLAudioElement>('audio.radio-audio');
    (window as Window & { __radioAudio?: HTMLAudioElement }).__radioAudio = audio ?? undefined;
  });
  await page.locator('.sidebar > .brand').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.radio-console')).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { __radioAudio?: HTMLAudioElement }).__radioAudio?.paused)).toBe(true);
});

test('native radio is accessible and fits at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/radio');
  await expect(page.locator('.radio-console')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  const lightAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(lightAxe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
});

test('open catalog shelf and source-filtered music search', async ({ page }) => {
  await page.route('**/api/suno-catalog?*', route => route.fulfill({json:{tracks:[{id:'12345678-abcd-abcd-abcd-123456789abc',title:'Suno Jazz Fixture',duration:240,genre:'jazz'}],more:false,total:1}}));
  await page.goto('/');
  const shelf = page.locator('.open-catalog-shelf');
  await expect(shelf.getByText('Suno Jazz Fixture')).toBeVisible();
  await shelf.getByRole('link').click();
  await expect(page).toHaveURL(/source=suno/);
  await expect(page.locator('main').getByText('Suno Jazz Fixture').first()).toBeVisible();
  await page.goto('/explore');
  await page.locator('.open-catalog-shelf').getByRole('button',{name:'Classical Essentials'}).click();
  await expect(page.locator('.open-catalog-shelf').getByText(/Гольдберг-вариации/).first()).toBeVisible();
});

test('Incompetech catalog is accessible in the open music shelf',async({page})=>{
  await page.route('**/api/open-music?*',route=>route.fulfill({json:{tracks:[{id:'inc-a',title:'Incompetech Jazz Fixture',artist:'Kevin MacLeod',page:'https://incompetech.com/music/royalty-free/music.html',stream:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/fixture.mp3',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',duration:195}],more:false}}));
  await page.goto('/');
  const shelf=page.locator('.open-catalog-shelf');
  await shelf.getByRole('button',{name:'Incompetech',exact:true}).click();
  await expect(shelf.getByText('Incompetech Jazz Fixture')).toBeVisible();
  await shelf.getByRole('link').click();
  await expect(page).toHaveURL(/source=incompetech/);
  await expect(page.locator('main').getByText('Incompetech Jazz Fixture').first()).toBeVisible();
});

test('login route shows Google sign-in without errors or horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const issues: Error[] = [];
  page.on('pageerror', (error) => issues.push(error));
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Вход в AlexFlow' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Войти через Google', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Войти через Google в новом окне', exact: true })).toBeVisible();
  await expect(page.locator('.login-diagnostics')).toContainText('Диагностика входа');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  const lightAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(lightAxe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(issues).toEqual([]);
});

test('all seven quiz modes can start a native round', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('**/api/suno-catalog?*', route => route.fulfill({ json: { tracks: [{
    id: '12345678-abcd-abcd-abcd-123456789abc', title: 'Fixture AI', duration: 60, genre: 'Electronic',
  }], more: false, total: 1 } }));
  await page.route('https://huggingface.co/datasets/Kukedlc/suno-ai-music-dataset/**', route => route.fulfill({
    body: pcm(), contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' },
  }));
  for (const mode of ['composer', 'ai', 'era', 'genre', 'blitz', 'instrument', 'chronology']) {
    await page.goto('/quizzes/' + mode);
    await expect(page.locator('.quiz-game')).toHaveAttribute('data-quiz-mode', mode);
    const start = page.locator('.quiz-start-panel').getByRole('button', { name: 'Начать игру' });
    await expect(start).toBeVisible({ timeout: 20_000 });
    await start.click();
    await expect(page.locator('.quiz-prompt')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.quiz-option').first()).toBeEnabled({ timeout: 20_000 });
    expect(await page.locator('.quiz-option').count()).toBeGreaterThanOrEqual(2);
  }
});
