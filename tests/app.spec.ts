import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const u = { name: 'Test Artist', id: 'test-artist', handle: 'test-artist' };
const item = { id: 'test-track', title: 'Fixture Jazz', user: u, permalink: '/test-artist/fixture-jazz', duration: 8, is_available: true, is_streamable: true };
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
  await page.getByRole('textbox', { name: 'Треки, виконавці, альбоми' }).fill('jazz');
  await expect(page).toHaveURL(/search\?q=jazz/);
  await page.locator('.track-rows').getByRole('button', { name: 'Відтворити · Fixture Jazz', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Пауза', exact: true })).toBeEnabled();
  await expect(page.getByRole('slider', { name: 'Позиція відтворення' })).toBeEnabled();
  await page.getByRole('slider', { name: 'Позиція відтворення' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Додати до улюбленого', exact: true }).click();
  await page.getByRole('link', { name: 'Улюблене', exact: true }).click();
  await expect(page.locator('main').getByRole('button', { name: 'Fixture Jazz', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Пауза', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Черга', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Черга' }).getByText('Fixture Jazz Two')).toBeVisible();
  await page.getByRole('complementary', { name: 'Черга' }).getByRole('button', { name: 'Закрити' }).click();
  await page.getByRole('button', { name: 'Створити плейлист', exact: true }).click();
  await page.getByRole('textbox', { name: 'Назва плейлиста' }).fill('Road trip');
  await page.getByRole('button', { name: 'Створити', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Road trip' })).toBeVisible();
  await page.goto('/settings');
  await page.getByLabel('Тема', { exact: true }).selectOption('light');
  await page.getByLabel('Мова', { exact: true }).selectOption('en');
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
    await expect(page.getByRole('heading', { name: 'Музика у твоєму ритмі' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Популярне зараз' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map((failure) => ({ id: failure.id, affected: failure.nodes.map((node) => node.target) }))).toEqual([]);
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
  const fixture = page.locator('.track-rows').getByRole('button', { name: 'Відтворити · Fixture Jazz', exact: true });
  await expect(fixture).toHaveCount(1);
  const details = page.locator('.track-row').filter({ has: page.getByRole('button', { name: 'Відтворити · Fixture Jazz', exact: true }) }).getByRole('button', { name: 'Дії для композиції' });
  await details.click();
  await expect(page.getByRole('link', { name: 'ccMixter' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Audius' })).toBeVisible();
  await page.keyboard.press('Escape');
  await fixture.click();
  await expect.poll(async () => Number(await page.getByRole('slider', { name: 'Позиція відтворення' }).inputValue())).toBeGreaterThan(0.25);
  await page.getByRole('button', { name: 'Черга', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Черга' }).locator('.source-list li').filter({ hasText: 'ccMixter' })).toContainText('Зараз грає');
});

test('entertainment routes expose both quizzes and the radio without automatic playback', async ({page}) => {
  await page.route('https://alexfm.vercel.app/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Radio test</title><h1>Radio test</h1>'}));
  await page.goto('/quizzes');
  await expect(page.locator('main').getByRole('heading',{name:'Музичні вікторини'})).toBeVisible();
  await page.getByRole('link',{name:/Композитор за 30 секунд/}).click();
  await expect(page.locator('iframe')).toHaveAttribute('src',/quiz-game\/index\.html$/);
  await expect(page.frameLocator('iframe').locator('h1').first()).toContainText('композитора');
  await page.getByRole('link',{name:/ШІ чи людина/}).click();
  await expect(page.locator('iframe')).toHaveAttribute('src',/mode=ai$/);
  await page.locator('.sidebar').getByRole('link',{name:'Alex FM'}).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('button',{name:'Відкрити ефір'}).click();
  await expect(page.frameLocator('iframe').getByRole('heading',{name:'Radio test'})).toBeVisible();
  await page.locator('.sidebar').getByRole('link',{name:'Головна'}).click();
  await expect(page.locator('iframe')).toHaveCount(0);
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
